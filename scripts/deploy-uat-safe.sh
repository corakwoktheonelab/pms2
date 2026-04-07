#!/usr/bin/env bash
set -euo pipefail

echo "🚀 UAT DEPLOY START"

APP_DIR="/home/theone/src/OS"
cd "$APP_DIR"

ENV_FILE="${OS_DEPLOY_ENV_FILE:-.env.uat}"
COMPOSE_FILES=(
  -f infrastructure/docker/docker-compose.base.yml
  -f infrastructure/docker/docker-compose.auth.yml
  -f infrastructure/docker/docker-compose.tenant.yml
)
HEALTHCHECK_URL="${LOGIN_HEALTHCHECK_URL:-http://127.0.0.1:${LOGIN_BACKEND_PORT:-39999}/api/health}"

compose() {
  docker compose --env-file "$ENV_FILE" "${COMPOSE_FILES[@]}" "$@"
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
    echo "❌ Central SQL file not found: $sql_file"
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

run_tenant_sql_file() {
  local tenant_db_url="$1"
  local sql_file="$2"

  if [[ ! -f "$sql_file" ]]; then
    echo "❌ Tenant SQL file not found: $sql_file"
    exit 1
  fi

  TARGET_DATABASE_URL="$tenant_db_url" TENANT_SQL_FILE="$sql_file" APP_DIR="$APP_DIR" \
    pnpm --dir apps/login-service-backend exec node - <<'NODE'
const fs = require('fs');
const path = require('path');
const { Client } = require('pg');

(async () => {
  const connectionString = process.env.TARGET_DATABASE_URL;
  const rawSqlFile = process.env.TENANT_SQL_FILE;
  const appDir = process.env.APP_DIR;
  const sqlFile = rawSqlFile && path.isAbsolute(rawSqlFile)
    ? rawSqlFile
    : path.resolve(appDir || process.cwd(), rawSqlFile || '');

  if (!connectionString) {
    throw new Error('TARGET_DATABASE_URL is not set');
  }
  if (!sqlFile) {
    throw new Error('TENANT_SQL_FILE is not set');
  }

  const sql = fs.readFileSync(sqlFile, 'utf8');
  const client = new Client({ connectionString });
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

#######################################
# 1️⃣ Pull latest code
#######################################
git fetch origin

if git show-ref --verify --quiet refs/remotes/origin/uat; then
  git reset --hard origin/uat
else
  echo "❌ origin/uat not found"
  exit 1
fi

if [[ ! -f "$ENV_FILE" ]]; then
  echo "❌ Env file not found: $ENV_FILE"
  exit 1
fi

set -a
source "$ENV_FILE"
set +a

: "${CENTRAL_DATABASE_URL:?CENTRAL_DATABASE_URL must be set in $ENV_FILE}"

# UAT uses remote databases, so these are intentionally optional.
# Export empty defaults to avoid noisy compose interpolation warnings.
for optional_var in \
  CENTRAL_DB_NAME CENTRAL_DB_USER CENTRAL_DB_PASS \
  TENANT_00001_DB_NAME TENANT_00001_DB_USER TENANT_00001_DB_PASS \
  TENANT_00002_DB_NAME TENANT_00002_DB_USER TENANT_00002_DB_PASS \
  TENANT_00003_DB_NAME TENANT_00003_DB_USER TENANT_00003_DB_PASS
do
  export "${optional_var}=${!optional_var:-}"
done

HEALTHCHECK_URL="${LOGIN_HEALTHCHECK_URL:-http://127.0.0.1:${LOGIN_BACKEND_PORT:-39999}/api/health}"

#######################################
# 2️⃣ Install
#######################################
pnpm install

#######################################
# 3️⃣ Prisma generate
#######################################
pnpm prisma generate --schema=packages/prisma/central/schema.prisma
pnpm prisma generate --schema=packages/prisma/tenant/schema.prisma

#######################################
# 4️⃣ Central migration（只跑一次）
#######################################
echo "🔥 Running CENTRAL migration..."

CENTRAL_MIGRATION_MODE="$(detect_central_migration_mode)"

case "$CENTRAL_MIGRATION_MODE" in
  prisma|empty)
    pnpm --dir packages/prisma exec prisma migrate deploy \
      --config central/prisma.config.ts
    ;;
  legacy)
    echo "ℹ️ Central DB is legacy SQL-managed. Applying compatibility upgrade SQL instead of Prisma migrate deploy."
    if [[ "$(central_saga_tables_exist)" == "yes" ]]; then
      echo "ℹ️ Legacy central saga tables already exist. Skipping 092 compatibility SQL."
    else
      run_central_sql_file "infrastructure/docker/init/central/092_uggrade_saga.sql"
    fi
    ;;
  *)
    echo "❌ Unknown central migration mode: $CENTRAL_MIGRATION_MODE"
    exit 1
    ;;
esac

#######################################
# 5️⃣ Tenant schema sync（multi-tenant loop）
#######################################
echo "🔥 Running TENANT schema sync..."

ENDPOINTS="$(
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

function resolveDbPassword(row) {
  const credentialRef = String(row.credential_ref || '').trim();

  if (credentialRef.startsWith('env:')) {
    const envVarName = credentialRef.slice('env:'.length).trim();
    const envValue = process.env[envVarName];
    if (!envVarName || !envValue) {
      throw new Error(`credential_ref ${credentialRef} is not available for tenant ${row.tenant_id}`);
    }
    return envValue;
  }

  if (row.db_password == null) {
    throw new Error(`No usable DB credential for tenant ${row.tenant_id}. credential_ref=${credentialRef || '(empty)'}`);
  }

  return decryptTenantDbPassword(row.db_password);
}

function buildTenantUrl(row) {
  const url = new URL('postgres://localhost');
  url.username = row.db_user ?? '';
  url.password = resolveDbPassword(row);
  url.hostname = row.db_host;
  url.port = String(row.db_port ?? 5432);
  url.pathname = `/${row.db_name}`;
  url.searchParams.set('schema', 'public');
  url.searchParams.set('sslmode', String(row.ssl_mode ?? 'disable'));
  url.searchParams.set(
    'connect_timeout',
    String(Math.max(1, Math.ceil(Number(row.connect_timeout_ms ?? 3000) / 1000))),
  );
  url.searchParams.set('connection_limit', String(Math.max(1, Number(row.pool_max ?? 20))));
  return url.toString();
}

(async () => {
  const client = new Client({ connectionString: process.env.CENTRAL_DATABASE_URL });
  await client.connect();

  try {
    const { rows } = await client.query(`
      SELECT
        tde.tenant_id,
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
      JOIN tenant_registry tr
        ON tr.id = tde.tenant_id
      WHERE COALESCE(tde.is_deleted, false) = false
        AND tde.status = 'active'
        AND COALESCE(tr.is_deleted, false) = false
      ORDER BY tde.tenant_id ASC
    `);

    for (const row of rows) {
      if (!row.db_host || !row.db_name || !row.db_user) {
        continue;
      }

      console.log([row.tenant_id, row.db_name, buildTenantUrl(row)].join('\t'));
    }
  } finally {
    await client.end();
  }
})().catch((error) => {
  console.error(error instanceof Error ? error.stack ?? error.message : String(error));
  process.exit(1);
});
NODE
)"

if [[ -z "${ENDPOINTS//[$'\t\r\n ']}" ]]; then
  echo "ℹ️ No active tenant endpoints found. Skipping tenant schema sync."
else
  while IFS=$'\t' read -r TENANT_ID DB_NAME TENANT_DB_URL; do
    [[ -z "${TENANT_ID:-}" ]] && continue

    echo "➡️ Syncing ${TENANT_ID} (${DB_NAME})"

    TENANT_MIGRATION_MODE="$(detect_tenant_migration_mode "$TENANT_DB_URL")"

    case "$TENANT_MIGRATION_MODE" in
      prisma|empty)
        # Tenant schema is composed dynamically from Prisma modules, so use db push
        # rather than migrate deploy (there is no tenant migrations directory).
        TENANT_DATABASE_URL="$TENANT_DB_URL" \
          pnpm --dir packages/prisma exec prisma db push \
            --config tenant/prisma.config.ts
        ;;
      legacy)
        echo "ℹ️ ${TENANT_ID} is legacy SQL-managed. Skipping Prisma db push for this tenant."
        ;;
      *)
        echo "❌ Unknown tenant migration mode for ${TENANT_ID}: $TENANT_MIGRATION_MODE"
        exit 1
        ;;
    esac
  done <<< "$ENDPOINTS"
fi

#######################################
# 6️⃣ Build ALL services
#######################################
compose build

#######################################
# 7️⃣ Restart ALL services
#######################################
compose up -d

#######################################
# 8️⃣ Health check
#######################################
sleep 10

curl -f "$HEALTHCHECK_URL" || exit 1

echo "✅ UAT DEPLOY SUCCESS"
