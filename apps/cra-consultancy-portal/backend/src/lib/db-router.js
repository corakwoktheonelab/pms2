const { Pool } = require('pg');
const { decryptTenantDbPassword } = require('./tenant-db-password.crypto');

const centralPool = new Pool({
  connectionString: process.env.CENTRAL_DATABASE_URL,
  max: 5,
  idleTimeoutMillis: 30_000,
});

const tenantPools = new Map();
const schemaReady = new Set();

const fallbackTenantUrls = {
  ECTEST: process.env.TENANT_A_DATABASE_URL,
  TENANT_A: process.env.TENANT_A_DATABASE_URL,
  ONE: process.env.TENANT_B_DATABASE_URL,
  TENANT_B: process.env.TENANT_B_DATABASE_URL,
  TENANT_C: process.env.TENANT_C_DATABASE_URL,
  GDC: process.env.TENANT_C_DATABASE_URL,
};

function normalizeCompanyCode(code) {
  return String(code || '').trim().toUpperCase();
}

function buildConnectionStringFromRow(row) {
  const user = encodeURIComponent(String(row.db_user || '').trim());
  const password = encodeURIComponent(decryptTenantDbPassword(String(row.db_password || '').trim()));
  const host = String(row.db_host || '').trim();
  const port = Number(row.db_port || 5432);
  const dbName = String(row.db_name || '').trim();
  const sslMode = String(row.ssl_mode || 'disable').trim();

  if (!user || !host || !dbName) {
    return null;
  }

  return `postgresql://${user}:${password}@${host}:${port}/${dbName}?sslmode=${encodeURIComponent(sslMode)}`;
}

async function resolveTenantConnectionString(companyCode) {
  const normalized = normalizeCompanyCode(companyCode);

  if (!normalized) {
    throw new Error('companyCode is required');
  }

  try {
    const sql = `
      SELECT company_code, db_host, db_port, db_name, db_user, db_password, ssl_mode
      FROM tenant_db_connection
      WHERE UPPER(company_code) = $1
        AND COALESCE(is_active, true) = true
        AND COALESCE(is_deleted, false) = false
        AND deleted_at IS NULL
      ORDER BY updated_at DESC NULLS LAST
      LIMIT 1
    `;
    const result = await centralPool.query(sql, [normalized]);
    const row = result.rows[0];
    if (row) {
      const conn = buildConnectionStringFromRow(row);
      if (conn) return conn;
    }
  } catch (error) {
    // Fallback keeps dev/UAT resilient if central route table is not ready yet.
    console.warn('[consultancy-backend] tenant_db_connection lookup failed, fallback to env map:', error.message);
  }

  const fallback = fallbackTenantUrls[normalized];
  if (fallback) return fallback;

  throw new Error(`No tenant DB route found for companyCode=${normalized}`);
}

function getOrCreateTenantPool(cacheKey, connectionString) {
  if (tenantPools.has(cacheKey)) {
    return tenantPools.get(cacheKey);
  }

  let effectiveConnectionString = connectionString;
  let sslConfig;
  try {
    const parsed = new URL(connectionString);
    const sslMode = String(parsed.searchParams.get('sslmode') || 'disable').toLowerCase();
    if (sslMode !== 'disable') {
      const rejectUnauthorized = String(process.env.TENANT_DB_TLS_REJECT_UNAUTHORIZED || 'false').toLowerCase() === 'true';
      sslConfig = { rejectUnauthorized };
      // pg currently treats require/prefer/verify-ca as verify-full unless libpq compatibility is enabled.
      parsed.searchParams.set('uselibpqcompat', 'true');
      effectiveConnectionString = parsed.toString();
    }
  } catch (_) {
    // Keep default behavior if URL parsing fails.
  }

  const pool = new Pool({
    connectionString: effectiveConnectionString,
    ...(sslConfig ? { ssl: sslConfig } : {}),
    max: 8,
    idleTimeoutMillis: 60_000,
  });

  tenantPools.set(cacheKey, pool);
  return pool;
}

async function ensureTenantSchema(pool, cacheKey) {
  const enabled = String(process.env.AUTO_INIT_TENANT_SCHEMA || 'true').toLowerCase() === 'true';
  if (!enabled || schemaReady.has(cacheKey)) {
    return;
  }

  const sql = `
    CREATE TABLE IF NOT EXISTS cp_workspace (
      id text PRIMARY KEY,
      workspace_name text NOT NULL,
      status text NOT NULL DEFAULT 'active',
      created_by text,
      updated_by text,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    );

    CREATE TABLE IF NOT EXISTS cp_document (
      id text PRIMARY KEY,
      workspace_id text NOT NULL REFERENCES cp_workspace(id) ON DELETE CASCADE,
      doc_code text NOT NULL,
      doc_title text NOT NULL,
      current_version_no integer NOT NULL DEFAULT 0,
      published_version_no integer NOT NULL DEFAULT 0,
      is_archived boolean NOT NULL DEFAULT false,
      created_by text,
      updated_by text,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      UNIQUE (workspace_id, doc_code)
    );

    CREATE TABLE IF NOT EXISTS cp_document_version (
      id text PRIMARY KEY,
      document_id text NOT NULL REFERENCES cp_document(id) ON DELETE CASCADE,
      version_no integer NOT NULL,
      schema_version integer NOT NULL DEFAULT 1,
      payload jsonb NOT NULL DEFAULT '{}'::jsonb,
      checksum text,
      created_by text,
      created_at timestamptz NOT NULL DEFAULT now(),
      UNIQUE (document_id, version_no)
    );

    CREATE TABLE IF NOT EXISTS cp_audit_log (
      id text PRIMARY KEY,
      entity_type text NOT NULL,
      entity_id text NOT NULL,
      action text NOT NULL,
      before_data jsonb,
      after_data jsonb,
      actor text,
      created_at timestamptz NOT NULL DEFAULT now()
    );

    CREATE TABLE IF NOT EXISTS cp_project_profile (
      id text PRIMARY KEY,
      project_name text,
      project_start_date date,
      planned_end_date date,
      timezone text NOT NULL DEFAULT 'Asia/Hong_Kong',
      updated_by text,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    );

    CREATE TABLE IF NOT EXISTS cp_deliverable_plan (
      deliverable_code text PRIMARY KEY,
      planned_week text,
      planned_due_date date,
      owner_display text,
      notes text,
      updated_by text,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    );

    CREATE INDEX IF NOT EXISTS idx_cp_document_workspace ON cp_document(workspace_id);
    CREATE INDEX IF NOT EXISTS idx_cp_document_version_doc ON cp_document_version(document_id, version_no DESC);
    CREATE INDEX IF NOT EXISTS idx_cp_audit_log_entity ON cp_audit_log(entity_type, entity_id, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_cp_deliverable_plan_week ON cp_deliverable_plan(planned_week);
  `;

  await pool.query(sql);
  schemaReady.add(cacheKey);
}

async function resolveTenantPool(companyCode) {
  const normalized = normalizeCompanyCode(companyCode);
  const connectionString = await resolveTenantConnectionString(normalized);
  const cacheKey = `${normalized}:${connectionString}`;
  const pool = getOrCreateTenantPool(cacheKey, connectionString);
  await ensureTenantSchema(pool, cacheKey);
  return pool;
}

module.exports = {
  resolveTenantPool,
  normalizeCompanyCode,
};
