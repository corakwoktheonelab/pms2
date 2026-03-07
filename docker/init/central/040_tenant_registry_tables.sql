-- =======================================================



-- Tenant registry
CREATE TABLE IF NOT EXISTS tenant_registry (
  id VARCHAR(100) PRIMARY KEY
    DEFAULT gen_nano_id('tenant_registry'),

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

  db_architecture db_architecture_enum NOT NULL DEFAULT 'standard',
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




CREATE TABLE tenant_user_approval_request (
  id VARCHAR(100) PRIMARY KEY
    DEFAULT gen_nano_id('tenant_user_approval'),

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
  ON tenant_user_approval_request(status);

CREATE INDEX idx_approval_tenant
  ON tenant_user_approval_request(tenant_id);
-- =======================================================

-- License table
CREATE TABLE IF NOT EXISTS tenant_license (
  id VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('tenant_license'),
  tenant_id VARCHAR(100) REFERENCES tenant_registry(id) ON DELETE CASCADE,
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
DROP TABLE IF EXISTS tenant_schema_migration CASCADE;

-- Schema migration table
CREATE TABLE IF NOT EXISTS tenant_schema_migration (
  id VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('tenant_schema_migration'),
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
  ON tenant_schema_migration (company_code, migration_name);

CREATE TABLE tenant_db_provision (
  id VARCHAR(50) PRIMARY KEY
    DEFAULT gen_nano_id('tenant_db_provision'),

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
  ON tenant_db_provision(status);
CREATE INDEX idx_tenant_db_provision_company_code
  ON tenant_db_provision(company_code);
