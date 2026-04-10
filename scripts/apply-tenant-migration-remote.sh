#!/usr/bin/env bash
###############################################################################
# apply-tenant-migration-remote.sh
#
# Applies migration scripts to remote UAT tenant databases.
# Connects via the central DB container as a jump host.
#
# Usage:
#   ./scripts/apply-tenant-migration-remote.sh                # dry-run (default)
#   ./scripts/apply-tenant-migration-remote.sh --apply        # apply for real
#   ./scripts/apply-tenant-migration-remote.sh --apply --tenant tenant_00001  # single tenant
###############################################################################
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"

# --- Remote tenant DB endpoints (frozen, migration-only) ---
declare -A TENANT_ENDPOINTS=(
  ["tenant_00001"]="10.14.1.18:10001"
  ["tenant_00002"]="10.14.1.19:10002"
  ["tenant_00003"]="10.14.1.25:10003"
)

# --- Migration scripts in order ---
MIGRATION_DIR="$ROOT_DIR/infrastructure/docker/init/tenant_template_final"
MIGRATIONS=(
  "086_tenant_management_compat.sql"
  "087_mq_tables.sql"
)

# --- Defaults ---
DB_USER="postgres"
DB_PASS="postgres"
JUMP_CONTAINER="os_auth_central_db"
DRY_RUN=true
TARGET_TENANT=""

# --- Parse args ---
while [[ $# -gt 0 ]]; do
  case "$1" in
    --apply)     DRY_RUN=false;       shift ;;
    --tenant)    TARGET_TENANT="$2";  shift 2 ;;
    --user)      DB_USER="$2";        shift 2 ;;
    --pass)      DB_PASS="$2";        shift 2 ;;
    --container) JUMP_CONTAINER="$2"; shift 2 ;;
    --help|-h)
      echo "Usage: $0 [--apply] [--tenant <name>] [--user <user>] [--pass <pass>] [--container <name>]"
      echo ""
      echo "  --apply       Actually run the migrations (default: dry-run)"
      echo "  --tenant      Target a single tenant (e.g. tenant_00001)"
      echo "  --user        DB user (default: postgres)"
      echo "  --pass        DB password (default: postgres)"
      echo "  --container   Docker container for psql jump host (default: os_auth_central_db)"
      exit 0 ;;
    *) echo "ERROR: Unknown arg: $1"; exit 1 ;;
  esac
done

# --- Validate migrations exist ---
for f in "${MIGRATIONS[@]}"; do
  if [[ ! -f "$MIGRATION_DIR/$f" ]]; then
    echo "ERROR: Migration file not found: $MIGRATION_DIR/$f"
    exit 1
  fi
done

# --- Build tenant list ---
if [[ -n "$TARGET_TENANT" ]]; then
  if [[ -z "${TENANT_ENDPOINTS[$TARGET_TENANT]+x}" ]]; then
    echo "ERROR: Unknown tenant: $TARGET_TENANT"
    echo "Available: ${!TENANT_ENDPOINTS[*]}"
    exit 1
  fi
  TENANTS=("$TARGET_TENANT")
else
  TENANTS=("${!TENANT_ENDPOINTS[@]}")
fi

# Sort for deterministic order
IFS=$'\n' TENANTS=($(sort <<<"${TENANTS[*]}")); unset IFS

echo "============================================"
echo " Tenant DB Migration"
echo " Mode: $(if $DRY_RUN; then echo 'DRY-RUN'; else echo 'APPLY'; fi)"
echo " Tenants: ${TENANTS[*]}"
echo " Migrations:"
for f in "${MIGRATIONS[@]}"; do echo "   - $f"; done
echo "============================================"
echo ""

TOTAL_OK=0
TOTAL_FAIL=0
FAILED_LIST=()

for tenant in "${TENANTS[@]}"; do
  endpoint="${TENANT_ENDPOINTS[$tenant]}"
  host="${endpoint%%:*}"
  port="${endpoint##*:}"

  echo "━━━ $tenant @ $host:$port ━━━"

  for migration in "${MIGRATIONS[@]}"; do
    migration_path="$MIGRATION_DIR/$migration"

    if $DRY_RUN; then
      echo "  [DRY-RUN] Would apply: $migration"
      continue
    fi

    echo -n "  Applying $migration ... "

    if output=$(docker exec -i \
      -e PGPASSWORD="$DB_PASS" \
      "$JUMP_CONTAINER" \
      psql -U "$DB_USER" -h "$host" -p "$port" -d "$tenant" \
        -v ON_ERROR_STOP=1 \
        < "$migration_path" 2>&1); then
      echo "OK"
      # Show key NOTICE lines
      echo "$output" | grep -i "NOTICE\|✓\|↳" | sed 's/^/    /' || true
    else
      echo "FAILED"
      echo "$output" | tail -5 | sed 's/^/    /'
      TOTAL_FAIL=$((TOTAL_FAIL + 1))
      FAILED_LIST+=("$tenant:$migration")
      # Stop this tenant on first failure
      break
    fi
  done

  if ! $DRY_RUN; then
    # Quick verification
    mq_count=$(docker exec -e PGPASSWORD="$DB_PASS" "$JUMP_CONTAINER" \
      psql -U "$DB_USER" -h "$host" -p "$port" -d "$tenant" -tA \
      -c "SELECT count(*) FROM pg_tables WHERE schemaname='mq';" 2>/dev/null || echo "?")
    tur_exists=$(docker exec -e PGPASSWORD="$DB_PASS" "$JUMP_CONTAINER" \
      psql -U "$DB_USER" -h "$host" -p "$port" -d "$tenant" -tA \
      -c "SELECT count(*) FROM pg_tables WHERE tablename='tenant_user_request';" 2>/dev/null || echo "?")
    ts_view=$(docker exec -e PGPASSWORD="$DB_PASS" "$JUMP_CONTAINER" \
      psql -U "$DB_USER" -h "$host" -p "$port" -d "$tenant" -tA \
      -c "SELECT count(*) FROM pg_views WHERE viewname='tenant_setting';" 2>/dev/null || echo "?")

    echo "  Verification: mq_tables=$mq_count, tenant_user_request=$tur_exists, tenant_setting_view=$ts_view"
    if [[ "$mq_count" == "6" && "$tur_exists" == "1" && "$ts_view" == "1" ]]; then
      TOTAL_OK=$((TOTAL_OK + 1))
    fi
  fi
  echo ""
done

if $DRY_RUN; then
  echo "Dry-run complete. Use --apply to execute."
else
  echo "============================================"
  echo " Results: OK=$TOTAL_OK  FAILED=$TOTAL_FAIL"
  if [[ $TOTAL_FAIL -gt 0 ]]; then
    echo " Failed:"
    for item in "${FAILED_LIST[@]}"; do echo "   - $item"; done
    exit 1
  fi
  echo "============================================"
fi
