#!/usr/bin/env bash
###############################################################################
# deploy-uat-v2.sh — Release-based UAT deployment with rollback support
#
# Features:
#   - Releases stored under releases/<image_tag>
#   - current / previous symlinks for instant rollback
#   - Per-VM compose overlay (docker-compose.vm{1,2,3}.yml)
#   - Tenant migration fan-out via tenant_db_endpoint
#   - Health check: plain 200 or JSON mode
###############################################################################
set -euo pipefail

# ── defaults ────────────────────────────────────────────────────────────────
APP_DIR="${OS_DEPLOY_APP_DIR:-/home/theone/src/OS}"
ENV_FILE="${OS_DEPLOY_ENV_FILE:-.env.uat}"
ROLE="${OS_DEPLOY_ROLE:-all}"
IMAGE_TAG="${OS_DEPLOY_IMAGE_TAG:-$(date +%Y%m%d-%H%M%S)}"
ACTION="${OS_DEPLOY_ACTION:-deploy}"          # deploy | rollback
HEALTH_MODE="${OS_DEPLOY_HEALTH_MODE:-plain}" # plain | json
RELEASES_DIR=""                                # computed after APP_DIR is set

# ── arg parse ───────────────────────────────────────────────────────────────
while [[ $# -gt 0 ]]; do
  case "$1" in
    --app-dir)       APP_DIR="$2";       shift 2 ;;
    --env-file)      ENV_FILE="$2";      shift 2 ;;
    --role)          ROLE="$2";          shift 2 ;;
    --image-tag)     IMAGE_TAG="$2";     shift 2 ;;
    --action)        ACTION="$2";        shift 2 ;;
    --health-mode)   HEALTH_MODE="$2";   shift 2 ;;
    --help|-h)
      cat <<'USAGE'
Usage: deploy-uat-v2.sh [options]

Options:
  --app-dir <path>       Repo path on target host  (default: /home/theone/src/OS)
  --env-file <path>      Env file                  (default: .env.uat)
  --role <name>          all | vm1_frontend | vm2_service | vm3_core | manifest-tenant-db-hosts
  --image-tag <tag>      Release tag               (default: YYYYMMDD-HHMMSS)
  --action <action>      deploy | rollback         (default: deploy)
  --health-mode <mode>   plain | json              (default: plain)
USAGE
      exit 0
      ;;
    *)
      echo "ERROR: Unknown argument: $1"
      exit 1
      ;;
  esac
done

RELEASES_DIR="$APP_DIR/releases"

# ── resolve env file ────────────────────────────────────────────────────────
cd "$APP_DIR"

if [[ ! -f "$ENV_FILE" ]]; then
  ENV_FILE="$APP_DIR/$ENV_FILE"
fi

if [[ ! -f "$ENV_FILE" ]]; then
  echo "ERROR: Env file not found: $ENV_FILE"
  exit 1
fi

echo "=== UAT v2 $ACTION (role=$ROLE, tag=$IMAGE_TAG, health=$HEALTH_MODE) ==="

# ── health check URLs ──────────────────────────────────────────────────────
LOGIN_HEALTHCHECK_URL_PRIMARY="${LOGIN_HEALTHCHECK_URL:-http://127.0.0.1:${LOGIN_BACKEND_PORT:-39999}/health}"
LOGIN_HEALTHCHECK_URL_FALLBACK="http://127.0.0.1:${LOGIN_BACKEND_PORT:-39999}/api/health}"
TENANT_HEALTHCHECK_URL="${TENANT_HEALTHCHECK_URL:-http://127.0.0.1:${TENANT_MGMT_BACKEND_PORT:-31001}/health}"
MONITOR_HEALTHCHECK_URL="${MONITOR_HEALTHCHECK_URL:-http://127.0.0.1:${SYSTEM_MONITOR_BACKEND_PORT:-31003}/health}"
LOGIN_FE_HEALTHCHECK_URL="${LOGIN_FE_HEALTHCHECK_URL:-http://127.0.0.1:${LOGIN_FRONTEND_PORT:-49999}}"
OS_FE_HEALTHCHECK_URL="${OS_FE_HEALTHCHECK_URL:-http://127.0.0.1:${OS_FRONTEND_PORT:-40000}}"

# ── compose helpers ────────────────────────────────────────────────────────
compose_vm() {
  local vm_file="$1"
  shift
  docker compose --env-file "$ENV_FILE" -f "infrastructure/docker/$vm_file" "$@"
}

compose_all() {
  docker compose --env-file "$ENV_FILE" \
    -f infrastructure/docker/docker-compose.base.yml \
    -f infrastructure/docker/docker-compose.auth.yml \
    -f infrastructure/docker/docker-compose.tenant.yml \
    -f infrastructure/docker/docker-compose.monitor.yml \
    "$@"
}

# ── probe helpers ───────────────────────────────────────────────────────────
probe_url() {
  local url="$1"

  if [[ "$HEALTH_MODE" == "json" ]]; then
    local body
    body="$(curl -fsS --max-time 8 "$url" 2>/dev/null || true)"
    if [[ -z "$body" ]]; then
      return 1
    fi
    echo "$body" | grep -qiE '"status"\s*:\s*"(ok|healthy|up)"'
  else
    curl -fsS --max-time 8 "$url" >/dev/null
  fi
}

probe_login_health() {
  if probe_url "$LOGIN_HEALTHCHECK_URL_PRIMARY"; then
    return 0
  fi

  probe_url "$LOGIN_HEALTHCHECK_URL_FALLBACK"
}

wait_for_probe() {
  local label="$1"
  local fn_name="$2"
  local retries="${3:-20}"
  local interval="${4:-3}"

  for ((i=1; i<=retries; i++)); do
    if "$fn_name"; then
      echo "✅ $label ready"
      return 0
    fi
    echo "⏳ waiting $label... ($i/$retries)"
    sleep "$interval"
  done

  echo "❌ $label failed to become ready after $retries attempt(s)"
  return 1
}

probe_tenant_health() {
  probe_url "$TENANT_HEALTHCHECK_URL"
}

probe_monitor_health() {
  probe_url "$MONITOR_HEALTHCHECK_URL"
}

probe_login_fe_health() {
  probe_url "$LOGIN_FE_HEALTHCHECK_URL"
}

probe_os_fe_health() {
  probe_url "$OS_FE_HEALTHCHECK_URL"
}

# ── release / symlink management ────────────────────────────────────────────
create_release() {
  local release_dir="$RELEASES_DIR/$IMAGE_TAG"

  if [[ -d "$release_dir" ]]; then
    echo "WARN: Release $IMAGE_TAG already exists, overwriting"
    rm -rf "$release_dir"
  fi
  mkdir -p "$release_dir"

  rsync -a \
    --exclude='releases' \
    --exclude='node_modules' \
    --exclude='**/node_modules' \
    --exclude='**/.next' \
    --exclude='**/dist' \
    --exclude='**/.cache' \
    --exclude='tmp' \
    --exclude='.git' \
    "$APP_DIR/" "$release_dir/"

  echo "INFO: Created release $release_dir"
}

switch_symlinks() {
  local target_tag="$1"
  local target_dir="$RELEASES_DIR/$target_tag"

  if [[ ! -d "$target_dir" ]]; then
    echo "ERROR: Release dir not found: $target_dir"
    exit 1
  fi

  local current_link="$RELEASES_DIR/current"
  local previous_link="$RELEASES_DIR/previous"

  if [[ -L "$current_link" ]]; then
    local current_target
    current_target="$(readlink -f "$current_link")"
    rm -f "$previous_link"
    ln -sfn "$current_target" "$previous_link"
    echo "INFO: previous -> $(basename "$current_target")"
  fi

  rm -f "$current_link"
  ln -sfn "$target_dir" "$current_link"
  echo "INFO: current -> $target_tag"
}

get_previous_tag() {
  local previous_link="$RELEASES_DIR/previous"
  if [[ -L "$previous_link" ]]; then
    basename "$(readlink -f "$previous_link")"
  else
    echo ""
  fi
}

# ── env & install ───────────────────────────────────────────────────────────
prepare_env() {
  set -a
  # shellcheck disable=SC1090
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

# ── migration detection ─────────────────────────────────────────────────────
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
          WHERE table_schema='public'
            AND table_name='_prisma_migrations'
        ) AS has_prisma_migrations,
        COUNT(*)::int AS user_table_count
      FROM information_schema.tables
      WHERE table_schema NOT IN ('pg_catalog','information_schema')
        AND table_type='BASE TABLE'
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
})().catch((e) => {
  console.error(e.stack ?? e.message ?? String(e));
  process.exit(1);
});
NODE
}

detect_tenant_migration_mode() {
  TARGET_DATABASE_URL="$1" \
  pnpm --dir apps/login-service-backend exec node - <<'NODE'
const { Client } = require('pg');

(async () => {
  const cs = process.env.TARGET_DATABASE_URL;
  if (!cs) throw new Error('TARGET_DATABASE_URL is not set');

  const client = new Client({ connectionString: cs });
  await client.connect();

  try {
    const { rows } = await client.query(`
      SELECT
        EXISTS (
          SELECT 1
          FROM information_schema.tables
          WHERE table_schema='public'
            AND table_name='_prisma_migrations'
        ) AS has_prisma_migrations,
        COUNT(*)::int AS user_table_count
      FROM information_schema.tables
      WHERE table_schema NOT IN ('pg_catalog','information_schema')
        AND table_type='BASE TABLE'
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
})().catch((e) => {
  console.error(e.stack ?? e.message ?? String(e));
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
          WHERE table_schema='public'
            AND table_name='tenant_provision_saga'
        ) AS has_saga,
        EXISTS (
          SELECT 1
          FROM information_schema.tables
          WHERE table_schema='public'
            AND table_name='tenant_provision_saga_step'
        ) AS has_saga_step
    `);

    const row = rows[0] ?? { has_saga: false, has_saga_step: false };
    console.log(row.has_saga && row.has_saga_step ? 'yes' : 'no');
  } finally {
    await client.end();
  }
})().catch((e) => {
  console.error(e.stack ?? e.message ?? String(e));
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

  if (!sqlFile) throw new Error('CENTRAL_SQL_FILE is not set');

  const sql = fs.readFileSync(sqlFile, 'utf8');
  const client = new Client({ connectionString: process.env.CENTRAL_DATABASE_URL });
  await client.connect();

  try {
    await client.query(sql);
  } finally {
    await client.end();
  }
})().catch((e) => {
  console.error(e.stack ?? e.message ?? String(e));
  process.exit(1);
});
NODE
}

# ── migrations ──────────────────────────────────────────────────────────────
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

# ── tenant DB host manifest ─────────────────────────────────────────────────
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
      WHERE table_schema='public'
        AND table_name='tenant_db_endpoint'
    `);
    const cols = new Set((colRows.rows || []).map(r => String(r.column_name || '').trim()));

    let query = null;

    if (cols.has('tenant_id')) {
      query = `
        SELECT DISTINCT NULLIF(BTRIM(tde.db_host),'') AS db_host
        FROM tenant_db_endpoint tde
        JOIN tenant_registry tr ON tr.id=tde.tenant_id
        WHERE tde.status='active'
          AND COALESCE(tde.is_deleted,false)=false
          AND COALESCE(tr.is_deleted,false)=false
          AND NULLIF(BTRIM(tde.db_host),'') IS NOT NULL
        ORDER BY 1
      `;
    } else if (cols.has('tenant_code')) {
      query = `
        SELECT DISTINCT NULLIF(BTRIM(tde.db_host),'') AS db_host
        FROM tenant_db_endpoint tde
        LEFT JOIN tenant_registry tr ON tr.company_code=tde.tenant_code
        WHERE tde.status='active'
          AND COALESCE(tde.is_deleted,false)=false
          AND (tr.id IS NULL OR COALESCE(tr.is_deleted,false)=false)
          AND NULLIF(BTRIM(tde.db_host),'') IS NOT NULL
        ORDER BY 1
      `;
    }

    if (!query) return;

    const rows = await client.query(query);
    for (const row of rows.rows || []) {
      if (row.db_host) console.log(String(row.db_host).trim());
    }
  } finally {
    await client.end();
  }
})().catch((e) => {
  console.error(e.stack ?? e.message ?? String(e));
  process.exit(1);
});
NODE
  } || true)"

  printf '%s\n' "$hosts" | sed '/^\s*$/d' | sort -u > tmp/tenant-db-hosts.txt
  echo "INFO: wrote tmp/tenant-db-hosts.txt"
}

# ── tenant schema sync ──────────────────────────────────────────────────────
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
  if (!value.startsWith(ENCRYPTED_PREFIX)) return value;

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
  const credRef = String(row.credential_ref || '').trim();

  if (credRef.startsWith('env:')) {
    const envName = credRef.slice('env:'.length).trim();
    const envValue = process.env[envName];
    if (!envName || !envValue) {
      throw new Error(`credential_ref ${credRef} not available for tenant ${tenantKey}`);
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
      WHERE table_schema='public'
        AND table_name='tenant_db_endpoint'
    `);
    const cols = new Set((colRows.rows || []).map(r => String(r.column_name || '').trim()));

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
        JOIN tenant_registry tr ON tr.id=tde.tenant_id
        WHERE COALESCE(tde.is_deleted,false)=false
          AND tde.status='active'
          AND COALESCE(tr.is_deleted,false)=false
        ORDER BY tde.tenant_id ASC
      `);
      rows = res.rows || [];
    } else if (cols.has('tenant_code')) {
      const res = await client.query(`
        SELECT
          COALESCE(tr.id,tde.tenant_code) AS tenant_key,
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
        LEFT JOIN tenant_registry tr ON tr.company_code=tde.tenant_code
        WHERE COALESCE(tde.is_deleted,false)=false
          AND tde.status='active'
          AND (tr.id IS NULL OR COALESCE(tr.is_deleted,false)=false)
        ORDER BY COALESCE(tr.id,tde.tenant_code) ASC
      `);
      rows = res.rows || [];
    }

    for (const row of rows) {
      const tk = String(row.tenant_key || '').trim();
      if (!tk || !row.db_host || !row.db_name || !row.db_user) continue;
      console.log([tk, row.db_name, buildTenantUrl(row, tk)].join('\t'));
    }
  } finally {
    await client.end();
  }
})().catch((e) => {
  console.error(e.stack ?? e.message ?? String(e));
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

    local mode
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

# ── per-role deploy functions ───────────────────────────────────────────────
deploy_vm1_frontend() {
  compose_vm docker-compose.vm1.yml up -d --build \
    login-service-frontend \
    os-frontend-app \
    tenant-management-frontend \
    system-monitor-frontend \
    cra-reporting-frontend

  echo "INFO: waiting for frontend services..."
  wait_for_probe "login frontend" probe_login_fe_health 20 2
  wait_for_probe "OS frontend" probe_os_fe_health 20 2
  echo "INFO: VM1 frontend health OK"
}

deploy_vm2_service() {
  compose_vm docker-compose.vm2.yml up -d --build \
    tenant-management-backend \
    system-monitor-backend \
    cra-reporting-backend

  echo "INFO: waiting for service backends..."
  wait_for_probe "tenant backend" probe_tenant_health 20 3
  wait_for_probe "monitor backend" probe_monitor_health 20 3
  echo "INFO: VM2 service health OK"
}

deploy_vm3_core() {
  run_install_and_generate
  run_central_migration
  run_tenant_schema_sync

  compose_vm docker-compose.vm3.yml up -d --build redis rabbitmq login-service-backend

  echo "INFO: waiting for core services..."
  wait_for_probe "login backend" probe_login_health 30 3
  echo "INFO: VM3 core health OK"
}

deploy_all() {
  run_install_and_generate
  run_central_migration
  run_tenant_schema_sync

  compose_all build
  compose_all up -d

  echo "INFO: waiting for all services..."
  wait_for_probe "login backend" probe_login_health 30 3
  echo "INFO: all services health OK"
}

# ── rollback ────────────────────────────────────────────────────────────────
do_rollback() {
  local prev_tag
  prev_tag="$(get_previous_tag)"

  if [[ -z "$prev_tag" ]]; then
    echo "ERROR: No previous release found, cannot rollback"
    exit 1
  fi

  echo "=== Rolling back to release: $prev_tag ==="
  switch_symlinks "$prev_tag"

  cd "$RELEASES_DIR/$prev_tag"

  case "$ROLE" in
    vm1_frontend) deploy_vm1_frontend ;;
    vm2_service)  deploy_vm2_service ;;
    vm3_core)     deploy_vm3_core ;;
    all)          deploy_all ;;
    *)
      echo "ERROR: Cannot rollback role: $ROLE"
      exit 1
      ;;
  esac

  echo "=== Rollback to $prev_tag complete ==="
}

# ── main ────────────────────────────────────────────────────────────────────
prepare_env

if [[ "$ACTION" == "rollback" ]]; then
  do_rollback
  exit 0
fi

create_release
switch_symlinks "$IMAGE_TAG"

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

echo "=== UAT v2 deploy success (role=$ROLE, tag=$IMAGE_TAG) ==="