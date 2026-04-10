#!/usr/bin/env bash

set -euo pipefail

# ---------------------------------------------------------------------------
# sync-service-management-data.sh
#
# Copy the service-management data set from one central database to another.
#
# Intended use:
#   SOURCE_DSN="postgresql://postgres:postgres@localhost:5443/central_db" \
#   TARGET_DSN="postgresql://postgres:postgres@localhost:5446/lims_central_db" \
#   ./apps/login-service-backend/scripts/ops/sync-service-management-data.sh
#
# Notes:
# - Replaces data only for the eight tables added by 083_service_management_tables.sql
# - Runs a precheck to ensure target central_user already contains any audit FK ids
# - Uses TRUNCATE + pg_dump --data-only --column-inserts for deterministic replay
# - Set DRY_RUN=1 to only generate the SQL bundle without applying it
# - Set DUMP_ONLY=1 to dump source data without requiring a target DB
# - Set ALLOW_PARTIAL_SOURCE=1 to dump only the tables that actually exist
# - Set OUTPUT_SQL=/path/to/file.sql to keep the generated bundle
# ---------------------------------------------------------------------------

: "${SOURCE_DSN:?Set SOURCE_DSN to the source central_db connection string}"

DRY_RUN="${DRY_RUN:-0}"
OUTPUT_SQL="${OUTPUT_SQL:-}"
PG_CLIENT_IMAGE="${PG_CLIENT_IMAGE:-postgres:18-alpine}"
PG_CLIENT_HOST_ALIAS="${PG_CLIENT_HOST_ALIAS:-host.docker.internal}"
DUMP_ONLY="${DUMP_ONLY:-0}"
ALLOW_PARTIAL_SOURCE="${ALLOW_PARTIAL_SOURCE:-0}"

if [[ "${DUMP_ONLY}" != "1" ]]; then
  : "${TARGET_DSN:?Set TARGET_DSN to the target lims_central_db connection string}"
fi

if command -v psql >/dev/null 2>&1 && command -v pg_dump >/dev/null 2>&1; then
  PG_CLIENT_MODE="local"
elif command -v docker >/dev/null 2>&1; then
  PG_CLIENT_MODE="docker"
else
  echo "ERROR: neither local psql/pg_dump nor docker is available." >&2
  exit 1
fi

readonly TRUNCATE_TABLES=(
  "public.service_install_operation_log"
  "public.service_route_binding"
  "public.service_runtime_allocation"
  "public.service_install_operation"
  "public.service_installation"
  "public.os_service_i18n"
  "public.service_catalog_release"
  "public.os_service_registry"
)

readonly TABLE_NAMES=(
  "os_service_registry"
  "os_service_i18n"
  "service_catalog_release"
  "service_installation"
  "service_install_operation"
  "service_install_operation_log"
  "service_route_binding"
  "service_runtime_allocation"
)

tmp_dir="$(mktemp -d)"
bundle_sql="${tmp_dir}/service_management_data_patch.sql"
source_actor_ids="${tmp_dir}/source_actor_ids.txt"
source_actor_query="${tmp_dir}/source_actor_ids.sql"
target_user_ids="${tmp_dir}/target_central_user_ids.txt"
missing_actor_ids="${tmp_dir}/missing_actor_ids.txt"
source_tables_found="${tmp_dir}/source_tables_found.txt"
target_tables_found="${tmp_dir}/target_tables_found.txt"
missing_source_tables="${tmp_dir}/missing_source_tables.txt"
missing_target_tables="${tmp_dir}/missing_target_tables.txt"
available_tables_file="${tmp_dir}/available_tables.txt"

cleanup() {
  rm -rf "${tmp_dir}"
}
trap cleanup EXIT

rewrite_dsn_for_docker() {
  printf '%s' "$1" | sed \
    -e "s#@localhost:#@${PG_CLIENT_HOST_ALIAS}:#g" \
    -e "s#@127\\.0\\.0\\.1:#@${PG_CLIENT_HOST_ALIAS}:#g" \
    -e "s#@localhost/#@${PG_CLIENT_HOST_ALIAS}/#g" \
    -e "s#@127\\.0\\.0\\.1/#@${PG_CLIENT_HOST_ALIAS}/#g"
}

run_psql() {
  local dsn="$1"
  shift

  if [[ "${PG_CLIENT_MODE}" == "local" ]]; then
    psql "${dsn}" "$@"
  else
    local docker_dsn
    local file_input=""
    local docker_args=()
    docker_dsn="$(rewrite_dsn_for_docker "${dsn}")"

    while [[ $# -gt 0 ]]; do
      if [[ "$1" == "-f" && $# -ge 2 ]]; then
        file_input="$2"
        docker_args+=( "-f" "-" )
        shift 2
      else
        docker_args+=( "$1" )
        shift
      fi
    done

    if [[ -n "${file_input}" ]]; then
      docker run --rm -i "${PG_CLIENT_IMAGE}" psql "${docker_dsn}" "${docker_args[@]}" < "${file_input}"
    else
      docker run --rm -i "${PG_CLIENT_IMAGE}" psql "${docker_dsn}" "${docker_args[@]}"
    fi
  fi
}

run_pg_dump() {
  local dsn="$1"
  shift

  if [[ "${PG_CLIENT_MODE}" == "local" ]]; then
    pg_dump "${dsn}" "$@"
  else
    local docker_dsn
    docker_dsn="$(rewrite_dsn_for_docker "${dsn}")"
    docker run --rm -i "${PG_CLIENT_IMAGE}" pg_dump "${docker_dsn}" "$@"
  fi
}

check_tables_exist() {
  local dsn="$1"
  local output_file="$2"

  run_psql "${dsn}" -v ON_ERROR_STOP=1 -At <<'SQL' > "${output_file}"
SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public'
  AND table_name IN (
    'os_service_registry',
    'os_service_i18n',
    'service_catalog_release',
    'service_installation',
    'service_install_operation',
    'service_install_operation_log',
    'service_route_binding',
    'service_runtime_allocation'
  )
ORDER BY table_name;
SQL
}

table_enabled() {
  local short_name="$1"
  grep -qx "${short_name}" "${available_tables_file}"
}

printf '%s\n' "${TABLE_NAMES[@]}" | sort -u > "${tmp_dir}/expected_tables.txt"

echo "==> Checking source/target tables"
check_tables_exist "${SOURCE_DSN}" "${source_tables_found}"
if [[ "${DUMP_ONLY}" != "1" ]]; then
  check_tables_exist "${TARGET_DSN}" "${target_tables_found}"
fi

comm -23 "${tmp_dir}/expected_tables.txt" "${source_tables_found}" > "${missing_source_tables}" || true
if [[ "${DUMP_ONLY}" != "1" ]]; then
  comm -23 "${tmp_dir}/expected_tables.txt" "${target_tables_found}" > "${missing_target_tables}" || true
fi

if [[ -s "${missing_source_tables}" ]]; then
  if [[ "${ALLOW_PARTIAL_SOURCE}" == "1" ]]; then
    echo "WARN: source database is missing some service-management tables; continuing with the tables that exist:" >&2
    cat "${missing_source_tables}" >&2
  else
    echo "ERROR: source database is missing required service-management tables:" >&2
    cat "${missing_source_tables}" >&2
    echo "Run 083_service_management_tables.sql on the source DB first, or point SOURCE_DSN at the real source database." >&2
    echo "If you want to dump only the tables that exist, rerun with ALLOW_PARTIAL_SOURCE=1." >&2
    exit 1
  fi
fi

cp "${source_tables_found}" "${available_tables_file}"

if [[ ! -s "${available_tables_file}" ]]; then
  echo "ERROR: none of the requested service-management tables exist in source." >&2
  exit 1
fi

if [[ "${DUMP_ONLY}" != "1" ]]; then
  comm -23 "${available_tables_file}" "${target_tables_found}" > "${missing_target_tables}" || true
fi

if [[ "${DUMP_ONLY}" != "1" && -s "${missing_target_tables}" ]]; then
  echo "ERROR: target database is missing required service-management tables:" >&2
  cat "${missing_target_tables}" >&2
  echo "Run 083_service_management_tables.sql on the target DB first." >&2
  exit 1
fi

echo "==> PostgreSQL client mode: ${PG_CLIENT_MODE}"
if [[ "${DUMP_ONLY}" != "1" ]]; then
  echo "==> Prechecking referenced central_user ids"

  {
    echo "SELECT DISTINCT actor_id"
    echo "FROM ("

    first_select=1
    while IFS= read -r table_name; do
      table_ref="public.${table_name}"
      for audit_column in created_by updated_by deleted_by; do
        if [[ ${first_select} -eq 0 ]]; then
          echo "  UNION"
        fi
        printf '  SELECT %s AS actor_id FROM %s\n' "${audit_column}" "${table_ref}"
        first_select=0
      done
    done < "${available_tables_file}"

    echo ") audit_ids"
    echo "WHERE actor_id IS NOT NULL"
    echo "ORDER BY actor_id;"
  } > "${source_actor_query}"

  run_psql "${SOURCE_DSN}" -v ON_ERROR_STOP=1 -At -f "${source_actor_query}" > "${source_actor_ids}"

  run_psql "${TARGET_DSN}" -v ON_ERROR_STOP=1 -At \
    -c "SELECT id FROM public.central_user ORDER BY id;" \
    > "${target_user_ids}"

  comm -23 "${source_actor_ids}" "${target_user_ids}" > "${missing_actor_ids}" || true

  if [[ -s "${missing_actor_ids}" ]]; then
    echo "ERROR: target central_user is missing audit FK ids referenced by source data:" >&2
    cat "${missing_actor_ids}" >&2
    echo "Patch aborted. Sync those central_user rows first, or null those audit columns in source." >&2
    exit 1
  fi
fi

echo "==> Building SQL bundle"

truncate_tables_to_apply=()
if [[ "${DUMP_ONLY}" != "1" ]]; then
  for table_name in "${TRUNCATE_TABLES[@]}"; do
    short_name="${table_name#public.}"
    if table_enabled "${short_name}"; then
      truncate_tables_to_apply+=( "${table_name}" )
    fi
  done

  if [[ ${#truncate_tables_to_apply[@]} -eq 0 ]]; then
    echo "ERROR: no target tables selected for truncation." >&2
    exit 1
  fi
fi

{
  echo "BEGIN;"
  if [[ "${DUMP_ONLY}" != "1" ]]; then
    echo "TRUNCATE TABLE"
    for ((i = 0; i < ${#truncate_tables_to_apply[@]}; i++)); do
      table_name="${truncate_tables_to_apply[$i]}"
      suffix=","
      if [[ ${i} -eq $((${#truncate_tables_to_apply[@]} - 1)) ]]; then
        suffix=";"
      fi
      printf "  %s%s\n" "${table_name}" "${suffix}"
    done
    echo
  fi
} > "${bundle_sql}"

pg_dump_args=(
  --data-only
  --column-inserts
  --quote-all-identifiers
)

for table_name in "${TABLE_NAMES[@]}"; do
  if table_enabled "${table_name}"; then
    pg_dump_args+=( "--table=public.${table_name}" )
  fi
done

run_pg_dump "${SOURCE_DSN}" "${pg_dump_args[@]}" >> "${bundle_sql}"

printf '\nCOMMIT;\n' >> "${bundle_sql}"

if [[ -n "${OUTPUT_SQL}" ]]; then
  cp "${bundle_sql}" "${OUTPUT_SQL}"
  echo "==> Saved SQL bundle to ${OUTPUT_SQL}"
fi

if [[ "${DRY_RUN}" == "1" ]]; then
  echo "==> DRY_RUN=1, not applying bundle"
  echo "${bundle_sql}"
  exit 0
fi

if [[ "${DUMP_ONLY}" == "1" ]]; then
  echo "==> DUMP_ONLY=1, bundle created but not applied"
  echo "${bundle_sql}"
  exit 0
fi

echo "==> Applying bundle to target"
run_psql "${TARGET_DSN}" -v ON_ERROR_STOP=1 -f "${bundle_sql}"

echo "==> Data patch completed successfully"
