#!/usr/bin/env bash
set -euo pipefail

APP_DIR="${OS_DEPLOY_APP_DIR:-/home/theone/src/OS}"
ENV_FILE="${OS_DEPLOY_ENV_FILE:-.env.uat}"
ROLE="${OS_DEPLOY_ROLE:-all}"

while [[ $# -gt 0 ]]; do
  case "$1" in
    --app-dir)
      APP_DIR="$2"
      shift 2
      ;;
    --env-file)
      ENV_FILE="$2"
      shift 2
      ;;
    --role)
      ROLE="$2"
      shift 2
      ;;
    --help|-h)
      cat <<'USAGE'
Usage: deploy-uat-safe.sh [options]

Options:
  --app-dir <path>   Repo path on target host.
  --env-file <path>  Env file path (default: .env.uat under app dir).
  --role <name>      all | vm1_frontend | vm2_service | vm3_core | manifest-tenant-db-hosts
USAGE
      exit 0
      ;;
    *)
      echo "ERROR: Unknown argument: $1"
      exit 1
      ;;
  esac
done

cd "$APP_DIR"

if [[ ! -f "$ENV_FILE" ]]; then
  ENV_FILE="$APP_DIR/$ENV_FILE"
fi

if [[ ! -f "$ENV_FILE" ]]; then
  echo "ERROR: Env file not found: $ENV_FILE"
  exit 1
fi

echo "UAT deploy start (role=$ROLE)"

COMPOSE_FILES=(
  -f infrastructure/docker/docker-compose.base.yml
  -f infrastructure/docker/docker-compose.auth.yml
  -f infrastructure/docker/docker-compose.tenant.yml
  -f infrastructure/docker/docker-compose.monitor.yml
)

LOGIN_HEALTHCHECK_URL_PRIMARY="${LOGIN_HEALTHCHECK_URL:-http://127.0.0.1:${LOGIN_BACKEND_PORT:-39999}/health}"
LOGIN_HEALTHCHECK_URL_FALLBACK="http://127.0.0.1:${LOGIN_BACKEND_PORT:-39999}/api/health"
TENANT_HEALTHCHECK_URL="${TENANT_HEALTHCHECK_URL:-http://127.0.0.1:${TENANT_MGMT_BACKEND_PORT:-31001}/health}"
MONITOR_HEALTHCHECK_URL="${MONITOR_HEALTHCHECK_URL:-http://127.0.0.1:${SYSTEM_MONITOR_BACKEND_PORT:-31003}/health}"
LOGIN_FE_HEALTHCHECK_URL="${LOGIN_FE_HEALTHCHECK_URL:-http://127.0.0.1:${LOGIN_FRONTEND_PORT:-49999}}"
OS_FE_HEALTHCHECK_URL="${OS_FE_HEALTHCHECK_URL:-http://127.0.0.1:${OS_FRONTEND_PORT:-40000}}"

compose() {
  docker compose --env-file "$ENV_FILE" "${COMPOSE_FILES[@]}" "$@"
}

probe_url() {
  local url="$1"
  curl -fsS --max-time 8 "$url" >/dev/null
}

probe_login_health() {
  if probe_url "$LOGIN_HEALTHCHECK_URL_PRIMARY"; then
    return 0
  fi

  probe_url "$LOGIN_HEALTHCHECK_URL_FALLBACK"
}

detect_central_migration_mode() {
  pnpm --dir apps/login-service-backend exec node - <<'NODE'
const { Client } = require('pg');

(async () => {
  const client = new Client({ connectionString: process.env.CENTRAL_DATABASE_URL });
  await client.connect();

  try {
    const { rows } = await client.query(`
      SELECT
        EXISTS (
          SELECT 1
          FROM information_schema.tables
          WHERE table_schema = 'public'
            AND table_name = '_prisma_migrations'
        ) AS has_prisma_migrations,
        COUNT(*)::int AS user_table_count
      FROM information_schema.tables
      WHERE table_schema NOT IN ('pg_catalog', 'information_schema')
        AND table_type = 'BASE TABLE'
    `);

    const row = rows[0] ?? { has_prisma_migrations: false, user_table_count: 0 };
    if (row.has_prisma_migrations) {
      console.log('prisma');
      return;
    }

    if (Number(row.user_table_count ?? 0) > 0) {
      console.log('legacy');
      return;
    }

    console.log('empty');
  } finally {
    await client.end();
  }
})().catch((error) => {
  console.error(error instanceof Error ? error.stack ?? error.message : String(error));
  process.exit(1);
});
NODE
}

detect_tenant_migration_mode() {
  TARGET_DATABASE_URL="$1" \
    pnpm --dir apps/login-service-backend exec node - <<'NODE'
const { Client } = require('pg');

(async () => {
  const connectionString = process.env.TARGET_DATABASE_URL;
  if (!connectionString) {
    throw new Error('TARGET_DATABASE_URL is not set');
  }

  const client = new Client({ connectionString });
  await client.connect();

  try {
    const { rows } = await client.query(`
      SELECT
        EXISTS (
          SELECT 1
          FROM information_schema.tables
          WHERE table_schema = 'public'
            AND table_name = '_prisma_migrations'
        ) AS has_prisma_migrations,
        COUNT(*)::int AS user_table_count
      FROM information_schema.tables
      WHERE table_schema NOT IN ('pg_catalog', 'information_schema')
        AND table_type = 'BASE TABLE'
    `);

    const row = rows[0] ?? { has_prisma_migrations: false, user_table_count: 0 };
    if (row.has_prisma_migrations) {
      console.log('prisma');
      return;
    }

    if (Number(row.user_table_count ?? 0) > 0) {
      console.log('legacy');
      return;
    }

    console.log('empty');
  } finally {
    await client.end();
  }
})().catch((error) => {
  console.error(error instanceof Error ? error.stack ?? error.message : String(error));
  process.exit(1);
});
NODE
}

run_central_sql_file() {
  local sql_file="$1"

  if [[ ! -f "$sql_file" ]]; then
    echo "ERROR: Central SQL file not found: $sql_file"
    exit 1
  fi

  CENTRAL_SQL_FILE="$sql_file" APP_DIR="$APP_DIR" \
    pnpm --dir apps/login-service-backend exec node - <<'NODE'
const fs = require('fs');
const path = require('path');
const { Client } = require('pg');

(async () => {
  const rawSqlFile = process.env.CENTRAL_SQL_FILE;
  const appDir = process.env.APP_DIR;
  const sqlFile = rawSqlFile && path.isAbsolute(rawSqlFile)
    ? rawSqlFile
    : path.resolve(appDir || process.cwd(), rawSqlFile || '');

  if (!sqlFile) {
    throw new Error('CENTRAL_SQL_FILE is not set');
  }

  const sql = fs.readFileSync(sqlFile, 'utf8');
  const client = new Client({ connectionString: process.env.CENTRAL_DATABASE_URL });
  await client.connect();

  try {
    await client.query(sql);
  } finally {
    await client.end();
  }
})().catch((error) => {
  console.error(error instanceof Error ? error.stack ?? error.message : String(error));
  process.exit(1);
});
NODE
}

central_saga_tables_exist() {
  pnpm --dir apps/login-service-backend exec node - <<'NODE'
const { Client } = require('pg');

(async () => {
  const client = new Client({ connectionString: process.env.CENTRAL_DATABASE_URL });
  await client.connect();

  try {
    const { rows } = await client.query(`
      SELECT
        EXISTS (
          SELECT 1
          FROM information_schema.tables
          WHERE table_schema = 'public'
            AND table_name = 'tenant_provision_saga'
        ) AS has_saga,
        EXISTS (
          SELECT 1
          FROM information_schema.tables
          WHERE table_schema = 'public'
            AND table_name = 'tenant_provision_saga_step'
        ) AS has_saga_step
    `);

    const row = rows[0] ?? { has_saga: false, has_saga_step: false };
    console.log(row.has_saga && row.has_saga_step ? 'yes' : 'no');
  } finally {
    await client.end();
  }
})().catch((error) => {
  console.error(error instanceof Error ? error.stack ?? error.message : String(error));
  process.exit(1);
});
NODE
}

write_tenant_db_host_manifest() {
  mkdir -p tmp

  if [[ -z "${CENTRAL_DATABASE_URL:-}" ]]; then
    echo "INFO: CENTRAL_DATABASE_URL empty, skip tenant host manifest"
    : > tmp/tenant-db-hosts.txt
    return 0
  fi

  local hosts
  hosts="$({
    pnpm --dir apps/login-service-backend exec node - <<'NODE'
const { Client } = require('pg');

(async () => {
  const client = new Client({ connectionString: process.env.CENTRAL_DATABASE_URL });
  await client.connect();

  try {
    const colRows = await client.query(`
      SELECT column_name
      FROM information_schema.columns
      WHERE table_schema = 'public'
        AND table_name = 'tenant_db_endpoint'
    `);
    const cols = new Set((colRows.rows || []).map((r) => String(r.column_name || '').trim()));

    let query = null;
    if (cols.has('tenant_id')) {
      query = `
        SELECT DISTINCT NULLIF(BTRIM(tde.db_host), '') AS db_host
        FROM tenant_db_endpoint tde
        JOIN tenant_registry tr ON tr.id = tde.tenant_id
        WHERE tde.status = 'active'
          AND COALESCE(tde.is_deleted, false) = false
          AND COALESCE(tr.is_deleted, false) = false
          AND NULLIF(BTRIM(tde.db_host), '') IS NOT NULL
        ORDER BY 1
      `;
    } else if (cols.has('tenant_code')) {
      query = `
        SELECT DISTINCT NULLIF(BTRIM(tde.db_host), '') AS db_host
        FROM tenant_db_endpoint tde
        LEFT JOIN tenant_registry tr ON tr.company_code = tde.tenant_code
        WHERE tde.status = 'active'
          AND COALESCE(tde.is_deleted, false) = false
          AND (tr.id IS NULL OR COALESCE(tr.is_deleted, false) = false)
          AND NULLIF(BTRIM(tde.db_host), '') IS NOT NULL
        ORDER BY 1
      `;
    }

    if (!query) {
      return;
    }

    const rows = await client.query(query);
    for (const row of rows.rows || []) {
      if (row.db_host) {
        console.log(String(row.db_host).trim());
      }
    }
  } finally {
    await client.end();
  }
})().catch((error) => {
  console.error(error instanceof Error ? error.stack ?? error.message : String(error));
  process.exit(1);
});
NODE
  } || true)"

  printf '%s\n' "$hosts" | sed '/^\s*$/d' | sort -u > tmp/tenant-db-hosts.txt
  echo "INFO: wrote tmp/tenant-db-hosts.txt"
}

prepare_env() {
  set -a
  source "$ENV_FILE"
  set +a

  : "${CENTRAL_DATABASE_URL:?CENTRAL_DATABASE_URL must be set in $ENV_FILE}"

  for optional_var in \
    CENTRAL_DB_NAME CENTRAL_DB_USER CENTRAL_DB_PASS \
    TENANT_00001_DB_NAME TENANT_00001_DB_USER TENANT_00001_DB_PASS \
    TENANT_00002_DB_NAME TENANT_00002_DB_USER TENANT_00002_DB_PASS \
    TENANT_00003_DB_NAME TENANT_00003_DB_USER TENANT_00003_DB_PASS
  do
    export "${optional_var}=${!optional_var:-}"
  done
}

run_install_and_generate() {
  pnpm install
  pnpm prisma generate --schema=packages/prisma/central/schema.prisma
  pnpm prisma generate --schema=packages/prisma/tenant/schema.prisma
}

run_central_migration() {
  echo "Running central migration"
  local mode
  mode="$(detect_central_migration_mode)"

  case "$mode" in
    prisma|empty)
      pnpm --dir packages/prisma exec prisma migrate deploy --config central/prisma.config.ts
      ;;
    legacy)
      if [[ "$(central_saga_tables_exist)" == "yes" ]]; then
        echo "INFO: legacy central saga tables already exist, skip compatibility SQL"
      else
        run_central_sql_file "infrastructure/docker/init/central/092_uggrade_saga.sql"
      fi
      ;;
    *)
      echo "ERROR: unknown central migration mode: $mode"
      exit 1
      ;;
  esac
}

run_tenant_schema_sync() {
  echo "Running tenant schema sync"

  local endpoints
  endpoints="$({
    pnpm --dir apps/login-service-backend exec node - <<'NODE'
const { createDecipheriv } = require('crypto');
const { Client } = require('pg');

const ENCRYPTED_PREFIX = 'enc:v1:';
const IV_LENGTH = 12;
const AUTH_TAG_LENGTH = 16;

function parseEncryptionKey(raw) {
  const input = String(raw || '').trim();
  let key;
  if (/^[0-9a-fA-F]{64}$/.test(input)) {
    key = Buffer.from(input, 'hex');
  } else {
    key = Buffer.from(input, 'base64');
  }
  if (key.length !== 32) {
    throw new Error('TENANT_DB_PASSWORD_ENCRYPTION_KEY must decode to exactly 32 bytes');
  }
  return key;
}

function decryptTenantDbPassword(stored) {
  const value = String(stored || '');
  if (!value.startsWith(ENCRYPTED_PREFIX)) {
    return value;
  }

  const rawKey = process.env.TENANT_DB_PASSWORD_ENCRYPTION_KEY;
  if (!rawKey) {
    throw new Error('TENANT_DB_PASSWORD_ENCRYPTION_KEY is required to decrypt encrypted DB passwords');
  }

  const key = parseEncryptionKey(rawKey);
  const encoded = value.slice(ENCRYPTED_PREFIX.length);
  const payload = Buffer.from(encoded, 'base64url');

  if (payload.length <= IV_LENGTH + AUTH_TAG_LENGTH) {
    throw new Error('Encrypted DB password payload is invalid');
  }

  const iv = payload.subarray(0, IV_LENGTH);
  const authTag = payload.subarray(IV_LENGTH, IV_LENGTH + AUTH_TAG_LENGTH);
  const ciphertext = payload.subarray(IV_LENGTH + AUTH_TAG_LENGTH);
  const decipher = createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(authTag);
  return Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString('utf8');
}

function resolveDbPassword(row, tenantKey) {
  const credentialRef = String(row.credential_ref || '').trim();

  if (credentialRef.startsWith('env:')) {
    const envVarName = credentialRef.slice('env:'.length).trim();
    const envValue = process.env[envVarName];
    if (!envVarName || !envValue) {
      throw new Error(`credential_ref ${credentialRef} is not available for tenant ${tenantKey}`);
    }
    return envValue;
  }

  if (row.db_password == null) {
    throw new Error(`No usable DB credential for tenant ${tenantKey}`);
  }

  return decryptTenantDbPassword(row.db_password);
}

function buildTenantUrl(row, tenantKey) {
  const url = new URL('postgres://localhost');
  url.username = row.db_user ?? '';
  url.password = resolveDbPassword(row, tenantKey);
  url.hostname = row.db_host;
  url.port = String(row.db_port ?? 5432);
  url.pathname = `/${row.db_name}`;
  url.searchParams.set('schema', 'public');
  url.searchParams.set('sslmode', String(row.ssl_mode ?? 'disable'));
  url.searchParams.set('connect_timeout', String(Math.max(1, Math.ceil(Number(row.connect_timeout_ms ?? 3000) / 1000))));
  url.searchParams.set('connection_limit', String(Math.max(1, Number(row.pool_max ?? 20))));
  return url.toString();
}

(async () => {
  const client = new Client({ connectionString: process.env.CENTRAL_DATABASE_URL });
  await client.connect();

  try {
    const colRows = await client.query(`
      SELECT column_name
      FROM information_schema.columns
      WHERE table_schema = 'public'
        AND table_name = 'tenant_db_endpoint'
    `);
    const cols = new Set((colRows.rows || []).map((r) => String(r.column_name || '').trim()));

    let rows = [];

    if (cols.has('tenant_id')) {
      const res = await client.query(`
        SELECT
          tde.tenant_id AS tenant_key,
          tde.db_name,
          tde.db_user,
          tde.db_password,
          tde.credential_ref,
          tde.db_host,
          tde.db_port,
          tde.ssl_mode,
          tde.connect_timeout_ms,
          tde.pool_max
        FROM tenant_db_endpoint tde
        JOIN tenant_registry tr ON tr.id = tde.tenant_id
        WHERE COALESCE(tde.is_deleted, false) = false
          AND tde.status = 'active'
          AND COALESCE(tr.is_deleted, false) = false
        ORDER BY tde.tenant_id ASC
      `);
      rows = res.rows || [];
    } else if (cols.has('tenant_code')) {
      const res = await client.query(`
        SELECT
          COALESCE(tr.id, tde.tenant_code) AS tenant_key,
          tde.db_name,
          tde.db_user,
          tde.db_password,
          tde.credential_ref,
          tde.db_host,
          tde.db_port,
          tde.ssl_mode,
          tde.connect_timeout_ms,
          tde.pool_max
        FROM tenant_db_endpoint tde
        LEFT JOIN tenant_registry tr ON tr.company_code = tde.tenant_code
        WHERE COALESCE(tde.is_deleted, false) = false
          AND tde.status = 'active'
          AND (tr.id IS NULL OR COALESCE(tr.is_deleted, false) = false)
        ORDER BY COALESCE(tr.id, tde.tenant_code) ASC
      `);
      rows = res.rows || [];
    }

    for (const row of rows) {
      const tenantKey = String(row.tenant_key || '').trim();
      if (!tenantKey || !row.db_host || !row.db_name || !row.db_user) {
        continue;
      }
      console.log([tenantKey, row.db_name, buildTenantUrl(row, tenantKey)].join('\t'));
    }
  } finally {
    await client.end();
  }
})().catch((error) => {
  console.error(error instanceof Error ? error.stack ?? error.message : String(error));
  process.exit(1);
});
NODE
  } || true)"

  if [[ -z "${endpoints//[$'\t\r\n ']}" ]]; then
    echo "INFO: no active tenant endpoints found, skip tenant schema sync"
    return 0
  fi

  while IFS=$'\t' read -r tenant_id db_name tenant_db_url; do
    [[ -z "${tenant_id:-}" ]] && continue
    echo "Syncing $tenant_id ($db_name)"

    mode="$(detect_tenant_migration_mode "$tenant_db_url")"
    case "$mode" in
      prisma|empty)
        TENANT_DATABASE_URL="$tenant_db_url" pnpm --dir packages/prisma exec prisma db push --config tenant/prisma.config.ts
        ;;
      legacy)
        echo "INFO: $tenant_id is legacy SQL-managed, skip Prisma db push"
        ;;
      *)
        echo "ERROR: unknown tenant migration mode for $tenant_id: $mode"
        exit 1
        ;;
    esac
  done <<< "$endpoints"
}

deploy_vm1_frontend() {
  compose up -d --build --no-deps \
    login-service-frontend \
    os-frontend-app \
    tenant-management-frontend \
    system-monitor-frontend \
    cra-reporting-frontend

  sleep 8
  probe_url "$LOGIN_FE_HEALTHCHECK_URL"
  probe_url "$OS_FE_HEALTHCHECK_URL"
}

deploy_vm2_service() {
  compose up -d --build --no-deps \
    tenant-management-backend \
    system-monitor-backend \
    cra-reporting-backend

  sleep 8
  probe_url "$TENANT_HEALTHCHECK_URL"
  probe_url "$MONITOR_HEALTHCHECK_URL"
}

deploy_vm3_core() {
  run_install_and_generate
  run_central_migration
  run_tenant_schema_sync

  compose up -d --build redis rabbitmq login-service-backend

  sleep 10
  probe_login_health
}

deploy_all() {
  run_install_and_generate
  run_central_migration
  run_tenant_schema_sync

  compose build
  compose up -d

  sleep 10
  probe_login_health
}

prepare_env

case "$ROLE" in
  vm1_frontend)
    deploy_vm1_frontend
    ;;
  vm2_service)
    deploy_vm2_service
    ;;
  vm3_core)
    deploy_vm3_core
    ;;
  manifest-tenant-db-hosts)
    write_tenant_db_host_manifest
    ;;
  all)
    deploy_all
    ;;
  *)
    echo "ERROR: Unknown role: $ROLE"
    exit 1
    ;;
esac

echo "UAT deploy success (role=$ROLE)"
