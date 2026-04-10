-- =============================================================
-- Incremental schema: central tenant DB connection control table
-- - Stores routable tenant DB endpoints
-- - Stores TLS policy (target TLS v1.3)
-- - Backfills from tenant_registry legacy db_* columns
-- -- LEGACY - DO NOT USE
-- replaced by tenant_db_endpoint (082)
-- =============================================================

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'db_ssl_mode_enum') THEN
    CREATE TYPE db_ssl_mode_enum AS ENUM (
      'disable',
      'require',
      'verify_ca',
      'verify_full'
    );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'tls_min_version_enum') THEN
    CREATE TYPE tls_min_version_enum AS ENUM (
      'tlsv1_2',
      'tlsv1_3'
    );
  END IF;
END
$$;

CREATE TABLE IF NOT EXISTS tenant_db_connection (
  id VARCHAR(100) PRIMARY KEY
    DEFAULT gen_nano_id('tenant_db_connection'),

  tenant_id VARCHAR(100) NOT NULL
    REFERENCES tenant_registry(id) ON DELETE CASCADE,
  company_code TEXT NOT NULL,

  connection_name TEXT NOT NULL DEFAULT 'primary',

  db_host TEXT NOT NULL,
  db_port INTEGER NOT NULL DEFAULT 5432,
  db_name TEXT NOT NULL,
  db_user TEXT NOT NULL,
  db_password TEXT NOT NULL,
  db_schema TEXT NOT NULL DEFAULT 'public',

  ssl_mode db_ssl_mode_enum NOT NULL DEFAULT 'require',
  tls_min_version tls_min_version_enum NOT NULL DEFAULT 'tlsv1_3',
  tls_verify_server_cert BOOLEAN NOT NULL DEFAULT TRUE,
  tls_server_name TEXT,
  tls_ca_cert_pem TEXT,
  version BIGINT NOT NULL DEFAULT 1,

  connection_verified_at TIMESTAMPTZ,

  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  is_deleted BOOLEAN NOT NULL DEFAULT FALSE,

  created_by VARCHAR(100),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by VARCHAR(100),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_by VARCHAR(100),
  deleted_at TIMESTAMPTZ
);

ALTER TABLE tenant_db_connection
  ADD COLUMN IF NOT EXISTS version BIGINT NOT NULL DEFAULT 1;

CREATE UNIQUE INDEX IF NOT EXISTS uq_tenant_db_connection_company_conn_deleted
  ON tenant_db_connection (company_code, connection_name, is_deleted);

CREATE INDEX IF NOT EXISTS idx_tenant_db_connection_tenant_id
  ON tenant_db_connection (tenant_id);

CREATE INDEX IF NOT EXISTS idx_tenant_db_connection_company_active
  ON tenant_db_connection (company_code, is_active, is_deleted);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_trigger
    WHERE tgname = 'trg_tenant_db_connection_audit'
  ) THEN
    CREATE TRIGGER trg_tenant_db_connection_audit
      BEFORE INSERT OR UPDATE ON tenant_db_connection
      FOR EACH ROW
      EXECUTE FUNCTION trg_set_audit_user();
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_trigger
    WHERE tgname = 'trg_tenant_db_connection_deleted'
  ) THEN
    CREATE TRIGGER trg_tenant_db_connection_deleted
      BEFORE UPDATE ON tenant_db_connection
      FOR EACH ROW
      WHEN (OLD.deleted_at IS NULL AND NEW.deleted_at IS NOT NULL)
      EXECUTE FUNCTION trg_set_deleted_flags();
  END IF;
END
$$;

INSERT INTO tenant_db_connection (
  id,
  tenant_id,
  company_code,
  connection_name,
  db_host,
  db_port,
  db_name,
  db_user,
  db_password,
  db_schema,
  ssl_mode,
  tls_min_version,
  tls_verify_server_cert,
  version,
  connection_verified_at,
  is_active,
  is_deleted,
  created_by,
  created_at,
  updated_by,
  updated_at
)
SELECT
  gen_nano_id('tenant_db_connection'),
  tr.id,
  tr.company_code,
  'primary',
  tr.db_host,
  5432,
  tr.db_name,
  tr.db_user,
  tr.db_password,
  'public',
  CASE
    WHEN tr.db_architecture = 'external' THEN 'require'::db_ssl_mode_enum
    ELSE 'disable'::db_ssl_mode_enum
  END,
  'tlsv1_3'::tls_min_version_enum,
  CASE
    WHEN tr.db_architecture = 'external' THEN TRUE
    ELSE FALSE
  END,
  1,
  tr.connection_verified_at,
  TRUE,
  FALSE,
  tr.created_by,
  COALESCE(tr.created_at, now()),
  tr.updated_by,
  COALESCE(tr.updated_at, now())
FROM tenant_registry tr
WHERE tr.db_host IS NOT NULL
  AND tr.db_user IS NOT NULL
  AND tr.db_password IS NOT NULL
  AND tr.is_deleted = FALSE
  AND NOT EXISTS (
    SELECT 1
    FROM tenant_db_connection tdc
    WHERE tdc.company_code = tr.company_code
      AND tdc.connection_name = 'primary'
      AND tdc.is_deleted = FALSE
  );
