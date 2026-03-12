#!/usr/bin/env bash
set -euo pipefail

usage() {
  cat <<'EOF'
Usage:
  ./scripts/add-tenant.sh \
    --company-code ONE \
    --connection-string "postgresql://admin:password@localhost:5432/postgres" \
    [--tenant-db-name tenant_one_db] \
    [--tenant-db-user postgres] \
    [--tenant-db-password "postgres"] \
    [--tenant-db-app-user u_tenant_00001] \
    [--tenant-db-app-password "postgres"] \
    [--admin-db postgres] \
    [--init-sql ./path/to/init.sql|./path/to/init-dir] \
    [--reset-public-schema] \
    [--dry-run]

Description:
  Create/update tenant DB owner role, create tenant database if it does not exist,
  create/update an application role, and optionally initialize the tenant schema.
  Intended for central admin onboarding based on tenant registration details.
EOF
}

COMPANY_CODE=""
CONNECTION_STRING=""
TENANT_DB_NAME="${TENANT_DB_NAME:-}"
TENANT_DB_USER="${TENANT_DB_USER:-}"
TENANT_DB_PASSWORD="${TENANT_DB_PASSWORD:-}"
TENANT_DB_APP_USER="${TENANT_DB_APP_USER:-}"
TENANT_DB_APP_PASSWORD="${TENANT_DB_APP_PASSWORD:-}"
ADMIN_DB="${TENANT_DB_ADMIN_DB:-postgres}"
INIT_SQL=""
RESET_PUBLIC_SCHEMA="false"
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
    --tenant-db-app-user)
      TENANT_DB_APP_USER="${2:-}"
      shift 2
      ;;
    --tenant-db-app-password)
      TENANT_DB_APP_PASSWORD="${2:-}"
      shift 2
      ;;
    --admin-db)
      ADMIN_DB="${2:-}"
      shift 2
      ;;
    --init-sql)
      INIT_SQL="${2:-}"
      shift 2
      ;;
    --reset-public-schema)
      RESET_PUBLIC_SCHEMA="true"
      shift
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

default_tenant_db_app_user() {
  local normalized_db_name
  normalized_db_name="$(to_identifier "$1")"

  if [[ "$normalized_db_name" =~ ^tenant_([0-9]{5,})$ ]]; then
    printf 'u_tenant_%s' "${BASH_REMATCH[1]}"
    return 0
  fi

  printf 'database_users'
}

resolve_tenant_init_sql_path() {
  local script_dir
  local candidate

  script_dir="$(cd "$(dirname "$0")" && pwd)"

  for candidate in \
    "${TENANT_TEMPLATE_INIT_SQL_DIR:-}" \
    "${script_dir}/../../../infrastructure/docker/init/tenant_template_final" \
    "${script_dir}/../../docker/init/tenant_template_final" \
    "$(pwd)/infrastructure/docker/init/tenant_template_final" \
    "$(pwd)/../infrastructure/docker/init/tenant_template_final"
  do
    if [[ -n "$candidate" && -e "$candidate" ]]; then
      (cd "$candidate" && pwd)
      return 0
    fi
  done

  return 1
}

if [[ -z "$TENANT_DB_NAME" ]]; then
  TENANT_DB_NAME="$(to_identifier "$DB_NAME_FROM_URL")"
fi

TENANT_DB_NAME="$(to_identifier "$TENANT_DB_NAME")"

if [[ -z "$TENANT_DB_USER" ]]; then
  TENANT_DB_USER="postgres"
fi

if [[ -z "$TENANT_DB_PASSWORD" ]]; then
  TENANT_DB_PASSWORD="postgres"
fi

if [[ -z "$TENANT_DB_APP_USER" ]]; then
  TENANT_DB_APP_USER="$(default_tenant_db_app_user "$TENANT_DB_NAME")"
fi

if [[ -z "$TENANT_DB_APP_PASSWORD" ]]; then
  TENANT_DB_APP_PASSWORD="postgres"
fi

TENANT_DB_USER="$(to_identifier "$TENANT_DB_USER")"
TENANT_DB_APP_USER="$(to_identifier "$TENANT_DB_APP_USER")"
TENANT_ADMIN_EMAIL="${TENANT_ADMIN_EMAIL:-admin@$(to_identifier "$COMPANY_CODE").local}"
TENANT_ADMIN_DISPLAY_NAME="${TENANT_ADMIN_DISPLAY_NAME:-${COMPANY_CODE} Admin}"
TENANT_ADMIN_FIRST_NAME="${TENANT_ADMIN_FIRST_NAME:-${COMPANY_CODE}}"
TENANT_ADMIN_LAST_NAME="${TENANT_ADMIN_LAST_NAME:-Admin}"
TENANT_ADMIN_CENTRAL_USER_ID="${TENANT_ADMIN_CENTRAL_USER_ID:-}"

sql_escape_literal() {
  printf "%s" "$1" | sed "s/'/''/g"
}

render_init_sql_file() {
  local source_path="$1"
  local target_path="$2"
  COMPANY_CODE="$COMPANY_CODE" \
  TENANT_DB_APP_USER="$TENANT_DB_APP_USER" \
  TENANT_DB_APP_PASSWORD="$TENANT_DB_APP_PASSWORD" \
  TENANT_ADMIN_EMAIL="$TENANT_ADMIN_EMAIL" \
  TENANT_ADMIN_CENTRAL_USER_ID="$TENANT_ADMIN_CENTRAL_USER_ID" \
  TENANT_ADMIN_DISPLAY_NAME="$TENANT_ADMIN_DISPLAY_NAME" \
  TENANT_ADMIN_FIRST_NAME="$TENANT_ADMIN_FIRST_NAME" \
  TENANT_ADMIN_LAST_NAME="$TENANT_ADMIN_LAST_NAME" \
  node - "$source_path" "$target_path" <<'NODE'
const fs = require('fs');
const path = require('path');

const [, , sourcePath, targetPath] = process.argv;
const dataDir = path.join(path.dirname(sourcePath), 'data');

function readMaybe(fileName, fallback = '[]') {
  const fullPath = path.join(dataDir, fileName);
  return fs.existsSync(fullPath) ? fs.readFileSync(fullPath, 'utf8').trim() : fallback;
}

const replacements = new Map([
  ['{{COMPANY_CODE}}', String(process.env.COMPANY_CODE || '')],
  ['{{TENANT_DB_APP_USER}}', String(process.env.TENANT_DB_APP_USER || '')],
  ['{{TENANT_DB_APP_PASSWORD}}', String(process.env.TENANT_DB_APP_PASSWORD || '')],
  ['{{TENANT_ADMIN_EMAIL}}', String(process.env.TENANT_ADMIN_EMAIL || '')],
  ['{{TENANT_ADMIN_CENTRAL_USER_ID}}', String(process.env.TENANT_ADMIN_CENTRAL_USER_ID || '')],
  ['{{TENANT_ADMIN_DISPLAY_NAME}}', String(process.env.TENANT_ADMIN_DISPLAY_NAME || '')],
  ['{{TENANT_ADMIN_FIRST_NAME}}', String(process.env.TENANT_ADMIN_FIRST_NAME || '')],
  ['{{TENANT_ADMIN_LAST_NAME}}', String(process.env.TENANT_ADMIN_LAST_NAME || '')],
  ['{{SERVICE_AND_COUNTRY_JSON}}', readMaybe('glodacert.serviceAndCountry.json')],
  ['{{SUBPROJECT_DOCUMENT_LIST_JSON}}', readMaybe('glodacert.subProjectDocumentList.json')],
]);

let sql = fs.readFileSync(sourcePath, 'utf8');
for (const [needle, value] of replacements.entries()) {
  sql = sql.split(needle).join(value);
}
fs.writeFileSync(targetPath, sql);
NODE
}

collect_init_sql_files() {
  local init_path="$1"
  if [[ -f "$init_path" ]]; then
    printf '%s\n' "$init_path"
    return 0
  fi

  if [[ -d "$init_path" ]]; then
    find "$init_path" -maxdepth 1 -type f -name '*.sql' | sort
    return 0
  fi

  echo "Error: init SQL path not found: ${init_path}" >&2
  return 1
}

TENANT_DB_PASSWORD_SQL="$(sql_escape_literal "$TENANT_DB_PASSWORD")"
TENANT_DB_NAME_SQL="$(sql_escape_literal "$TENANT_DB_NAME")"
TENANT_DB_USER_SQL="$(sql_escape_literal "$TENANT_DB_USER")"
TENANT_DB_APP_PASSWORD_SQL="$(sql_escape_literal "$TENANT_DB_APP_PASSWORD")"
TENANT_DB_APP_USER_SQL="$(sql_escape_literal "$TENANT_DB_APP_USER")"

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

DO \$\$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = '${TENANT_DB_APP_USER_SQL}') THEN
    EXECUTE 'CREATE ROLE "${TENANT_DB_APP_USER}" LOGIN PASSWORD ''${TENANT_DB_APP_PASSWORD_SQL}''';
  ELSE
    EXECUTE 'ALTER ROLE "${TENANT_DB_APP_USER}" WITH LOGIN PASSWORD ''${TENANT_DB_APP_PASSWORD_SQL}''';
  END IF;
END
\$\$;

SELECT format('CREATE DATABASE %I OWNER %I', '${TENANT_DB_NAME_SQL}', '${TENANT_DB_USER_SQL}')
WHERE NOT EXISTS (SELECT 1 FROM pg_database WHERE datname = '${TENANT_DB_NAME_SQL}')
\gexec

GRANT ALL PRIVILEGES ON DATABASE "${TENANT_DB_NAME}" TO "${TENANT_DB_USER}";
GRANT CONNECT, TEMP ON DATABASE "${TENANT_DB_NAME}" TO "${TENANT_DB_APP_USER}";
EOF
)

if [[ -z "$INIT_SQL" ]]; then
  if ! INIT_SQL="$(resolve_tenant_init_sql_path)"; then
    echo "Error: could not resolve tenant template init SQL directory." >&2
    exit 1
  fi
fi

if [[ "$DRY_RUN" == "true" ]]; then
  echo "[DRY RUN] Would execute against: ${ADMIN_URL}"
  echo "$SQL"
  if [[ -e "$INIT_SQL" ]]; then
    echo "[DRY RUN] Would initialize tenant schema using:"
    collect_init_sql_files "$INIT_SQL" | sed 's/^/  - /'
  fi
  if [[ "$RESET_PUBLIC_SCHEMA" == "true" ]]; then
    echo "[DRY RUN] Would reset public schema before initialization."
  fi
  exit 0
fi

if command -v psql >/dev/null 2>&1; then
  psql "$ADMIN_URL" -v ON_ERROR_STOP=1 <<<"$SQL"
else
  if ! command -v node >/dev/null 2>&1; then
    echo "Error: neither 'psql' nor 'node' is available to provision the tenant database." >&2
    exit 1
  fi

  unset NODE_OPTIONS

  ADMIN_URL="$ADMIN_URL" \
  ADMIN_USER="$ADMIN_USER" \
  ADMIN_PASS="$ADMIN_PASS" \
  DB_HOST="$DB_HOST" \
  DB_PORT="$DB_PORT" \
  TENANT_DB_NAME="$TENANT_DB_NAME" \
  TENANT_DB_USER="$TENANT_DB_USER" \
  TENANT_DB_PASSWORD="$TENANT_DB_PASSWORD" \
  TENANT_DB_APP_USER="$TENANT_DB_APP_USER" \
  TENANT_DB_APP_PASSWORD="$TENANT_DB_APP_PASSWORD" \
  COMPANY_CODE="$COMPANY_CODE" \
  TENANT_ADMIN_EMAIL="${TENANT_ADMIN_EMAIL:-}" \
  TENANT_ADMIN_CENTRAL_USER_ID="${TENANT_ADMIN_CENTRAL_USER_ID:-}" \
  TENANT_ADMIN_DISPLAY_NAME="${TENANT_ADMIN_DISPLAY_NAME:-}" \
  TENANT_ADMIN_FIRST_NAME="${TENANT_ADMIN_FIRST_NAME:-}" \
  TENANT_ADMIN_LAST_NAME="${TENANT_ADMIN_LAST_NAME:-}" \
  RESET_PUBLIC_SCHEMA="$RESET_PUBLIC_SCHEMA" \
  INIT_SQL="$INIT_SQL" \
  node <<'NODE'
const fs = require('fs');
const path = require('path');
const { Client } = require('pg');

function quoteIdent(value) {
  return `"${String(value).replace(/"/g, '""')}"`;
}

function quoteLiteral(value) {
  return `'${String(value).replace(/'/g, "''")}'`;
}

async function ensureRoleAndDatabase() {
  const adminClient = new Client({ connectionString: process.env.ADMIN_URL });
  const tenantDbName = String(process.env.TENANT_DB_NAME || '').trim();
  const tenantDbOwnerUser = String(process.env.TENANT_DB_USER || '').trim();
  const tenantDbOwnerPassword = String(process.env.TENANT_DB_PASSWORD || '');
  const tenantDbAppUser = String(process.env.TENANT_DB_APP_USER || '').trim();
  const tenantDbAppPassword = String(process.env.TENANT_DB_APP_PASSWORD || '');

  await adminClient.connect();
  try {
    const ownerRoleExists = await adminClient.query('SELECT 1 FROM pg_roles WHERE rolname = $1 LIMIT 1', [tenantDbOwnerUser]);
    if (ownerRoleExists.rowCount > 0) {
      await adminClient.query(
        `ALTER ROLE ${quoteIdent(tenantDbOwnerUser)} WITH LOGIN PASSWORD ${quoteLiteral(tenantDbOwnerPassword)}`,
      );
    } else {
      await adminClient.query(
        `CREATE ROLE ${quoteIdent(tenantDbOwnerUser)} LOGIN PASSWORD ${quoteLiteral(tenantDbOwnerPassword)}`,
      );
    }

    const appRoleExists = await adminClient.query('SELECT 1 FROM pg_roles WHERE rolname = $1 LIMIT 1', [tenantDbAppUser]);
    if (appRoleExists.rowCount > 0) {
      await adminClient.query(
        `ALTER ROLE ${quoteIdent(tenantDbAppUser)} WITH LOGIN PASSWORD ${quoteLiteral(tenantDbAppPassword)}`,
      );
    } else {
      await adminClient.query(
        `CREATE ROLE ${quoteIdent(tenantDbAppUser)} LOGIN PASSWORD ${quoteLiteral(tenantDbAppPassword)}`,
      );
    }

    const databaseExists = await adminClient.query(
      'SELECT 1 FROM pg_database WHERE datname = $1 LIMIT 1',
      [tenantDbName],
    );
    if (databaseExists.rowCount === 0) {
      await adminClient.query(
        `CREATE DATABASE ${quoteIdent(tenantDbName)} OWNER ${quoteIdent(tenantDbOwnerUser)}`,
      );
    }

    await adminClient.query(
      `GRANT ALL PRIVILEGES ON DATABASE ${quoteIdent(tenantDbName)} TO ${quoteIdent(tenantDbOwnerUser)}`,
    );
    await adminClient.query(
      `GRANT CONNECT, TEMP ON DATABASE ${quoteIdent(tenantDbName)} TO ${quoteIdent(tenantDbAppUser)}`,
    );
  } finally {
    await adminClient.end().catch(() => {});
  }
}

async function applyInitSql() {
  const initSqlPath = String(process.env.INIT_SQL || '').trim();
  if (!initSqlPath) return;
  if (!fs.existsSync(initSqlPath)) {
    throw new Error(`Init SQL path not found: ${initSqlPath}`);
  }

  const tenantUrl = `postgresql://${encodeURIComponent(process.env.ADMIN_USER || '')}:${encodeURIComponent(process.env.ADMIN_PASS || '')}@${process.env.DB_HOST}:${process.env.DB_PORT}/${encodeURIComponent(process.env.TENANT_DB_NAME || '')}`;
  const tenantClient = new Client({ connectionString: tenantUrl });
  const initSqlFiles = fs.statSync(initSqlPath).isDirectory()
    ? fs
        .readdirSync(initSqlPath)
        .filter((name) => name.toLowerCase().endsWith('.sql'))
        .sort((left, right) => left.localeCompare(right))
        .map((name) => path.join(initSqlPath, name))
    : [initSqlPath];
  const readMaybe = (dirPath, fileName, fallback = '[]') => {
    const fullPath = path.join(dirPath, 'data', fileName);
    return fs.existsSync(fullPath) ? fs.readFileSync(fullPath, 'utf8').trim() : fallback;
  };

  await tenantClient.connect();
  try {
    if (String(process.env.RESET_PUBLIC_SCHEMA || '').toLowerCase() === 'true') {
      await tenantClient.query('DROP SCHEMA IF EXISTS public CASCADE');
      await tenantClient.query('CREATE SCHEMA public');
      await tenantClient.query('GRANT ALL ON SCHEMA public TO postgres');
      await tenantClient.query('GRANT ALL ON SCHEMA public TO public');
    }
    for (const sqlFile of initSqlFiles) {
      const sourceDir = path.dirname(sqlFile);
      const sql = fs
        .readFileSync(sqlFile, 'utf8')
        .replace(/{{COMPANY_CODE}}/g, String(process.env.COMPANY_CODE || ''))
        .replace(/{{TENANT_DB_APP_USER}}/g, String(process.env.TENANT_DB_APP_USER || ''))
        .replace(/{{TENANT_DB_APP_PASSWORD}}/g, String(process.env.TENANT_DB_APP_PASSWORD || ''))
        .replace(/{{TENANT_ADMIN_EMAIL}}/g, String(process.env.TENANT_ADMIN_EMAIL || ''))
        .replace(/{{TENANT_ADMIN_CENTRAL_USER_ID}}/g, String(process.env.TENANT_ADMIN_CENTRAL_USER_ID || ''))
        .replace(/{{TENANT_ADMIN_DISPLAY_NAME}}/g, String(process.env.TENANT_ADMIN_DISPLAY_NAME || ''))
        .replace(/{{TENANT_ADMIN_FIRST_NAME}}/g, String(process.env.TENANT_ADMIN_FIRST_NAME || ''))
        .replace(/{{TENANT_ADMIN_LAST_NAME}}/g, String(process.env.TENANT_ADMIN_LAST_NAME || ''))
        .replace(/{{SERVICE_AND_COUNTRY_JSON}}/g, readMaybe(sourceDir, 'glodacert.serviceAndCountry.json'))
        .replace(/{{SUBPROJECT_DOCUMENT_LIST_JSON}}/g, readMaybe(sourceDir, 'glodacert.subProjectDocumentList.json'));
      await tenantClient.query(sql);
    }
  } finally {
    await tenantClient.end().catch(() => {});
  }
}

async function grantTenantPrivileges() {
  const tenantUrl = `postgresql://${encodeURIComponent(process.env.ADMIN_USER || '')}:${encodeURIComponent(process.env.ADMIN_PASS || '')}@${process.env.DB_HOST}:${process.env.DB_PORT}/${encodeURIComponent(process.env.TENANT_DB_NAME || '')}`;
  const tenantClient = new Client({ connectionString: tenantUrl });
  const tenantDbOwnerUser = String(process.env.TENANT_DB_USER || '').trim();
  const tenantDbAppUser = String(process.env.TENANT_DB_APP_USER || '').trim();

  await tenantClient.connect();
  try {
    await tenantClient.query(`GRANT USAGE, CREATE ON SCHEMA public TO ${quoteIdent(tenantDbOwnerUser)}`);
    await tenantClient.query(`GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO ${quoteIdent(tenantDbOwnerUser)}`);
    await tenantClient.query(`GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO ${quoteIdent(tenantDbOwnerUser)}`);
    await tenantClient.query(`GRANT ALL PRIVILEGES ON ALL FUNCTIONS IN SCHEMA public TO ${quoteIdent(tenantDbOwnerUser)}`);
    await tenantClient.query(`ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL PRIVILEGES ON TABLES TO ${quoteIdent(tenantDbOwnerUser)}`);
    await tenantClient.query(`ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL PRIVILEGES ON SEQUENCES TO ${quoteIdent(tenantDbOwnerUser)}`);
    await tenantClient.query(`ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL PRIVILEGES ON FUNCTIONS TO ${quoteIdent(tenantDbOwnerUser)}`);

    await tenantClient.query(`GRANT USAGE ON SCHEMA public TO ${quoteIdent(tenantDbAppUser)}`);
    await tenantClient.query(`GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO ${quoteIdent(tenantDbAppUser)}`);
    await tenantClient.query(`ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO ${quoteIdent(tenantDbAppUser)}`);
  } finally {
    await tenantClient.end().catch(() => {});
  }
}

(async () => {
  await ensureRoleAndDatabase();
  await applyInitSql();
  await grantTenantPrivileges();
})().catch((error) => {
  console.error(error?.stack || error?.message || String(error));
  process.exit(1);
});
NODE
fi

if [[ -n "$INIT_SQL" ]]; then
  if command -v psql >/dev/null 2>&1; then
    if [[ "$RESET_PUBLIC_SCHEMA" == "true" ]]; then
      psql "postgresql://${ADMIN_USER}:${ADMIN_PASS}@${DB_HOST}:${DB_PORT}/${TENANT_DB_NAME}" -v ON_ERROR_STOP=1 <<'EOF'
DROP SCHEMA IF EXISTS public CASCADE;
CREATE SCHEMA public;
GRANT ALL ON SCHEMA public TO postgres;
GRANT ALL ON SCHEMA public TO public;
EOF
    fi
    while IFS= read -r init_sql_file; do
      TMP_SQL="$(mktemp)"
      trap 'rm -f "$TMP_SQL"' EXIT
      render_init_sql_file "$init_sql_file" "$TMP_SQL"
      psql "postgresql://${ADMIN_USER}:${ADMIN_PASS}@${DB_HOST}:${DB_PORT}/${TENANT_DB_NAME}" -v ON_ERROR_STOP=1 -f "$TMP_SQL"
      rm -f "$TMP_SQL"
      trap - EXIT
    done < <(collect_init_sql_files "$INIT_SQL")
  fi
fi

if command -v psql >/dev/null 2>&1; then
  psql "postgresql://${ADMIN_USER}:${ADMIN_PASS}@${DB_HOST}:${DB_PORT}/${TENANT_DB_NAME}" -v ON_ERROR_STOP=1 <<EOF
GRANT USAGE, CREATE ON SCHEMA public TO "${TENANT_DB_USER}";
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO "${TENANT_DB_USER}";
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO "${TENANT_DB_USER}";
GRANT ALL PRIVILEGES ON ALL FUNCTIONS IN SCHEMA public TO "${TENANT_DB_USER}";
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL PRIVILEGES ON TABLES TO "${TENANT_DB_USER}";
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL PRIVILEGES ON SEQUENCES TO "${TENANT_DB_USER}";
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL PRIVILEGES ON FUNCTIONS TO "${TENANT_DB_USER}";
GRANT USAGE ON SCHEMA public TO "${TENANT_DB_APP_USER}";
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO "${TENANT_DB_APP_USER}";
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO "${TENANT_DB_APP_USER}";
EOF
fi

echo "Tenant DB ready."
echo "company_code: ${COMPANY_CODE}"
echo "tenant_db_name: ${TENANT_DB_NAME}"
echo "tenant_db_user: ${TENANT_DB_USER}"
echo "tenant_db_app_user: ${TENANT_DB_APP_USER}"
echo "tenant_db_host: ${DB_HOST}"
echo "tenant_db_port: ${DB_PORT}"
echo "tenant_connection_string: postgresql://${TENANT_DB_USER}:${TENANT_DB_PASSWORD}@${DB_HOST}:${DB_PORT}/${TENANT_DB_NAME}"
echo "tenant_app_connection_string: postgresql://${TENANT_DB_APP_USER}:${TENANT_DB_APP_PASSWORD}@${DB_HOST}:${DB_PORT}/${TENANT_DB_NAME}"
