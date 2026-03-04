#!/usr/bin/env bash
set -euo pipefail

usage() {
  cat <<'EOF'
Usage:
  ./scripts/add-tenant.sh \
    --company-code ONE \
    --connection-string "postgresql://admin:password@localhost:5432/postgres" \
    [--tenant-db-name tenant_one_db] \
    [--tenant-db-user tenant_one] \
    [--tenant-db-password "StrongPassword!"] \
    [--admin-db postgres] \
    [--dry-run]

Description:
  Create/update tenant DB role and create tenant database if it does not exist.
  Intended for central admin onboarding based on tenant registration details.
EOF
}

COMPANY_CODE=""
CONNECTION_STRING=""
TENANT_DB_NAME=""
TENANT_DB_USER=""
TENANT_DB_PASSWORD=""
ADMIN_DB="postgres"
DRY_RUN="false"

while [[ $# -gt 0 ]]; do
  case "$1" in
    --company-code)
      COMPANY_CODE="${2:-}"
      shift 2
      ;;
    --connection-string)
      CONNECTION_STRING="${2:-}"
      shift 2
      ;;
    --tenant-db-name)
      TENANT_DB_NAME="${2:-}"
      shift 2
      ;;
    --tenant-db-user)
      TENANT_DB_USER="${2:-}"
      shift 2
      ;;
    --tenant-db-password)
      TENANT_DB_PASSWORD="${2:-}"
      shift 2
      ;;
    --admin-db)
      ADMIN_DB="${2:-}"
      shift 2
      ;;
    --dry-run)
      DRY_RUN="true"
      shift
      ;;
    -h|--help)
      usage
      exit 0
      ;;
    *)
      echo "Unknown argument: $1" >&2
      usage
      exit 1
      ;;
  esac
done

if [[ -z "$COMPANY_CODE" || -z "$CONNECTION_STRING" ]]; then
  echo "Error: --company-code and --connection-string are required." >&2
  usage
  exit 1
fi

if ! [[ "$CONNECTION_STRING" =~ ^postgres(ql)?://([^:/?#]+):([^@/?#]+)@([^:/?#]+)(:([0-9]+))?/([^?]+) ]]; then
  echo "Error: connection string must be in format postgresql://user:pass@host:port/database" >&2
  exit 1
fi

ADMIN_USER="${BASH_REMATCH[2]}"
ADMIN_PASS="${BASH_REMATCH[3]}"
DB_HOST="${BASH_REMATCH[4]}"
DB_PORT="${BASH_REMATCH[6]:-5432}"
DB_NAME_FROM_URL="${BASH_REMATCH[7]}"

to_identifier() {
  local value
  value="$(printf '%s' "$1" | tr '[:upper:]' '[:lower:]' | sed -E 's/[^a-z0-9_]+/_/g; s/^_+//; s/_+$//')"
  if [[ -z "$value" ]]; then
    value="tenant_db"
  fi
  printf '%s' "$value"
}

if [[ -z "$TENANT_DB_NAME" ]]; then
  TENANT_DB_NAME="$(to_identifier "$DB_NAME_FROM_URL")"
fi

if [[ -z "$TENANT_DB_USER" ]]; then
  TENANT_DB_USER="u_$(to_identifier "$COMPANY_CODE")"
fi

if [[ -z "$TENANT_DB_PASSWORD" ]]; then
  if command -v openssl >/dev/null 2>&1; then
    TENANT_DB_PASSWORD="$(openssl rand -base64 24 | tr -dc 'A-Za-z0-9' | head -c 24)"
  elif command -v shasum >/dev/null 2>&1; then
    TENANT_DB_PASSWORD="$(date +%s | shasum -a 256 | awk '{print $1}' | head -c 24)"
  else
    TENANT_DB_PASSWORD="$(date +%s | md5 | head -c 24)"
  fi
fi

TENANT_DB_NAME="$(to_identifier "$TENANT_DB_NAME")"
TENANT_DB_USER="$(to_identifier "$TENANT_DB_USER")"

sql_escape_literal() {
  printf "%s" "$1" | sed "s/'/''/g"
}

TENANT_DB_PASSWORD_SQL="$(sql_escape_literal "$TENANT_DB_PASSWORD")"
TENANT_DB_NAME_SQL="$(sql_escape_literal "$TENANT_DB_NAME")"
TENANT_DB_USER_SQL="$(sql_escape_literal "$TENANT_DB_USER")"

ADMIN_URL="postgresql://${ADMIN_USER}:${ADMIN_PASS}@${DB_HOST}:${DB_PORT}/${ADMIN_DB}"

SQL=$(cat <<EOF
DO \$\$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = '${TENANT_DB_USER_SQL}') THEN
    EXECUTE 'CREATE ROLE "${TENANT_DB_USER}" LOGIN PASSWORD ''${TENANT_DB_PASSWORD_SQL}''';
  ELSE
    EXECUTE 'ALTER ROLE "${TENANT_DB_USER}" WITH LOGIN PASSWORD ''${TENANT_DB_PASSWORD_SQL}''';
  END IF;
END
\$\$;

SELECT format('CREATE DATABASE %I OWNER %I', '${TENANT_DB_NAME_SQL}', '${TENANT_DB_USER_SQL}')
WHERE NOT EXISTS (SELECT 1 FROM pg_database WHERE datname = '${TENANT_DB_NAME_SQL}')
\gexec

GRANT ALL PRIVILEGES ON DATABASE "${TENANT_DB_NAME}" TO "${TENANT_DB_USER}";
EOF
)

if [[ "$DRY_RUN" == "true" ]]; then
  echo "[DRY RUN] Would execute against: ${ADMIN_URL}"
  echo "$SQL"
  exit 0
fi

psql "$ADMIN_URL" -v ON_ERROR_STOP=1 <<<"$SQL"

echo "Tenant DB ready."
echo "company_code: ${COMPANY_CODE}"
echo "tenant_db_name: ${TENANT_DB_NAME}"
echo "tenant_db_user: ${TENANT_DB_USER}"
echo "tenant_db_host: ${DB_HOST}"
echo "tenant_db_port: ${DB_PORT}"
echo "tenant_connection_string: postgresql://${TENANT_DB_USER}:${TENANT_DB_PASSWORD}@${DB_HOST}:${DB_PORT}/${TENANT_DB_NAME}"
