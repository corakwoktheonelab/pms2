#!/usr/bin/env bash

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "${SCRIPT_DIR}/../../../.." && pwd)"

HOST="${HOST:-}"
PORT="${PORT:-}"
PGUSER="${PGUSER:-postgres}"
PGPASSWORD="${PGPASSWORD:-postgres}"
OUTPUT_DIR="${OUTPUT_DIR:-${REPO_ROOT}/tmp/tenant-schema-check-$(date +%Y%m%d-%H%M%S)}"

usage() {
  cat <<'EOF'
Usage:
  HOST=<host> PORT=<port> [PGUSER=postgres] [PGPASSWORD=postgres] \
  ./apps/login-service-backend/scripts/ops/check-tenant-schema-drift.sh <db1> [db2 ...]

Example:
  HOST=10.14.1.18 PORT=10001 \
  ./apps/login-service-backend/scripts/ops/check-tenant-schema-drift.sh \
    tenant_00001 tenant_00001_old tenant_a_db

Notes:
  - Compares each database to packages/prisma/tenant/.composed.schema.prisma
  - Writes per-database diff output under OUTPUT_DIR
  - Exit code 0 = no drift, 2 = drift found, 1 = command error
EOF
}

if [[ $# -eq 0 ]]; then
  usage
  exit 1
fi

if [[ -z "${HOST}" || -z "${PORT}" ]]; then
  echo "ERROR: HOST and PORT are required." >&2
  usage
  exit 1
fi

mkdir -p "${OUTPUT_DIR}"

overall_rc=0

echo "Checking tenant schema drift against packages/prisma/tenant/.composed.schema.prisma"
echo "Host: ${HOST}"
echo "Port: ${PORT}"
echo "Output: ${OUTPUT_DIR}"
echo

for db_name in "$@"; do
  out_file="${OUTPUT_DIR}/${db_name}.prisma-diff.txt"
  db_url="postgres://${PGUSER}:${PGPASSWORD}@${HOST}:${PORT}/${db_name}"

  echo "==> ${db_name}"

  set +e
  (
    cd "${REPO_ROOT}" && \
    TENANT_DATABASE_URL="${db_url}" \
    pnpm --dir packages/prisma exec prisma migrate diff \
      --config tenant/prisma.config.ts \
      --from-config-datasource \
      --to-schema tenant/.composed.schema.prisma \
      --exit-code
  ) >"${out_file}" 2>&1
  rc=$?
  set -e

  case "${rc}" in
    0)
      echo "  OK: no structural drift"
      ;;
    2)
      echo "  DRIFT: see ${out_file}"
      if [[ "${overall_rc}" -eq 0 ]]; then
        overall_rc=2
      fi
      ;;
    *)
      echo "  ERROR: prisma diff failed, see ${out_file}"
      overall_rc=1
      ;;
  esac
done

echo
echo "Done. Diff artifacts are under ${OUTPUT_DIR}"
exit "${overall_rc}"
