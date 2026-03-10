-- =======================================================



-- Tenant registry
CREATE TABLE IF NOT EXISTS tenant_registries (
  id VARCHAR(100) PRIMARY KEY
    DEFAULT gen_nano_id('tenant_registries'),

  company_code TEXT NOT NULL UNIQUE,

  company_legal_name TEXT NOT NULL,
  company_local_name TEXT,

  primary_domain TEXT,
  country_region TEXT,
  business_account_number TEXT,

  registered_address TEXT,

  contact_person_name TEXT,
  contact_position TEXT,
  contact_phone_number TEXT,
  contact_email TEXT,
  company_website TEXT,

  plan tenant_plan_enum NOT NULL,
  max_accounts INTEGER NOT NULL DEFAULT 10,
  subscription_years INTEGER NOT NULL,
  storage_quota_gb INTEGER NOT NULL,

  enabled_modules JSONB NOT NULL DEFAULT '{}'::jsonb,

  db_architecture db_architecture_enum NOT NULL DEFAULT 'standards',
  db_ownership    db_ownership_enum    NOT NULL DEFAULT 'provider',
  pg_version TEXT,

  tenant_seq BIGINT UNIQUE,
  db_name TEXT NOT NULL UNIQUE,
  db_host TEXT,
  db_user TEXT,
  db_password TEXT,

  connection_verified_at TIMESTAMPTZ,

  status tenant_status_enum NOT NULL DEFAULT 'active',

  provisioned_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_health_check TIMESTAMPTZ,
  last_notified_at TIMESTAMPTZ,

  -- ============================
  -- Standard audit fields
  -- ============================
  created_by VARCHAR(100),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by VARCHAR(100),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_by VARCHAR(100),
  deleted_at TIMESTAMPTZ,
  is_deleted BOOLEAN NOT NULL DEFAULT FALSE

);




CREATE TABLE tenant_user_approval_requests (
  id VARCHAR(100) PRIMARY KEY
    DEFAULT gen_nano_id('tenant_user_approval_requests'),

  tenant_id     VARCHAR(100) NOT NULL,
  company_code   TEXT NOT NULL,

  tenant_user_id TEXT NOT NULL,

  requested_by VARCHAR(100) NOT NULL,
  reviewed_by  VARCHAR(100),

  payload JSONB NOT NULL,

  status tenant_user_approval_status_enum
    NOT NULL DEFAULT 'pending',

  reviewed_at TIMESTAMPTZ,
  review_comment TEXT,

  -- ============================
  -- Standard audit fields
  -- ============================
  created_by VARCHAR(100),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by VARCHAR(100),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_by VARCHAR(100),
  deleted_at TIMESTAMPTZ,
  is_deleted BOOLEAN NOT NULL DEFAULT FALSE

 
);

CREATE INDEX idx_approval_status
  ON tenant_user_approval_requests(status);

CREATE INDEX idx_approval_tenant
  ON tenant_user_approval_requests(tenant_id);
-- =======================================================

-- License table
CREATE TABLE IF NOT EXISTS tenant_licenses (
  id VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('tenant_licenses'),
  tenant_id VARCHAR(100) REFERENCES tenant_registries(id) ON DELETE CASCADE,
  max_users INTEGER DEFAULT 100,
  modules JSONB DEFAULT '[]'::jsonb,
  expires_at TIMESTAMPTZ,
  issued_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  status tenant_license_status_enum NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ,
  created_by VARCHAR(100),
  updated_by VARCHAR(100),
  deleted_by VARCHAR(100),
  is_deleted BOOLEAN NOT NULL DEFAULT FALSE
);

-- =======================================================
-- Tenant Schema Migration Tracking
-- =======================================================
DROP TABLE IF EXISTS tenant_schema_migrations CASCADE;

-- Schema migration table
CREATE TABLE IF NOT EXISTS tenant_schema_migrations (
  id VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('tenant_schema_migrations'),
  tenant_id VARCHAR(100) NOT NULL,
  company_code TEXT NOT NULL,
  migration_name   TEXT NOT NULL,
  migration_file   TEXT,
  status tenant_schema_migration_status_enum NOT NULL DEFAULT 'applied',
  applied_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  notes TEXT,
  applied_by VARCHAR(100),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ,
  created_by VARCHAR(100),
  updated_by VARCHAR(100),
  deleted_by VARCHAR(100),
  is_deleted BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE UNIQUE INDEX idx_tenant_migration_unique
  ON tenant_schema_migrations (company_code, migration_name);

CREATE TABLE tenant_db_provisions (
  id VARCHAR(50) PRIMARY KEY
    DEFAULT gen_nano_id('tenant_db_provisions'),

  tenant_id   VARCHAR(50) NOT NULL,
  company_code TEXT NOT NULL,

  db_name TEXT NOT NULL,
  db_host TEXT,

  provision_method provision_method_enum NOT NULL DEFAULT 'automated',
  status tenant_provision_status_enum NOT NULL DEFAULT 'pending',

  init_sql_version  TEXT,
  init_sql_checksum TEXT,

  started_at   TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  failed_at    TIMESTAMPTZ,
  failure_reason TEXT,

  executed_by TEXT,

  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ,
  created_by VARCHAR(100),
  updated_by VARCHAR(100),
  deleted_by VARCHAR(100),
  is_deleted BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE INDEX idx_tenant_db_provision_status
  ON tenant_db_provisions(status);
CREATE INDEX idx_tenant_db_provision_company_code
  ON tenant_db_provisions(company_code);

CREATE TABLE IF NOT EXISTS tenant_db_connections (
  id VARCHAR(100) PRIMARY KEY
    DEFAULT gen_nano_id('tenant_db_connections'),

  tenant_id VARCHAR(100) NOT NULL
    REFERENCES tenant_registries(id) ON DELETE CASCADE,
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
  deleted_at TIMESTAMPTZ,

  CONSTRAINT uq_tenant_db_connection_company_conn_deleted
    UNIQUE (company_code, connection_name, is_deleted)
);

CREATE INDEX IF NOT EXISTS idx_tenant_db_connection_tenant_id
  ON tenant_db_connections (tenant_id);

CREATE INDEX IF NOT EXISTS idx_tenant_db_connection_company_active
  ON tenant_db_connections (company_code, is_active, is_deleted);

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
