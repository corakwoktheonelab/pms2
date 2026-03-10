-- =============================================================
-- Incremental schema: versioned tenant DB endpoint control plane
-- - Adds tenant_db_endpoint (routing source of truth)
-- - Adds tenant_db_change_log (immutable audit trail)
-- - Backfills from tenant_db_connection / tenant_registry
-- =============================================================

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_type
    WHERE typname = 'tenant_db_endpoint_status_enum'
  ) THEN
    CREATE TYPE tenant_db_endpoint_status_enum AS ENUM (
      'active',
      'draining',
      'disabled'
    );
  END IF;
END
$$;

CREATE TABLE IF NOT EXISTS tenant_db_endpoints (
  tenant_code VARCHAR(32) PRIMARY KEY
    REFERENCES tenant_registries(company_code) ON DELETE CASCADE,

  db_host TEXT NOT NULL,
  db_port INTEGER NOT NULL DEFAULT 5432,
  db_name TEXT NOT NULL,
  db_user TEXT NOT NULL,
  db_password TEXT,
  credential_ref TEXT NOT NULL DEFAULT 'inline_encrypted',

  ssl_mode db_ssl_mode_enum NOT NULL DEFAULT 'require',
  tls_min_version tls_min_version_enum NOT NULL DEFAULT 'tlsv1_3',
  tls_verify_server_cert BOOLEAN NOT NULL DEFAULT TRUE,
  tls_server_name TEXT,
  ca_cert_ref TEXT,
  tls_ca_cert_pem TEXT,

  connect_timeout_ms INTEGER NOT NULL DEFAULT 3000,
  pool_min INTEGER NOT NULL DEFAULT 1,
  pool_max INTEGER NOT NULL DEFAULT 20,

  status tenant_db_endpoint_status_enum NOT NULL DEFAULT 'active',
  version BIGINT NOT NULL DEFAULT 1,

  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by TEXT NOT NULL DEFAULT 'system',
  deleted_at TIMESTAMPTZ,
  is_deleted BOOLEAN NOT NULL DEFAULT FALSE,

  CONSTRAINT ck_tenant_db_endpoint_credential_ref_nonempty
    CHECK (length(trim(credential_ref)) > 0),
  CONSTRAINT ck_tenant_db_endpoint_timeout_positive
    CHECK (connect_timeout_ms > 0),
  CONSTRAINT ck_tenant_db_endpoint_pool_bounds
    CHECK (pool_min >= 0 AND pool_max >= 1 AND pool_max >= pool_min),
  CONSTRAINT ck_tenant_db_endpoint_version_positive
    CHECK (version >= 1)
);

CREATE INDEX IF NOT EXISTS idx_tenant_db_endpoint_status
  ON tenant_db_endpoints (status, is_deleted);

CREATE INDEX IF NOT EXISTS idx_tenant_db_endpoint_updated_at
  ON tenant_db_endpoints (updated_at DESC);

CREATE TABLE IF NOT EXISTS tenant_db_change_logs (
  id VARCHAR(100) PRIMARY KEY
    DEFAULT gen_nano_id('tenant_db_change_logs'),
  tenant_code VARCHAR(32) NOT NULL,
  version BIGINT NOT NULL,
  action TEXT NOT NULL,
  changed_by TEXT,
  changed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  before_data JSONB,
  after_data JSONB
);

CREATE INDEX IF NOT EXISTS idx_tenant_db_change_log_tenant_changed_at
  ON tenant_db_change_logs (tenant_code, changed_at DESC);

CREATE OR REPLACE FUNCTION fn_tenant_db_endpoint_touch()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at := now();

  IF TG_OP = 'INSERT' THEN
    IF NEW.version IS NULL OR NEW.version < 1 THEN
      NEW.version := 1;
    END IF;
  ELSIF TG_OP = 'UPDATE' THEN
    IF NEW.version IS NULL OR NEW.version <= OLD.version THEN
      NEW.version := OLD.version + 1;
    END IF;
  END IF;

  IF NEW.updated_by IS NULL OR btrim(NEW.updated_by) = '' THEN
    NEW.updated_by := COALESCE(current_setting('app.user_id', true), NEW.created_by, 'system');
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION fn_tenant_db_endpoint_write_change_log()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO tenant_db_change_logs (
      tenant_code,
      version,
      action,
      changed_by,
      before_data,
      after_data
    ) VALUES (
      NEW.tenant_code,
      NEW.version,
      'insert',
      COALESCE(NEW.updated_by, NEW.created_by, 'system'),
      NULL,
      to_jsonb(NEW)
    );

    RETURN NEW;
  ELSIF TG_OP = 'UPDATE' THEN
    INSERT INTO tenant_db_change_logs (
      tenant_code,
      version,
      action,
      changed_by,
      before_data,
      after_data
    ) VALUES (
      NEW.tenant_code,
      NEW.version,
      'update',
      COALESCE(NEW.updated_by, OLD.updated_by, 'system'),
      to_jsonb(OLD),
      to_jsonb(NEW)
    );

    RETURN NEW;
  ELSE
    INSERT INTO tenant_db_change_logs (
      tenant_code,
      version,
      action,
      changed_by,
      before_data,
      after_data
    ) VALUES (
      OLD.tenant_code,
      OLD.version,
      'delete',
      COALESCE(OLD.updated_by, OLD.created_by, 'system'),
      to_jsonb(OLD),
      NULL
    );

    RETURN OLD;
  END IF;
END;
$$ LANGUAGE plpgsql;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_trigger
    WHERE tgname = 'trg_tenant_db_endpoint_touch'
  ) THEN
    CREATE TRIGGER trg_tenant_db_endpoint_touch
      BEFORE INSERT OR UPDATE ON tenant_db_endpoints
      FOR EACH ROW
      EXECUTE FUNCTION fn_tenant_db_endpoint_touch();
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_trigger
    WHERE tgname = 'trg_tenant_db_endpoint_audit'
  ) THEN
    CREATE TRIGGER trg_tenant_db_endpoint_audit
      AFTER INSERT OR UPDATE OR DELETE ON tenant_db_endpoints
      FOR EACH ROW
      EXECUTE FUNCTION fn_tenant_db_endpoint_write_change_log();
  END IF;
END
$$;

INSERT INTO tenant_db_endpoints (
  tenant_code,
  db_host,
  db_port,
  db_name,
  db_user,
  db_password,
  credential_ref,
  ssl_mode,
  tls_min_version,
  tls_verify_server_cert,
  tls_server_name,
  tls_ca_cert_pem,
  connect_timeout_ms,
  pool_min,
  pool_max,
  status,
  version,
  created_at,
  created_by,
  updated_at,
  updated_by,
  deleted_at,
  is_deleted
)
SELECT
  tdc.company_code,
  tdc.db_host,
  tdc.db_port,
  tdc.db_name,
  tdc.db_user,
  tdc.db_password,
  'inline_encrypted',
  tdc.ssl_mode,
  tdc.tls_min_version,
  tdc.tls_verify_server_cert,
  tdc.tls_server_name,
  tdc.tls_ca_cert_pem,
  3000,
  1,
  20,
  CASE
    WHEN tdc.is_active THEN 'active'::tenant_db_endpoint_status_enum
    ELSE 'disabled'::tenant_db_endpoint_status_enum
  END,
  1,
  COALESCE(tdc.created_at, now()),
  tdc.created_by,
  COALESCE(tdc.updated_at, now()),
  COALESCE(tdc.updated_by, 'system'),
  tdc.deleted_at,
  tdc.is_deleted
FROM tenant_db_connections tdc
WHERE tdc.connection_name = 'primary'
  AND tdc.is_deleted = FALSE
  AND NOT EXISTS (
    SELECT 1
    FROM tenant_db_endpoints tde
    WHERE tde.tenant_code = tdc.company_code
  );

INSERT INTO tenant_db_endpoints (
  tenant_code,
  db_host,
  db_port,
  db_name,
  db_user,
  db_password,
  credential_ref,
  ssl_mode,
  tls_min_version,
  tls_verify_server_cert,
  connect_timeout_ms,
  pool_min,
  pool_max,
  status,
  version,
  created_at,
  created_by,
  updated_at,
  updated_by,
  is_deleted
)
SELECT
  tr.company_code,
  tr.db_host,
  5432,
  tr.db_name,
  tr.db_user,
  tr.db_password,
  'inline_encrypted',
  CASE
    WHEN tr.db_architecture = 'external' THEN 'require'::db_ssl_mode_enum
    ELSE 'disable'::db_ssl_mode_enum
  END,
  'tlsv1_3'::tls_min_version_enum,
  CASE
    WHEN tr.db_architecture = 'external' THEN TRUE
    ELSE FALSE
  END,
  3000,
  1,
  20,
  CASE
    WHEN tr.status = 'active' THEN 'active'::tenant_db_endpoint_status_enum
    ELSE 'disabled'::tenant_db_endpoint_status_enum
  END,
  1,
  COALESCE(tr.created_at, now()),
  tr.created_by,
  COALESCE(tr.updated_at, now()),
  COALESCE(tr.updated_by, 'system'),
  tr.is_deleted
FROM tenant_registries tr
WHERE tr.db_host IS NOT NULL
  AND tr.db_user IS NOT NULL
  AND tr.db_password IS NOT NULL
  AND tr.is_deleted = FALSE
  AND NOT EXISTS (
    SELECT 1
    FROM tenant_db_endpoints tde
    WHERE tde.tenant_code = tr.company_code
  );
