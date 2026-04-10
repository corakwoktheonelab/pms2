-- =============================================================
-- CENTRAL DATABASE SCHEMA v5.1 (Standardized)
-- Compatible with PostgreSQL 18 / Docker
-- organization = "HQ"
-- account = admin@central.com
-- password = Admin123!
-- =============================================================
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS citext;

-- =====================================================================
-- FINAL ID SEQUENCE TRACKER (CENTRAL + TENANT SHARED STANDARD)
-- =====================================================================

DROP TABLE IF EXISTS id_sequence_tracker;

CREATE TABLE id_sequence_tracker (
  id SERIAL PRIMARY KEY,
  table_name TEXT NOT NULL,
  current_seq BIGINT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  -- Each table has its own daily sequence per company code
  UNIQUE (table_name)
);

CREATE INDEX idx_idseqtracker_table ON id_sequence_tracker(table_name);


-- -------------------------------------------------------------
-- 1. FUNCTIONS
-- -------------------------------------------------------------
-- Standardized for CENTRAL & TENANT (with explicit LPAD)
-- =====================================================================
-- FINAL gen_nano_id() - companycode first for readability
-- =====================================================================

CREATE OR REPLACE FUNCTION gen_nano_id(
    tbl TEXT
) RETURNS TEXT
LANGUAGE plpgsql
AS $$
DECLARE
  seq_val BIGINT;
  last_reset_date DATE;
  today TEXT := to_char(now(), 'YYYYMMDD');
  padded_seq TEXT;
BEGIN
  -- Fetch tracker row
  SELECT current_seq, date_trunc('day', updated_at)::date
  INTO seq_val, last_reset_date
  FROM id_sequence_tracker
  WHERE table_name = tbl;

  IF NOT FOUND THEN
    seq_val := 1;

    INSERT INTO id_sequence_tracker (table_name,  current_seq, updated_at)
    VALUES (tbl,  seq_val, now());

  ELSE
    IF last_reset_date < CURRENT_DATE THEN
      seq_val := 1;
    ELSE
      seq_val := seq_val + 1;
    END IF;

    UPDATE id_sequence_tracker
       SET current_seq = seq_val, updated_at = now()
     WHERE table_name = tbl;
  END IF;

  padded_seq := LPAD(seq_val::TEXT, 5, '0');

 
  RETURN tbl || '_' || today || '_' || padded_seq;

END;
$$;


-- Audit trigger
CREATE FUNCTION fn_write_central_audit_log()
RETURNS trigger AS $$
DECLARE
  v_tenant_id TEXT;
BEGIN
  v_tenant_id := COALESCE(NEW.id, OLD.id);

  INSERT INTO central_audit_logs (
    tenant_id,
    event_type,
    summary,
    event_time,
    metadata,
    created_at,
    created_by,
    is_deleted
  )
  VALUES (
    v_tenant_id,
    TG_OP,
    TG_OP || ' on ' || TG_TABLE_NAME,
    now(),
    jsonb_build_object(
      'table', TG_TABLE_NAME,
      'operation', TG_OP,
      'old', CASE WHEN TG_OP <> 'INSERT' THEN to_jsonb(OLD) ELSE NULL END,
      'new', CASE WHEN TG_OP <> 'DELETE' THEN to_jsonb(NEW) ELSE NULL END
    ),
    now(),
    current_setting('app.user_id', true),
    false
  );

  RETURN NULL;
END;
$$ LANGUAGE plpgsql;








-- Soft delete trigger
CREATE OR REPLACE FUNCTION trg_set_deleted_flags()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF OLD.deleted_at IS NULL AND NEW.deleted_at IS NOT NULL THEN
    IF NEW.deleted_by IS NULL THEN
      NEW.deleted_by := current_setting('app.login_id', true);
    END IF;
    -- flip is_deleted if column exists
    BEGIN
      PERFORM 1
      FROM information_schema.columns
      WHERE table_schema = 'public'
        AND table_name = TG_TABLE_NAME
        AND column_name = 'is_deleted';

      IF FOUND THEN
        NEW.is_deleted := TRUE;
      END IF;
    EXCEPTION WHEN others THEN
      -- ignore if is_deleted does not exist or is not writable
    END;
  END IF;
  RETURN NEW;
END;
$$;

-- =============================================================
-- 1. AUDIT USER TRIGGER FUNCTION (MISSING)
-- =============================================================
-- Used by multiple BEFORE INSERT / UPDATE triggers
-- Safe: no FK, nullable, system-friendly
-- -------------------------------------------------------------

CREATE OR REPLACE FUNCTION trg_set_audit_user()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.created_by IS NULL THEN
      NEW.created_by := current_setting('app.login_id', true);
    END IF;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    NEW.updated_by := current_setting('app.login_id', true);
  END IF;

  RETURN NEW;
END;
$$;


-- -------------------------------------------------------------
-- 2. ENUMS
-- -------------------------------------------------------------
DO $$

BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'login_status_enum') THEN
    CREATE TYPE login_status_enum AS ENUM ('active','inactive','locked','failed','disabled','expried');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'account_type_enum') THEN
    CREATE TYPE account_type_enum AS ENUM ('central_admin','tenant_admin','tenant_user','tenant_client');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'mfa_method_enum') THEN
    CREATE TYPE mfa_method_enum AS ENUM ('email','sms','totp');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'central_user_role_enum') THEN
    CREATE TYPE central_user_role_enum AS ENUM ('superadmin','central_admin','tenant_admin','tenant_user');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'tenant_license_status_enum') THEN
    CREATE TYPE tenant_license_status_enum AS ENUM ('active','expired','revoked');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'tenant_schema_migration_status_enum') THEN
    CREATE TYPE tenant_schema_migration_status_enum AS ENUM ('applied','failed','pending');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'tenant_status_enum') THEN
    CREATE TYPE tenant_status_enum AS ENUM ('active','suspended','terminated');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'central_user_status_enum') THEN
    CREATE TYPE central_user_status_enum AS ENUM ('active','inactive','locked');
  END IF;

  -- =========================================================
-- Tenant user approval
-- =========================================================
 IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'tenant_user_approval_status_enum') THEN
  CREATE TYPE tenant_user_approval_status_enum AS ENUM ('pending','approved','rejected');
 END IF;
-- =========================================================
-- Tenant subscription plan
-- =========================================================
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'tenant_plan_enum') THEN
    CREATE TYPE tenant_plan_enum AS ENUM (
    'starter',
    'professional',
    'enterprise'
);
  END IF;
-- =========================================================
-- Database ownership
-- =========================================================
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'db_ownership_enum') THEN
    CREATE TYPE db_ownership_enum AS ENUM ('provider','client');
  END IF;
-- =========================================================
-- Database architecture
-- =========================================================
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'db_architecture_enum') THEN
    CREATE TYPE db_architecture_enum AS ENUM (
    'standard',
    'external'
  );
  END IF;

-- =========================================================
-- Tenant DB provisioning
-- =========================================================
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'tenant_provision_status_enum') THEN
    CREATE TYPE tenant_provision_status_enum AS ENUM (
      'pending',
      'provisioning',
      'ready',
      'failed',
      'suspended'
  );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'provision_method_enum') THEN
    CREATE TYPE provision_method_enum AS ENUM (
    'automated',
    'manual'
  );
  END IF;
END;
$$;

ALTER TYPE account_type_enum ADD VALUE IF NOT EXISTS 'tenant_client';

-- -------------------------------------------------------------
-- 3. CORE TABLES
-- -------------------------------------------------------------
CREATE TABLE login (
  -- -------------------------------------------------------------------------
  -- Identity
  -- -------------------------------------------------------------------------
  id              VARCHAR(50) PRIMARY KEY
                    DEFAULT gen_nano_id('login'),
  company_code   TEXT NOT NULL,
  account_type   account_type_enum NOT NULL,
  email           CITEXT NOT NULL UNIQUE,
  password_hash   TEXT   NOT NULL,

  status          login_status_enum NOT NULL DEFAULT 'active',

  -- -------------------------------------------------------------------------
  -- MFA
  -- -------------------------------------------------------------------------
  mfa_skip         BOOLEAN NOT NULL DEFAULT FALSE,
  mfa_skip_reason  TEXT,
  mfa_method       mfa_method_enum DEFAULT 'email',

  -- -------------------------------------------------------------------------
  -- Security / access control
  -- -------------------------------------------------------------------------
  last_login_at    TIMESTAMPTZ,
  failed_attempts  INTEGER NOT NULL DEFAULT 0,
  locked_at        TIMESTAMPTZ,

  -- -------------------------------------------------------------------------
  -- Audit (NO foreign keys by design)
  -- -------------------------------------------------------------------------
  created_by       VARCHAR(50),
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_login_company_account_type
  ON login (company_code, email, account_type);
  -- -------------------------------------------------------------------------
  -- Login History
  -- -------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS central_login_history (
  id VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('central_login_history'),
  login_id VARCHAR(100),
  ip_address VARCHAR(50),
  central_user_id VARCHAR(100),
  user_agent TEXT,
  login_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  success BOOLEAN NOT NULL,
  failure_reason TEXT,
  created_by VARCHAR(100),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()

);

CREATE TABLE IF NOT EXISTS mfa_token (
  id TEXT PRIMARY KEY DEFAULT gen_nano_id('mfa_token'),

  _id TEXT NOT NULL
    REFERENCES login(id) ON DELETE CASCADE,

  token TEXT NOT NULL,
  used BOOLEAN NOT NULL DEFAULT FALSE,
  expires_at TIMESTAMPTZ NOT NULL,

  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by TEXT
);

CREATE INDEX IF NOT EXISTS idx_mfa_token_login_id ON mfa_token(_id);
CREATE INDEX IF NOT EXISTS idx_mfa_token_token ON mfa_token(token);
CREATE INDEX IF NOT EXISTS idx_mfa_token_used ON mfa_token(used);
-- =======================================================

-- Central Users
CREATE TABLE central_user (
  id            VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('central_user'),
  login_id      VARCHAR(100) UNIQUE,
  -- Identity / governance
  username      TEXT UNIQUE NOT NULL,
  email         TEXT UNIQUE NOT NULL,
  display_name  TEXT,
  role          central_user_role_enum NOT NULL DEFAULT 'superadmin',
  status        central_user_status_enum NOT NULL DEFAULT 'active',

  -- Audit
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at    TIMESTAMPTZ,
  created_by    VARCHAR(100),
  updated_by    VARCHAR(100),
  deleted_by    VARCHAR(100),

  is_deleted    BOOLEAN NOT NULL DEFAULT FALSE
);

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

-- =======================================================
-- OS Service Registry
-- =======================================================
CREATE TABLE IF NOT EXISTS os_service_registry (
  id VARCHAR(100) PRIMARY KEY
    DEFAULT gen_nano_id('os_service_registry'),

  environment_code TEXT NOT NULL DEFAULT 'shared',
  service_key TEXT,
  app_id TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'micro',
  launch_url TEXT NOT NULL,
  icon_url TEXT,
  auth_mode TEXT NOT NULL DEFAULT 'none',
  sort_order INTEGER NOT NULL DEFAULT 1000,

  requires_central_admin BOOLEAN NOT NULL DEFAULT FALSE,
  allowed_account_types JSONB NOT NULL DEFAULT '[]'::jsonb,
  allowed_display_role_keys JSONB NOT NULL DEFAULT '[]'::jsonb,
  allowed_company_codes JSONB NOT NULL DEFAULT '[]'::jsonb,
  allowed_tenant_role_names JSONB NOT NULL DEFAULT '[]'::jsonb,
  search_keywords JSONB NOT NULL DEFAULT '[]'::jsonb,

  is_enabled BOOLEAN NOT NULL DEFAULT TRUE,

  created_by VARCHAR(100),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by VARCHAR(100),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_by VARCHAR(100),
  deleted_at TIMESTAMPTZ,
  is_deleted BOOLEAN NOT NULL DEFAULT FALSE
);

ALTER TABLE os_service_registry
  ADD COLUMN IF NOT EXISTS environment_code TEXT NOT NULL DEFAULT 'shared';

UPDATE os_service_registry
SET environment_code = 'shared'
WHERE environment_code IS NULL OR btrim(environment_code) = '';

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.table_constraints
    WHERE table_name = 'os_service_registry'
      AND constraint_name = 'os_service_registry_app_id_key'
  ) THEN
    ALTER TABLE os_service_registry
      DROP CONSTRAINT os_service_registry_app_id_key;
  END IF;
END $$;

-- =============================================================
-- SSO Shared File Gateway
-- =============================================================

CREATE TABLE IF NOT EXISTS service_file_asset (
  id TEXT PRIMARY KEY DEFAULT gen_nano_id('service_file_asset'),
  service_key TEXT NOT NULL,
  company_code TEXT NOT NULL,
  owner_user_id TEXT,
  owner_email TEXT,
  auth_mode TEXT NOT NULL DEFAULT 'service',
  resource_type TEXT NOT NULL,
  document_kind TEXT,
  status TEXT NOT NULL DEFAULT 'PENDING_UPLOAD',
  bucket_name TEXT NOT NULL,
  object_key TEXT NOT NULL,
  original_file_name TEXT NOT NULL,
  content_type TEXT,
  declared_size_bytes BIGINT,
  actual_size_bytes BIGINT,
  checksum_sha256 TEXT,
  metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  completed_at TIMESTAMPTZ,
  created_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_by TEXT,
  deleted_at TIMESTAMPTZ,
  is_deleted BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_service_file_asset_bucket_object
  ON service_file_asset(bucket_name, object_key);

CREATE INDEX IF NOT EXISTS idx_service_file_asset_service_company_status
  ON service_file_asset(service_key, company_code, status, is_deleted);

CREATE INDEX IF NOT EXISTS idx_service_file_asset_company_resource_status
  ON service_file_asset(company_code, resource_type, status, is_deleted);

CREATE TABLE IF NOT EXISTS service_file_upload_session (
  id TEXT PRIMARY KEY DEFAULT gen_nano_id('service_file_upload_session'),
  asset_id TEXT NOT NULL REFERENCES service_file_asset(id) ON DELETE CASCADE,
  service_key TEXT NOT NULL,
  company_code TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'OPEN',
  expires_at TIMESTAMPTZ NOT NULL,
  completed_at TIMESTAMPTZ,
  request_payload_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  validation_error TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_service_file_upload_session_asset_status
  ON service_file_upload_session(asset_id, status, expires_at);

CREATE INDEX IF NOT EXISTS idx_service_file_upload_session_service_company_status
  ON service_file_upload_session(service_key, company_code, status, expires_at);

CREATE UNIQUE INDEX IF NOT EXISTS uq_os_service_registry_environment_app
  ON os_service_registry (environment_code, app_id);

CREATE INDEX IF NOT EXISTS idx_os_service_registry_active
  ON os_service_registry (environment_code, sort_order, app_id)
  WHERE is_enabled = TRUE AND deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_os_service_registry_service_key_active
  ON os_service_registry (environment_code, service_key)
  WHERE service_key IS NOT NULL AND is_enabled = TRUE AND deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS os_service_i18n (
  id VARCHAR(100) PRIMARY KEY
    DEFAULT gen_nano_id('os_service_i18n'),

  service_id VARCHAR(100) NOT NULL,
  locale TEXT NOT NULL,
  title TEXT NOT NULL,
  badge TEXT,
  description TEXT,
  search_keywords JSONB NOT NULL DEFAULT '[]'::jsonb,

  created_by VARCHAR(100),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by VARCHAR(100),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_by VARCHAR(100),
  deleted_at TIMESTAMPTZ,
  is_deleted BOOLEAN NOT NULL DEFAULT FALSE,

  CONSTRAINT uq_os_service_i18n_active UNIQUE (service_id, locale, is_deleted)
);

CREATE INDEX IF NOT EXISTS idx_os_service_i18n_locale_active
  ON os_service_i18n (locale, service_id)
  WHERE deleted_at IS NULL;

-- =======================================================
-- Service Marketplace
-- =======================================================
CREATE TABLE IF NOT EXISTS service_catalog_release (
  id VARCHAR(100) PRIMARY KEY
    DEFAULT gen_nano_id('service_catalog_release'),

  source_provider TEXT NOT NULL DEFAULT 'gitea',
  repo_owner TEXT NOT NULL,
  repo_name TEXT NOT NULL,
  repo_full_name TEXT NOT NULL,

  release_external_id TEXT,
  release_tag TEXT NOT NULL,
  release_name TEXT,
  release_body TEXT,
  release_page_url TEXT,
  release_api_url TEXT,
  tarball_url TEXT,
  zipball_url TEXT,

  manifest_path TEXT NOT NULL DEFAULT 'theone-service.manifest.json',
  manifest_status TEXT NOT NULL DEFAULT 'missing',
  manifest_error TEXT,
  manifest_json JSONB NOT NULL DEFAULT '{}'::jsonb,

  service_slug TEXT,
  service_key TEXT,
  display_name_zh TEXT,
  display_name_en TEXT,
  icon_url TEXT,
  auth_mode TEXT,
  kind TEXT,
  route_mode TEXT,
  route_slug TEXT,
  frontend_image TEXT,
  frontend_internal_port INTEGER,
  backend_image TEXT,
  backend_internal_port INTEGER,

  is_prerelease BOOLEAN NOT NULL DEFAULT FALSE,
  is_draft BOOLEAN NOT NULL DEFAULT FALSE,
  published_at TIMESTAMPTZ,
  synced_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  created_by VARCHAR(100),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by VARCHAR(100),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_by VARCHAR(100),
  deleted_at TIMESTAMPTZ,
  is_deleted BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_service_catalog_release_source_repo_tag_active
  ON service_catalog_release (source_provider, repo_full_name, release_tag)
  WHERE is_deleted = FALSE;

CREATE INDEX IF NOT EXISTS idx_service_catalog_release_slug_active
  ON service_catalog_release (service_slug, published_at DESC)
  WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS service_installation (
  id VARCHAR(100) PRIMARY KEY
    DEFAULT gen_nano_id('service_installation'),

  environment_code TEXT NOT NULL,
  service_slug TEXT NOT NULL,
  app_id TEXT,
  service_key TEXT,
  catalog_release_id VARCHAR(100),

  desired_state TEXT NOT NULL DEFAULT 'installed',
  install_status TEXT NOT NULL DEFAULT 'draft',
  planned_launch_url TEXT,
  install_values JSONB NOT NULL DEFAULT '{}'::jsonb,
  notes TEXT,
  last_error TEXT,

  created_by VARCHAR(100),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by VARCHAR(100),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_by VARCHAR(100),
  deleted_at TIMESTAMPTZ,
  is_deleted BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE INDEX IF NOT EXISTS idx_service_installation_env_slug_active
  ON service_installation (environment_code, service_slug, created_at DESC)
  WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_service_installation_status_active
  ON service_installation (install_status, desired_state)
  WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS service_runtime_allocation (
  id VARCHAR(100) PRIMARY KEY
    DEFAULT gen_nano_id('service_runtime_allocation'),

  installation_id VARCHAR(100),
  component TEXT NOT NULL,
  runtime_name TEXT,
  container_name TEXT,
  internal_port INTEGER,
  host_port INTEGER,
  health_url TEXT,
  health_status TEXT NOT NULL DEFAULT 'unknown',
  runtime_metadata JSONB NOT NULL DEFAULT '{}'::jsonb,

  created_by VARCHAR(100),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by VARCHAR(100),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_by VARCHAR(100),
  deleted_at TIMESTAMPTZ,
  is_deleted BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE INDEX IF NOT EXISTS idx_service_runtime_allocation_installation_active
  ON service_runtime_allocation (installation_id, component)
  WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS service_route_binding (
  id VARCHAR(100) PRIMARY KEY
    DEFAULT gen_nano_id('service_route_binding'),

  installation_id VARCHAR(100) NOT NULL,
  route_mode TEXT NOT NULL DEFAULT 'port',
  route_host TEXT,
  route_path TEXT,
  public_url TEXT,
  ingress_provider TEXT,
  binding_metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,

  created_by VARCHAR(100),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by VARCHAR(100),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_by VARCHAR(100),
  deleted_at TIMESTAMPTZ,
  is_deleted BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE INDEX IF NOT EXISTS idx_service_route_binding_installation_active
  ON service_route_binding (installation_id, route_mode)
  WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS service_install_operation (
  id VARCHAR(100) PRIMARY KEY
    DEFAULT gen_nano_id('service_install_operation'),

  installation_id VARCHAR(100),
  operation_type TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'queued',
  progress_percent INTEGER NOT NULL DEFAULT 0,
  current_step TEXT,

  started_at TIMESTAMPTZ,
  finished_at TIMESTAMPTZ,
  error_code TEXT,
  error_message TEXT,
  recovery_hint TEXT,

  rollback_status TEXT NOT NULL DEFAULT 'not_required',
  rollback_plan JSONB NOT NULL DEFAULT '{}'::jsonb,
  rollback_completed_at TIMESTAMPTZ,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,

  created_by VARCHAR(100),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by VARCHAR(100),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_by VARCHAR(100),
  deleted_at TIMESTAMPTZ,
  is_deleted BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE INDEX IF NOT EXISTS idx_service_install_operation_installation_active
  ON service_install_operation (installation_id, created_at DESC)
  WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_service_install_operation_status_active
  ON service_install_operation (status, rollback_status, created_at DESC)
  WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS service_install_operation_log (
  id VARCHAR(100) PRIMARY KEY
    DEFAULT gen_nano_id('service_install_operation_log'),

  operation_id VARCHAR(100) NOT NULL,
  log_order INTEGER NOT NULL DEFAULT 1,
  level TEXT NOT NULL DEFAULT 'info',
  phase TEXT,
  message TEXT NOT NULL,
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  occurred_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  created_by VARCHAR(100),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by VARCHAR(100),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_by VARCHAR(100),
  deleted_at TIMESTAMPTZ,
  is_deleted BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE INDEX IF NOT EXISTS idx_service_install_operation_log_operation_active
  ON service_install_operation_log (operation_id, log_order, occurred_at)
  WHERE deleted_at IS NULL;


-- Audit log
CREATE TABLE IF NOT EXISTS central_audit_logs (
  id           VARCHAR(100) PRIMARY KEY
                 DEFAULT gen_nano_id('central_audit_logs'),

  tenant_id    VARCHAR(100)
                 REFERENCES tenant_registry(id) ON DELETE SET NULL,

  event_type   TEXT NOT NULL,
  summary      TEXT,
  event_time   TIMESTAMPTZ NOT NULL DEFAULT now(),

  metadata     JSONB DEFAULT '{}'::jsonb,

  -- immutable audit metadata
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by   VARCHAR(100)
);

COMMENT ON TABLE central_audit_logs IS
  'Tracks applied. Maintained centrally in the central_db.';




-- =============================================================
-- central_alter_constraints_fix.sql
-- Purpose: Add missing foreign key constraints and fix duplicates
-- Version: 2025-11-06
-- Compatible: PostgreSQL 18 / central_v5.1 schema
-- =============================================================

DO $$
BEGIN
  RAISE NOTICE 'Applying central_alter_constraints_fix.sql...';
END $$;

-- -------------------------------------------------------------
-- 1. central_user (self-referencing audit FK)
-- -------------------------------------------------------------
DO $$
BEGIN
 ALTER TABLE central_user
  ALTER COLUMN login_id TYPE VARCHAR(100);

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'fk_central_user_login'
  ) THEN
    ALTER TABLE central_user
      ADD CONSTRAINT fk_central_user_login
        FOREIGN KEY (login_id)
        REFERENCES login(id)
        ON DELETE SET NULL,
        ADD CONSTRAINT fk_central_user_created_by
        FOREIGN KEY (created_by)
        REFERENCES central_user(id)
        ON DELETE SET NULL,
        ADD CONSTRAINT fk_central_user_updated_by
        FOREIGN KEY (updated_by)
        REFERENCES central_user(id)
        ON DELETE SET NULL,
        ADD CONSTRAINT fk_central_user_deleted_by
        FOREIGN KEY (deleted_by)
        REFERENCES central_user(id)
        ON DELETE SET NULL;
    RAISE NOTICE '✓ Added FK central_user → login';
  ELSE
    RAISE NOTICE '↺ central_user.login_id FK already exists, skipping';
  END IF;
END $$;








-- -------------------------------------------------------------
-- 3. tenant_registry → central_user (audit columns)
-- -------------------------------------------------------------
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes
    WHERE indexname = 'idx_tenant_registry_company_code_active'
  ) THEN
      CREATE UNIQUE INDEX idx_tenant_registry_company_code_active
        ON tenant_registry (company_code)
        WHERE deleted_at IS NULL;

      ALTER TABLE tenant_registry
        ADD CONSTRAINT fk_tenant_registry_created_by
          FOREIGN KEY (created_by) REFERENCES central_user(id) ON DELETE SET NULL,

        ADD CONSTRAINT fk_tenant_registry_updated_by
          FOREIGN KEY (updated_by) REFERENCES central_user(id) ON DELETE SET NULL,

        ADD CONSTRAINT fk_tenant_registry_deleted_by
          FOREIGN KEY (deleted_by) REFERENCES central_user(id) ON DELETE SET NULL;

      RAISE NOTICE '✓ Added UNIQUE index on tenant_registry.company_code';
    ELSE
      RAISE NOTICE '↺ tenant_registry.company_code index already exists, skipping';
    END IF;

    IF NOT EXISTS (
      SELECT 1 FROM information_schema.table_constraints
      WHERE constraint_name = 'fk_tenant_user_approval_request_created_by'
    ) THEN
      ALTER TABLE tenant_user_approval_request
      ADD  CONSTRAINT fk_approval_tenant
      FOREIGN KEY (tenant_id)
      REFERENCES tenant_registry(id)
      ON DELETE RESTRICT,

      ADD CONSTRAINT fk_approval_requested_by
      FOREIGN KEY (requested_by)
      REFERENCES central_user(id)
      ON DELETE RESTRICT,

      ADD CONSTRAINT fk_approval_reviewed_by
      FOREIGN KEY (reviewed_by)
      REFERENCES central_user(id)
      ON DELETE SET NULL,

      ADD CONSTRAINT fk_approval_created_by
      FOREIGN KEY (created_by)
      REFERENCES central_user(id)
      ON DELETE SET NULL,

      ADD CONSTRAINT fk_approval_updated_by
      FOREIGN KEY (updated_by)
      REFERENCES central_user(id)
      ON DELETE SET NULL,

      ADD CONSTRAINT fk_approval_deleted_by
      FOREIGN KEY (deleted_by)
      REFERENCES central_user(id)
      ON DELETE SET NULL;

      RAISE NOTICE '✓ Added FKs for tenant_user_approval_request (→ tenant_registry, central_user)';
    ELSE
      RAISE NOTICE '↺ tenant_user_approval_request FKs already exist, skipping.';
    END IF;
END $$;


-- -------------------------------------------------------------
-- 4. tenant_license → central_user (audit) and tenant_registry (ownership)
-- -------------------------------------------------------------
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'fk_tenant_license_created_by'
  ) THEN
    ALTER TABLE tenant_license
      ADD CONSTRAINT fk_tenant_license_created_by
        FOREIGN KEY (created_by) REFERENCES central_user(id) ON DELETE SET NULL,
      ADD CONSTRAINT fk_tenant_license_updated_by
        FOREIGN KEY (updated_by) REFERENCES central_user(id) ON DELETE SET NULL,
      ADD CONSTRAINT fk_tenant_license_deleted_by
        FOREIGN KEY (deleted_by) REFERENCES central_user(id) ON DELETE SET NULL;
    RAISE NOTICE '✓ Added FKs for tenant_license audit (→ central_user)';
  ELSE
    RAISE NOTICE '↺ tenant_license audit FKs already exist, skipping.';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'fk_tenant_license_tenant_id'
  ) THEN
    ALTER TABLE tenant_license
      ADD CONSTRAINT fk_tenant_license_tenant_id
        FOREIGN KEY (tenant_id) REFERENCES tenant_registry(id) ON DELETE CASCADE;
    RAISE NOTICE '✓ Added FK tenant_license → tenant_registry';
  ELSE
    RAISE NOTICE '↺ tenant_license.tenant_id FK already exists, skipping.';
  END IF;
END $$;


-- -------------------------------------------------------------
-- 5. central_audit_logs → tenant_registry, central_user
-- -------------------------------------------------------------
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'fk_central_audit_logs_tenant_id'
  ) THEN
    ALTER TABLE central_audit_logs
      ADD CONSTRAINT fk_central_audit_logs_tenant_id
        FOREIGN KEY (tenant_id)
        REFERENCES tenant_registry(id)
        ON DELETE SET NULL;

    RAISE NOTICE '✓ Added FK for central_audit_logs.tenant_id';
  ELSE
    RAISE NOTICE '↺ central_audit_logs tenant FK already exists, skipping.';
  END IF;
END $$;

-- -------------------------------------------------------------
-- 6. schema_migration → central_user (audit)
-- -------------------------------------------------------------
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'fk_tenant_schema_migration_created_by'
  ) THEN
    ALTER TABLE tenant_schema_migration
      ADD CONSTRAINT fk_tenant_schema_migration_tenant_id
        FOREIGN KEY (tenant_id) REFERENCES tenant_registry(id) ON DELETE CASCADE,
      ADD CONSTRAINT fk_tenant_schema_migration_created_by
        FOREIGN KEY (created_by) REFERENCES central_user(id) ON DELETE SET NULL,
      ADD CONSTRAINT fk_tenant_schema_migration_updated_by
        FOREIGN KEY (updated_by) REFERENCES central_user(id) ON DELETE SET NULL,
      ADD CONSTRAINT fk_tenant_schema_migration_deleted_by
        FOREIGN KEY (deleted_by) REFERENCES central_user(id) ON DELETE SET NULL;
    RAISE NOTICE '✓ Added audit FKs for tenant_schema_migration (→ central_user)';
  ELSE
    RAISE NOTICE '↺ tenant_schema_migration FKs already exist, skipping.';
  END IF;

 IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'fk_tenant_db_provision_tenant'
  ) THEN
    ALTER TABLE tenant_db_provision
      ADD CONSTRAINT fk_tenant_db_provision_tenant
        FOREIGN KEY (tenant_id)
        REFERENCES tenant_registry(id)
        ON DELETE RESTRICT,

      ADD CONSTRAINT uq_tenant_db_provision_tenant
        UNIQUE (tenant_id);
  RAISE NOTICE '✓ Added FK and UNIQUE constraint for tenant_db_provision.tenant_id';
  ELSE
      RAISE NOTICE '↺ tenant_db_provision.tenant_id FK already exists, skipping.';
    END IF;

END $$;

-- -------------------------------------------------------------
-- 7. os_service_registry / os_service_i18n → central_user
-- -------------------------------------------------------------
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'fk_os_service_registry_created_by'
  ) THEN
    ALTER TABLE os_service_registry
      ADD CONSTRAINT fk_os_service_registry_created_by
        FOREIGN KEY (created_by) REFERENCES central_user(id) ON DELETE SET NULL,
      ADD CONSTRAINT fk_os_service_registry_updated_by
        FOREIGN KEY (updated_by) REFERENCES central_user(id) ON DELETE SET NULL,
      ADD CONSTRAINT fk_os_service_registry_deleted_by
        FOREIGN KEY (deleted_by) REFERENCES central_user(id) ON DELETE SET NULL;
    RAISE NOTICE '✓ Added audit FKs for os_service_registry';
  ELSE
    RAISE NOTICE '↺ os_service_registry audit FKs already exist, skipping.';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'fk_os_service_i18n_service_id'
  ) THEN
    ALTER TABLE os_service_i18n
      ADD CONSTRAINT fk_os_service_i18n_service_id
        FOREIGN KEY (service_id) REFERENCES os_service_registry(id) ON DELETE CASCADE,
      ADD CONSTRAINT fk_os_service_i18n_created_by
        FOREIGN KEY (created_by) REFERENCES central_user(id) ON DELETE SET NULL,
      ADD CONSTRAINT fk_os_service_i18n_updated_by
        FOREIGN KEY (updated_by) REFERENCES central_user(id) ON DELETE SET NULL,
      ADD CONSTRAINT fk_os_service_i18n_deleted_by
        FOREIGN KEY (deleted_by) REFERENCES central_user(id) ON DELETE SET NULL;
    RAISE NOTICE '✓ Added FKs for os_service_i18n';
  ELSE
    RAISE NOTICE '↺ os_service_i18n FKs already exist, skipping.';
  END IF;
END $$;

-- -------------------------------------------------------------
-- 8. service marketplace tables → central_user / relations
-- -------------------------------------------------------------
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'fk_service_catalog_release_created_by'
  ) THEN
    ALTER TABLE service_catalog_release
      ADD CONSTRAINT fk_service_catalog_release_created_by
        FOREIGN KEY (created_by) REFERENCES central_user(id) ON DELETE SET NULL,
      ADD CONSTRAINT fk_service_catalog_release_updated_by
        FOREIGN KEY (updated_by) REFERENCES central_user(id) ON DELETE SET NULL,
      ADD CONSTRAINT fk_service_catalog_release_deleted_by
        FOREIGN KEY (deleted_by) REFERENCES central_user(id) ON DELETE SET NULL;
    RAISE NOTICE '✓ Added audit FKs for service_catalog_release';
  ELSE
    RAISE NOTICE '↺ service_catalog_release audit FKs already exist, skipping.';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'fk_service_installation_catalog_release_id'
  ) THEN
    ALTER TABLE service_installation
      ADD CONSTRAINT fk_service_installation_catalog_release_id
        FOREIGN KEY (catalog_release_id) REFERENCES service_catalog_release(id) ON DELETE SET NULL,
      ADD CONSTRAINT fk_service_installation_created_by
        FOREIGN KEY (created_by) REFERENCES central_user(id) ON DELETE SET NULL,
      ADD CONSTRAINT fk_service_installation_updated_by
        FOREIGN KEY (updated_by) REFERENCES central_user(id) ON DELETE SET NULL,
      ADD CONSTRAINT fk_service_installation_deleted_by
        FOREIGN KEY (deleted_by) REFERENCES central_user(id) ON DELETE SET NULL;
    RAISE NOTICE '✓ Added FKs for service_installation';
  ELSE
    RAISE NOTICE '↺ service_installation FKs already exist, skipping.';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'fk_service_runtime_allocation_installation_id'
  ) THEN
    ALTER TABLE service_runtime_allocation
      ADD CONSTRAINT fk_service_runtime_allocation_installation_id
        FOREIGN KEY (installation_id) REFERENCES service_installation(id) ON DELETE CASCADE,
      ADD CONSTRAINT fk_service_runtime_allocation_created_by
        FOREIGN KEY (created_by) REFERENCES central_user(id) ON DELETE SET NULL,
      ADD CONSTRAINT fk_service_runtime_allocation_updated_by
        FOREIGN KEY (updated_by) REFERENCES central_user(id) ON DELETE SET NULL,
      ADD CONSTRAINT fk_service_runtime_allocation_deleted_by
        FOREIGN KEY (deleted_by) REFERENCES central_user(id) ON DELETE SET NULL;
    RAISE NOTICE '✓ Added FKs for service_runtime_allocation';
  ELSE
    RAISE NOTICE '↺ service_runtime_allocation FKs already exist, skipping.';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'fk_service_route_binding_installation_id'
  ) THEN
    ALTER TABLE service_route_binding
      ADD CONSTRAINT fk_service_route_binding_installation_id
        FOREIGN KEY (installation_id) REFERENCES service_installation(id) ON DELETE CASCADE,
      ADD CONSTRAINT fk_service_route_binding_created_by
        FOREIGN KEY (created_by) REFERENCES central_user(id) ON DELETE SET NULL,
      ADD CONSTRAINT fk_service_route_binding_updated_by
        FOREIGN KEY (updated_by) REFERENCES central_user(id) ON DELETE SET NULL,
      ADD CONSTRAINT fk_service_route_binding_deleted_by
        FOREIGN KEY (deleted_by) REFERENCES central_user(id) ON DELETE SET NULL;
    RAISE NOTICE '✓ Added FKs for service_route_binding';
  ELSE
    RAISE NOTICE '↺ service_route_binding FKs already exist, skipping.';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'fk_service_install_operation_installation_id'
  ) THEN
    ALTER TABLE service_install_operation
      ADD CONSTRAINT fk_service_install_operation_installation_id
        FOREIGN KEY (installation_id) REFERENCES service_installation(id) ON DELETE CASCADE,
      ADD CONSTRAINT fk_service_install_operation_created_by
        FOREIGN KEY (created_by) REFERENCES central_user(id) ON DELETE SET NULL,
      ADD CONSTRAINT fk_service_install_operation_updated_by
        FOREIGN KEY (updated_by) REFERENCES central_user(id) ON DELETE SET NULL,
      ADD CONSTRAINT fk_service_install_operation_deleted_by
        FOREIGN KEY (deleted_by) REFERENCES central_user(id) ON DELETE SET NULL;
    RAISE NOTICE '✓ Added FKs for service_install_operation';
  ELSE
    RAISE NOTICE '↺ service_install_operation FKs already exist, skipping.';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'fk_service_install_operation_log_operation_id'
  ) THEN
    ALTER TABLE service_install_operation_log
      ADD CONSTRAINT fk_service_install_operation_log_operation_id
        FOREIGN KEY (operation_id) REFERENCES service_install_operation(id) ON DELETE CASCADE,
      ADD CONSTRAINT fk_service_install_operation_log_created_by
        FOREIGN KEY (created_by) REFERENCES central_user(id) ON DELETE SET NULL,
      ADD CONSTRAINT fk_service_install_operation_log_updated_by
        FOREIGN KEY (updated_by) REFERENCES central_user(id) ON DELETE SET NULL,
      ADD CONSTRAINT fk_service_install_operation_log_deleted_by
        FOREIGN KEY (deleted_by) REFERENCES central_user(id) ON DELETE SET NULL;
    RAISE NOTICE '✓ Added FKs for service_install_operation_log';
  ELSE
    RAISE NOTICE '↺ service_install_operation_log FKs already exist, skipping.';
  END IF;
END $$;

-- -------------------------------------------------------------
-- 5. TRIGGERS
-- -------------------------------------------------------------
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'central_user',
    'tenant_registry',
    'tenant_license',
    'tenant_schema_migration',
    'tenant_db_provision',
    'tenant_user_approval_request',
    'os_service_registry',
    'os_service_i18n',
    'service_catalog_release',
    'service_installation',
    'service_runtime_allocation',
    'service_route_binding',
    'service_install_operation',
    'service_install_operation_log'
  ]
  LOOP
    IF NOT EXISTS (
      SELECT 1
      FROM pg_trigger
      WHERE tgname = format('trg_%s_audit', tbl)
    ) THEN
      EXECUTE format(
        'CREATE TRIGGER trg_%I_audit
         BEFORE INSERT OR UPDATE ON %I
         FOR EACH ROW
         EXECUTE FUNCTION trg_set_audit_user();',
        tbl, tbl
      );
    END IF;

    IF NOT EXISTS (
      SELECT 1
      FROM pg_trigger
      WHERE tgname = format('trg_%s_deleted', tbl)
    ) THEN
      EXECUTE format(
        'CREATE TRIGGER trg_%I_deleted
         BEFORE UPDATE ON %I
         FOR EACH ROW
         WHEN (old.deleted_at IS NULL AND new.deleted_at IS NOT NULL)
         EXECUTE FUNCTION trg_set_deleted_flags();',
        tbl, tbl
      );
    END IF;
  END LOOP;
END $$;

-- =============================================================
-- Trigger: tenant_registry audit log
-- =============================================================

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_trigger
    WHERE tgname = 'trg_tenant_registry_audit_log'
  ) THEN
    DROP TRIGGER trg_tenant_registry_audit_log ON tenant_registry;
    RAISE NOTICE '↺ Dropped existing trigger trg_tenant_registry_audit_log';
  END IF;
END $$;

CREATE TRIGGER trg_tenant_registry_audit_log
AFTER UPDATE
ON tenant_registry
FOR EACH ROW
EXECUTE FUNCTION fn_write_central_audit_log();

DO $$
BEGIN
  RAISE NOTICE '✓ Trigger trg_tenant_registry_audit_log created';
END $$;




-- -------------------------------------------------------------
-- ALTER TABLE ADD COLUMN is_deleted , true -> soft deleted
-- -------------------------------------------------------------
-- CENTRAL



ALTER TABLE central_audit_logs ADD COLUMN IF NOT EXISTS is_deleted Boolean NOT NULL DEFAULT FALSE;
ALTER TABLE tenant_schema_migration ADD COLUMN IF NOT EXISTS is_deleted Boolean NOT NULL DEFAULT FALSE;


-- ---------------------------------------------------
-- LOGIN HISTORY
-- ---------------------------------------------------
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'fk_central_login_history_login'
  ) THEN
    ALTER TABLE central_login_history
      ADD CONSTRAINT fk_central_login_history_login
        FOREIGN KEY (login_id)
        REFERENCES login(id)
        ON DELETE SET NULL,
        ADD CONSTRAINT fk_central_login_history_created_by
        FOREIGN KEY (created_by)
        REFERENCES central_user(id)
        ON DELETE SET NULL;
    RAISE NOTICE '✓ Added FK central_login_history → login';
  ELSE
    RAISE NOTICE '↺ central_login_history FK already exists, skipping';
  END IF;
END $$;


-- -------------------------------------------------------------
-- Completion Message
-- -------------------------------------------------------------
DO $$
BEGIN
  RAISE NOTICE '✅ All foreign key constraints verified or created successfully.';
END $$;
-- =============================================================
-- VIEW: active_tenant_license  
-- Purpose: Simplified view to get active tenant licenses 
-- Compatible: PostgreSQL 18 / central_v5.1 schema
-- =============================================================

CREATE VIEW active_tenant_license AS
SELECT tl.*
FROM tenant_license tl
JOIN tenant_registry tr ON tr.id = tl.tenant_id
WHERE tl.status = 'active'
  AND tl.expires_at > now()
  AND tr.status = 'active';

CREATE OR REPLACE VIEW central_login_history_view AS
SELECT
  -- -------------------------------------------------------------------
  -- Login history core
  -- -------------------------------------------------------------------
  clh.id                    AS login_history_id,
  clh.login_at              AS login_at,
  clh.success               AS login_success,
  CASE
    WHEN clh.success THEN 'SUCCESS'
    ELSE 'FAILED'
  END                       AS login_result,
  clh.failure_reason,

  clh.ip_address,
  clh.user_agent,

  -- -------------------------------------------------------------------
  -- Login account info
  -- -------------------------------------------------------------------
  l.id                      AS login_id,
  l.company_code,
  l.account_type,
  l.email                   AS login_email,
  l.status                  AS login_status,

  -- -------------------------------------------------------------------
  -- MFA context (latest token around login time)
  -- -------------------------------------------------------------------
  l.mfa_method,
  l.mfa_skip,
  l.mfa_skip_reason,

  mt.used                   AS mfa_token_used,
  mt.expires_at             AS mfa_token_expires_at,

  CASE
    WHEN l.mfa_skip THEN 'SKIPPED'
    WHEN mt.id IS NULL THEN 'NOT_TRIGGERED'
    WHEN mt.used THEN 'VERIFIED'
    ELSE 'PENDING_OR_EXPIRED'
  END                       AS mfa_status,

  -- -------------------------------------------------------------------
  -- Central user (if exists)
  -- -------------------------------------------------------------------
  cu.id                     AS central_user_id,
  cu.username               AS central_username,
  cu.display_name           AS central_display_name,
  cu.role                   AS central_user_role,
  cu.status                 AS central_user_status,

  -- -------------------------------------------------------------------
  -- Audit
  -- -------------------------------------------------------------------
  clh.created_at            AS record_created_at

FROM central_login_history clh
LEFT JOIN login l
       ON l.id = clh.login_id

LEFT JOIN central_user cu
       ON cu.id = clh.central_user_id
      AND cu.is_deleted = FALSE

-- latest MFA token created before or shortly after login
LEFT JOIN LATERAL (
  SELECT *
  FROM mfa_token mt
  WHERE mt._id = clh.login_id
    AND mt.created_at BETWEEN clh.login_at - INTERVAL '2 minutes'
                          AND clh.login_at + INTERVAL '5 minutes'
  ORDER BY mt.created_at DESC
  LIMIT 1
) mt ON TRUE;

-- =============================================================
-- central_db_seed_FIXED.sql
-- Purpose: Deterministic, re-runnable seed for central_db
-- Compatible: PostgreSQL 18 / central_v5.1 + central_patch_FINAL.sql
-- =============================================================

DO $$
DECLARE
  -- Login IDs
  login_root_id   TEXT;
  login_admin_id  TEXT;
  login_user_id   TEXT;

  -- Central user IDs
  system_user_id  TEXT;
  root_user_id    TEXT;
  admin_user_id   TEXT;

  -- Tenant IDs
  tenant_ectest_id TEXT;
BEGIN
  RAISE NOTICE '▶ Seeding central_db (IDEMPOTENT + ISO SAFE)';

  -- ============================================================
  -- 0. SYSTEM USER (AUTOMATION ACTOR)
  -- ============================================================
  SELECT id INTO system_user_id
  FROM central_user
  WHERE username = 'system';

  IF system_user_id IS NULL THEN
    system_user_id := gen_nano_id('central_user');
    INSERT INTO central_user (
      id, username, email, display_name, role, status, created_at
    ) VALUES (
      system_user_id,
      'system',
      'system@internal.local',
      'System Automation',
      'superadmin',
      'active',
      now()
    );
  END IF;

  -- ============================================================
  -- 1. CENTRAL ROOT USER
  -- ============================================================
  -- ============================================================
-- CENTRAL ADMIN (ROOT, MFA SKIPPED)
-- ============================================================
SELECT id INTO root_user_id
FROM central_user
WHERE email = 'root@hq.local';

IF root_user_id IS NULL THEN
  root_user_id := gen_nano_id('central_user');

  INSERT INTO central_user (
    id, username, email, display_name, role, status
  ) VALUES (
    root_user_id,
    'hq_root',
    'root@hq.local',
    'HQ Root Admin',
    'superadmin',
    'active'
  );
END IF;

SELECT id INTO login_root_id
FROM login
WHERE email = 'root@hq.local';

IF login_root_id IS NULL THEN
  login_root_id := gen_nano_id('login');

  INSERT INTO login (
    id, company_code, account_type, email,
    password_hash, mfa_skip, status
  ) VALUES (
    login_root_id,
    'HQ',
    'central_admin',
    'root@hq.local',
    crypt('password', gen_salt('bf')),
    true,
    'active'
  );
END IF;

UPDATE central_user
SET login_id = login_root_id
WHERE id = root_user_id;


  -- ============================================================
  -- 2. LOGIN: HQ ROOT
  -- ============================================================
  -- ============================================================
-- CENTRAL ADMIN (HUMAN, MFA REQUIRED)
-- ============================================================
SELECT id INTO admin_user_id
FROM central_user
WHERE email = 'admin@hq.local';

IF admin_user_id IS NULL THEN
  admin_user_id := gen_nano_id('central_user');

  INSERT INTO central_user (
    id, username, email, display_name, role, status
  ) VALUES (
    admin_user_id,
    'hq_admin',
    'admin@hq.local',
    'HQ Admin',
    'superadmin',
    'active'
  );
END IF;

SELECT id INTO login_admin_id
FROM login
WHERE email = 'admin@hq.local';

IF login_admin_id IS NULL THEN
  login_admin_id := gen_nano_id('login');

  INSERT INTO login (
    id, company_code, account_type, email,
    password_hash, mfa_skip, status
  ) VALUES (
    login_admin_id,
    'HQ',
    'central_admin',
    'admin@hq.local',
    crypt('password', gen_salt('bf')),
    true,
    'active'
  );
END IF;

UPDATE central_user
SET login_id = login_admin_id
WHERE id = admin_user_id;

SELECT id INTO admin_user_id
FROM central_user
WHERE email = 'admin@hq.local';

IF admin_user_id IS NULL THEN
  admin_user_id := gen_nano_id('central_user');

  INSERT INTO central_user (
    id, username, email, display_name, role, status
  ) VALUES (
    admin_user_id,
    'hq_admin',
    'admin@hq.local',
    'HQ Admin',
    'superadmin',
    'active'
  );
END IF;

SELECT id INTO login_admin_id
FROM login
WHERE email = 'corakwok.theonelab@gmail.com';

IF login_admin_id IS NULL THEN
  login_admin_id := gen_nano_id('login');

  INSERT INTO login (
    id, company_code, account_type, email,
    password_hash, mfa_skip, status
  ) VALUES (
    login_admin_id,
    'HQ',
    'central_admin',
    'corakwok.theonelab@gmail.com',
    crypt('password', gen_salt('bf')),
    false,
    'active'
  );
END IF;

UPDATE central_user
SET login_id = login_admin_id
WHERE id = admin_user_id;

-- ============================================================
-- 3. TENANT REGISTRY: ONE
-- ============================================================

-- Create central_user for norton.yuen
SELECT id INTO admin_user_id
FROM central_user
WHERE email = 'norton.yuen@theonelab.co';

IF admin_user_id IS NULL THEN
  admin_user_id := gen_nano_id('central_user');

  INSERT INTO central_user (
    id, username, email, display_name, role, status
  ) VALUES (
    admin_user_id,
    'norton.yuen',
    'norton.yuen@theonelab.co',
    'Norton Yuen',
    'tenant_admin',
    'active'
  );
END IF;

SELECT id INTO login_admin_id
FROM login
WHERE email = 'norton.yuen@theonelab.co';

IF login_admin_id IS NULL THEN
  login_admin_id := gen_nano_id('login');

  INSERT INTO login (
    id, company_code, account_type, email,
    password_hash, mfa_skip, status
  ) VALUES (
    login_admin_id,
    'ONE',
    'tenant_admin',
    'norton.yuen@theonelab.co',
    crypt('90038978', gen_salt('bf')),
    true,
    'active'
  );
END IF;

UPDATE central_user
SET login_id = login_admin_id
WHERE id = admin_user_id;

-- Register ONE tenant
INSERT INTO tenant_registry (
  id, company_code, company_legal_name, plan, max_accounts, subscription_years,
  storage_quota_gb, enabled_modules, db_architecture, db_ownership,
  db_name, db_host, db_user, db_password, status,
  provisioned_at, created_by, created_at, updated_at, is_deleted
)
SELECT
  gen_nano_id('tenant_registry'), 'ONE', 'TheOne Lab Limited', 'enterprise', 10, 1,
  100, '{}', 'standard', 'provider',
  'tenant_b_db', 'tenant_b_db', 'postgres', 'postgres', 'active',
  now(), admin_user_id, now(), now(), false
WHERE NOT EXISTS (SELECT 1 FROM tenant_registry WHERE company_code = 'ONE');

-- License for ONE
INSERT INTO tenant_license (
  id, tenant_id, max_users, modules, expires_at, issued_at, status,
  created_at, updated_at, created_by, is_deleted
)
SELECT
  gen_nano_id('tenant_license'),
  tr.id, 200, '["lims", "document"]',
  now() + INTERVAL '1 year', now(), 'active',
  now(), now(), admin_user_id, false
FROM tenant_registry tr
WHERE tr.company_code = 'ONE'
  AND NOT EXISTS (SELECT 1 FROM tenant_license tl WHERE tl.tenant_id = tr.id);

-- Schema migration for ONE
INSERT INTO tenant_schema_migration (
  id, tenant_id, company_code, migration_name, status,
  applied_at, notes, created_at, updated_at, created_by, is_deleted
)
SELECT
  gen_nano_id('tenant_schema_migration'),
  tr.id, 'ONE', 'init_v1.0.0', 'applied',
  now(), 'Initial tenant schema creation',
  now(), now(), admin_user_id, false
FROM tenant_registry tr
WHERE tr.company_code = 'ONE'
  AND NOT EXISTS (SELECT 1 FROM tenant_schema_migration tsm WHERE tsm.tenant_id = tr.id);


  -- ============================================================
  -- 3. TENANT REGISTRY: ECTEST
  -- ============================================================
  -- ============================================================
-- TENANT ADMIN (ECTEST)
-- ============================================================
SELECT id INTO admin_user_id
FROM central_user
WHERE email = 'corakwok.ectest@gmail.com';

IF admin_user_id IS NULL THEN
  admin_user_id := gen_nano_id('central_user');

  INSERT INTO central_user (
    id, username, email, display_name, role, status
  ) VALUES (
    admin_user_id,
    'ectest_admin',
    'corakwok.ectest@gmail.com',
    'ECTEST Admin',
    'tenant_admin',
    'active'
  );
END IF;

SELECT id INTO login_admin_id
FROM login
WHERE email = 'corakwok.ectest@gmail.com';

IF login_admin_id IS NULL THEN
  login_admin_id := gen_nano_id('login');

  INSERT INTO login (
    id, company_code, account_type, email,
    password_hash, mfa_skip, status
  ) VALUES (
    login_admin_id,
    'ECTEST',
    'tenant_admin',
    'corakwok.ectest@gmail.com',
    crypt('password', gen_salt('bf')),
    false,
    'active'
  );
END IF;

UPDATE central_user
SET login_id = login_admin_id
WHERE id = admin_user_id;

-- ============================================================
-- TENANT USER (ECTEST)
-- ============================================================
SELECT id INTO admin_user_id
FROM central_user
WHERE email = 'cora.kwok@gmail.com';

IF admin_user_id IS NULL THEN
  admin_user_id := gen_nano_id('central_user');

  INSERT INTO central_user (
    id, username, email, display_name, role, status
  ) VALUES (
    admin_user_id,
    'ectest_user',
    'cora.kwok@gmail.com',
    'ECTEST User',
    'tenant_user',
    'active'
  );
END IF;

SELECT id INTO login_user_id
FROM login
WHERE email = 'cora.kwok@gmail.com';

IF login_user_id IS NULL THEN
  login_user_id := gen_nano_id('login');

  INSERT INTO login (
    id, company_code, account_type, email,
    password_hash, status
  ) VALUES (
    login_user_id,
    'ECTEST',
    'tenant_user',
    'cora.kwok@gmail.com',
    crypt('password', gen_salt('bf')),
    'active'
  );
END IF;

UPDATE central_user
SET login_id = login_user_id
WHERE id = admin_user_id;

-- ============================================================
-- TENANT REGISTRY ENTRY  (ECTEST)
-- ============================================================
IF NOT EXISTS (
  SELECT 1 FROM tenant_registry WHERE company_code = 'ECTEST'
) THEN
  INSERT INTO tenant_registry (
    id,
    company_code,
    company_legal_name,
    plan,
    subscription_years,
    storage_quota_gb,
    db_name,
    db_host,
    db_user,
    db_password,
    status,
    provisioned_at,
    created_by
  ) VALUES (
    gen_nano_id('tenant_registry'),
    'ECTEST',
    'EC Test Company Limited',
    'enterprise',
    1,
    100,
    'tenant_a_db',
    'tenant_a_db',
    'postgres',
    'postgres',
    'active',
    now(),
    system_user_id
  );
END IF;


  -- ============================================================
  -- 4. TENANT DB PROVISION (NEW TABLE)
  -- ============================================================
 SELECT id INTO tenant_ectest_id
FROM tenant_registry
WHERE company_code = 'ECTEST'
  AND is_deleted = FALSE;

IF tenant_ectest_id IS NULL THEN
  RAISE EXCEPTION 'Tenant ECTEST not found after tenant_registry insert';
END IF;
 
 
 
  IF NOT EXISTS (
    SELECT 1 FROM tenant_db_provision
    WHERE tenant_id = tenant_ectest_id
  ) THEN
      INSERT INTO tenant_db_provision (
      tenant_id,
      company_code,
      db_name,
      db_host,
      provision_method,
      status,
      started_at,
      completed_at,
      executed_by,
      created_by,
      created_at
    ) VALUES (
      tenant_ectest_id,
      'ECTEST',
      'tenant_a_db',
      'tenant_a_db',
      'automated',
      'ready',
      now(),
      now(),
      system_user_id,
      system_user_id,
      now()
    );
  END IF;

  -- ============================================================
  -- 5. TENANT ADMIN (CENTRAL USER + LOGIN)
  -- ============================================================
  SELECT id INTO admin_user_id
  FROM central_user
  WHERE username = 'ectest_admin';

  IF admin_user_id IS NULL THEN
    admin_user_id := gen_nano_id('central_user');
    INSERT INTO central_user (
      id, username, email, display_name, role, status, created_at
    ) VALUES (
      admin_user_id,
      'ectest_admin',
      'corakwok.theonelab@gmail.com',
      'ECTEST Admin',
      'admin',
      'active',
      now()
    );
  END IF;

  SELECT id INTO login_admin_id
  FROM login
  WHERE email = 'corakwok.theonelab@gmail.com';

  IF login_admin_id IS NULL THEN
    login_admin_id := gen_nano_id('login');
    INSERT INTO login (
      id, company_code, account_type, email, password_hash, status
    ) VALUES (
      login_admin_id,
      'ECTEST',
      'tenant_admin',
      'corakwok.theonelab@gmail.com',
      crypt('password', gen_salt('bf')),
      'active'
    );
  END IF;

  UPDATE central_user
  SET login_id = login_admin_id
  WHERE id = admin_user_id
    AND login_id IS NULL;

  -- ============================================================
  -- 6. TENANT USER APPROVAL REQUEST (NEW TABLE)
  -- ============================================================
  IF NOT EXISTS (
    SELECT 1 FROM tenant_user_approval_request
    WHERE tenant_id = tenant_ectest_id
      AND status = 'pending'
  ) THEN
    INSERT INTO tenant_user_approval_request (
      tenant_id,
      company_code,
      tenant_user_id,
      requested_by,
      payload,
      status,
      created_by,
      created_at
    ) VALUES (
      tenant_ectest_id,
      'ECTEST',
      'demo-tenant-user-id',
      admin_user_id,
      jsonb_build_object(
        'email','demo.user@ectest.local',
        'role','tenant_user'
      ),
      'pending',
      admin_user_id,
      now()
    );
  END IF;

  -- ============================================================
  -- 7. TENANT LICENSE
  -- ============================================================
  IF NOT EXISTS (
    SELECT 1 FROM tenant_license
    WHERE tenant_id = tenant_ectest_id
  ) THEN
    INSERT INTO tenant_license (
      tenant_id,
      max_users,
      modules,
      expires_at,
      status,
      created_by,
      created_at
    ) VALUES (
      tenant_ectest_id,
      200,
      '["lims","document"]'::jsonb,
      now() + INTERVAL '365 days',
      'active',
      admin_user_id,
      now()
    );
  END IF;

  -- ============================================================
  -- 8. TENANT SCHEMA MIGRATION BASELINE
  -- ============================================================
  IF NOT EXISTS (
    SELECT 1 FROM tenant_schema_migration
    WHERE tenant_id = tenant_ectest_id
      AND migration_name = 'init_v1.0.0'
  ) THEN
    INSERT INTO tenant_schema_migration (
      tenant_id,
      company_code,
      migration_name,
      notes,
      created_by,
      created_at
    ) VALUES (
      tenant_ectest_id,
      'ECTEST',
      'init_v1.0.0',
      'Initial tenant schema creation',
      system_user_id,
      now()
    );
  END IF;

  -- ============================================================
  -- 9. CENTRAL AUDIT LOG (DEMO)
  -- ============================================================
  INSERT INTO central_audit_logs (
    tenant_id,
    event_type,
    summary,
    metadata,
    created_by,
    created_at
  ) VALUES (
    tenant_ectest_id,
    'SYSTEM',
    'Provisioned tenant database',
    jsonb_build_object('db','tenant_a_db'),
    system_user_id,
    now()
  );

  RAISE NOTICE '✅ central_db seeded successfully (CLEAN + REPEATABLE)';
END $$;

DO $$
DECLARE
  actor_id VARCHAR(100);
  v_service_id VARCHAR(100);
BEGIN
  SELECT id INTO actor_id
  FROM central_user
  WHERE username = 'system'
  ORDER BY created_at ASC
  LIMIT 1;

  IF actor_id IS NULL THEN
    SELECT id INTO actor_id
    FROM central_user
    ORDER BY created_at ASC
    LIMIT 1;
  END IF;

  INSERT INTO os_service_registry (
    service_key, app_id, kind, launch_url, icon_url, auth_mode, sort_order,
    requires_central_admin, allowed_account_types, allowed_display_role_keys,
    allowed_company_codes, allowed_tenant_role_names, search_keywords, is_enabled,
    created_by, updated_by
  ) VALUES (
    NULL, 'clients', 'legacy', 'services/clients/index.html', 'services/clients/icon.png', 'none', 10,
    FALSE, '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, TRUE,
    actor_id, actor_id
  )
  ON CONFLICT (app_id) DO UPDATE SET
    launch_url = EXCLUDED.launch_url,
    icon_url = EXCLUDED.icon_url,
    auth_mode = EXCLUDED.auth_mode,
    sort_order = EXCLUDED.sort_order,
    requires_central_admin = EXCLUDED.requires_central_admin,
    allowed_account_types = EXCLUDED.allowed_account_types,
    allowed_display_role_keys = EXCLUDED.allowed_display_role_keys,
    allowed_company_codes = EXCLUDED.allowed_company_codes,
    allowed_tenant_role_names = EXCLUDED.allowed_tenant_role_names,
    search_keywords = EXCLUDED.search_keywords,
    is_enabled = EXCLUDED.is_enabled,
    updated_by = actor_id,
    updated_at = now(),
    deleted_at = NULL,
    is_deleted = FALSE
  RETURNING id INTO v_service_id;

  INSERT INTO os_service_i18n (
    service_id, locale, title, badge, description, search_keywords,
    created_by, updated_by, is_deleted
  ) VALUES
    (v_service_id, 'zh-Hant', '客戶管理', 'Clients', '客戶清單與入口總覽', '["客戶","clients","customer"]'::jsonb, actor_id, actor_id, FALSE),
    (v_service_id, 'en', 'Clients', 'Clients', 'Client workspace launcher', '["clients","customer"]'::jsonb, actor_id, actor_id, FALSE)
  ON CONFLICT (service_id, locale, is_deleted) DO UPDATE SET
    title = EXCLUDED.title,
    badge = EXCLUDED.badge,
    description = EXCLUDED.description,
    search_keywords = EXCLUDED.search_keywords,
    updated_by = actor_id,
    updated_at = now(),
    deleted_at = NULL;

  INSERT INTO os_service_registry (
    service_key, app_id, kind, launch_url, icon_url, auth_mode, sort_order,
    requires_central_admin, allowed_account_types, allowed_display_role_keys,
    allowed_company_codes, allowed_tenant_role_names, search_keywords, is_enabled,
    created_by, updated_by
  ) VALUES (
    'consultancy-portal', 'cra-consultancy-portal', 'micro', 'http://{hostname}:41006/index.html', 'http://{hostname}:41006/frontend/CRA-Consult-icon.png', 'sso-session-ticket', 105,
    FALSE, '["tenant_admin","tenant_user","central_admin"]'::jsonb, '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, '["cra","consultancy","portal"]'::jsonb, TRUE,
    actor_id, actor_id
  )
  ON CONFLICT (app_id) DO UPDATE SET
    service_key = EXCLUDED.service_key,
    launch_url = EXCLUDED.launch_url,
    icon_url = EXCLUDED.icon_url,
    auth_mode = EXCLUDED.auth_mode,
    sort_order = EXCLUDED.sort_order,
    allowed_account_types = EXCLUDED.allowed_account_types,
    allowed_display_role_keys = EXCLUDED.allowed_display_role_keys,
    allowed_company_codes = EXCLUDED.allowed_company_codes,
    allowed_tenant_role_names = EXCLUDED.allowed_tenant_role_names,
    search_keywords = EXCLUDED.search_keywords,
    updated_by = actor_id,
    updated_at = now(),
    deleted_at = NULL,
    is_deleted = FALSE
  RETURNING id INTO v_service_id;

  INSERT INTO os_service_i18n (
    service_id, locale, title, badge, description, search_keywords,
    created_by, updated_by, is_deleted
  ) VALUES
    (v_service_id, 'zh-Hant', 'CRA 顧問服務', 'Consultancy', 'CRA 顧問服務入口', '["cra","顧問","合規"]'::jsonb, actor_id, actor_id, FALSE),
    (v_service_id, 'en', 'CRA Consultancy Portal', 'Consultancy', 'CRA consulting service portal', '["cra","consultancy","portal"]'::jsonb, actor_id, actor_id, FALSE)
  ON CONFLICT (service_id, locale, is_deleted) DO UPDATE SET
    title = EXCLUDED.title,
    badge = EXCLUDED.badge,
    description = EXCLUDED.description,
    search_keywords = EXCLUDED.search_keywords,
    updated_by = actor_id,
    updated_at = now(),
    deleted_at = NULL;

  INSERT INTO os_service_registry (
    service_key, app_id, kind, launch_url, icon_url, auth_mode, sort_order,
    requires_central_admin, allowed_account_types, allowed_display_role_keys,
    allowed_company_codes, allowed_tenant_role_names, search_keywords, is_enabled,
    created_by, updated_by
  ) VALUES (
    'consultancy-portal', 'cra-consultancy-client', 'micro', 'http://{hostname}:41016/index.html', 'http://{hostname}:41016/frontend/CRA-Client-icon.png', 'sso-session-ticket', 106,
    FALSE, '["tenant_client"]'::jsonb, '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, '["cra","client","progress"]'::jsonb, TRUE,
    actor_id, actor_id
  )
  ON CONFLICT (app_id) DO UPDATE SET
    service_key = EXCLUDED.service_key,
    launch_url = EXCLUDED.launch_url,
    icon_url = EXCLUDED.icon_url,
    auth_mode = EXCLUDED.auth_mode,
    sort_order = EXCLUDED.sort_order,
    allowed_account_types = EXCLUDED.allowed_account_types,
    allowed_display_role_keys = EXCLUDED.allowed_display_role_keys,
    allowed_company_codes = EXCLUDED.allowed_company_codes,
    allowed_tenant_role_names = EXCLUDED.allowed_tenant_role_names,
    search_keywords = EXCLUDED.search_keywords,
    updated_by = actor_id,
    updated_at = now(),
    deleted_at = NULL,
    is_deleted = FALSE
  RETURNING id INTO v_service_id;

  INSERT INTO os_service_i18n (
    service_id, locale, title, badge, description, search_keywords,
    created_by, updated_by, is_deleted
  ) VALUES
    (v_service_id, 'zh-Hant', 'CRA 客戶進度', 'Client', 'CRA 客戶只讀進度入口', '["cra","客戶","進度"]'::jsonb, actor_id, actor_id, FALSE),
    (v_service_id, 'en', 'CRA Client Progress', 'Client', 'Read-only CRA customer progress portal', '["cra","client","progress"]'::jsonb, actor_id, actor_id, FALSE)
  ON CONFLICT (service_id, locale, is_deleted) DO UPDATE SET
    title = EXCLUDED.title,
    badge = EXCLUDED.badge,
    description = EXCLUDED.description,
    search_keywords = EXCLUDED.search_keywords,
    updated_by = actor_id,
    updated_at = now(),
    deleted_at = NULL;

  INSERT INTO os_service_registry (
    service_key, app_id, kind, launch_url, icon_url, auth_mode, sort_order,
    requires_central_admin, allowed_account_types, allowed_display_role_keys,
    allowed_company_codes, allowed_tenant_role_names, search_keywords, is_enabled,
    created_by, updated_by
  ) VALUES (
    'admin-user-management', 'services', 'micro', 'http://{hostname}:41004/os-services.html', 'services/services/icon.png', 'sso-session-ticket', 20,
    TRUE, '["central_admin"]'::jsonb, '["system_admin"]'::jsonb, '["ADMIN"]'::jsonb, '[]'::jsonb, '["service","installation","marketplace","install","服務","安裝"]'::jsonb, TRUE,
    actor_id, actor_id
  )
  ON CONFLICT (app_id) DO UPDATE SET
    service_key = EXCLUDED.service_key,
    launch_url = EXCLUDED.launch_url,
    icon_url = EXCLUDED.icon_url,
    auth_mode = EXCLUDED.auth_mode,
    sort_order = EXCLUDED.sort_order,
    requires_central_admin = EXCLUDED.requires_central_admin,
    allowed_account_types = EXCLUDED.allowed_account_types,
    allowed_display_role_keys = EXCLUDED.allowed_display_role_keys,
    allowed_company_codes = EXCLUDED.allowed_company_codes,
    search_keywords = EXCLUDED.search_keywords,
    updated_by = actor_id,
    updated_at = now(),
    deleted_at = NULL,
    is_deleted = FALSE
  RETURNING id INTO v_service_id;

  INSERT INTO os_service_i18n (
    service_id, locale, title, badge, description, search_keywords,
    created_by, updated_by, is_deleted
  ) VALUES
    (v_service_id, 'zh-Hant', '服務安裝', 'Install', '服務入口、上架與安裝工作區', '["服務安裝","安裝","marketplace","service installation"]'::jsonb, actor_id, actor_id, FALSE),
    (v_service_id, 'en', 'Service Installation', 'Install', 'Service installation and OS entry workspace', '["service installation","install","marketplace"]'::jsonb, actor_id, actor_id, FALSE)
  ON CONFLICT (service_id, locale, is_deleted) DO UPDATE SET
    title = EXCLUDED.title,
    badge = EXCLUDED.badge,
    description = EXCLUDED.description,
    search_keywords = EXCLUDED.search_keywords,
    updated_by = actor_id,
    updated_at = now(),
    deleted_at = NULL;

  INSERT INTO os_service_registry (
    service_key, app_id, kind, launch_url, icon_url, auth_mode, sort_order,
    requires_central_admin, allowed_account_types, allowed_display_role_keys,
    allowed_company_codes, allowed_tenant_role_names, search_keywords, is_enabled,
    created_by, updated_by
  ) VALUES (
    'tenant-management', 'admin-users', 'micro', 'http://{hostname}:41002/', 'services/users/icon.png', 'sso-session-ticket', 30,
    FALSE, '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, TRUE,
    actor_id, actor_id
  )
  ON CONFLICT (app_id) DO UPDATE SET
    service_key = EXCLUDED.service_key,
    launch_url = EXCLUDED.launch_url,
    icon_url = EXCLUDED.icon_url,
    auth_mode = EXCLUDED.auth_mode,
    sort_order = EXCLUDED.sort_order,
    updated_by = actor_id,
    updated_at = now(),
    deleted_at = NULL,
    is_deleted = FALSE
  RETURNING id INTO v_service_id;

  INSERT INTO os_service_i18n (
    service_id, locale, title, badge, description, search_keywords,
    created_by, updated_by, is_deleted
  ) VALUES
    (v_service_id, 'zh-Hant', '使用者管理', 'Users', '租戶使用者管理', '["使用者","用户","user","users","account"]'::jsonb, actor_id, actor_id, FALSE),
    (v_service_id, 'en', 'Users', 'Users', 'Tenant user management', '["user","users","account"]'::jsonb, actor_id, actor_id, FALSE)
  ON CONFLICT (service_id, locale, is_deleted) DO UPDATE SET
    title = EXCLUDED.title,
    badge = EXCLUDED.badge,
    description = EXCLUDED.description,
    search_keywords = EXCLUDED.search_keywords,
    updated_by = actor_id,
    updated_at = now(),
    deleted_at = NULL;

  INSERT INTO os_service_registry (
    service_key, app_id, kind, launch_url, icon_url, auth_mode, sort_order,
    requires_central_admin, allowed_account_types, allowed_display_role_keys,
    allowed_company_codes, allowed_tenant_role_names, search_keywords, is_enabled,
    created_by, updated_by
  ) VALUES (
    'admin-user-management', 'users', 'micro', 'http://{hostname}:41004/', 'services/admin-users/icon.png', 'sso-session-ticket', 40,
    TRUE, '["central_admin"]'::jsonb, '["system_admin"]'::jsonb, '["ADMIN"]'::jsonb, '[]'::jsonb, '[]'::jsonb, TRUE,
    actor_id, actor_id
  )
  ON CONFLICT (app_id) DO UPDATE SET
    service_key = EXCLUDED.service_key,
    launch_url = EXCLUDED.launch_url,
    icon_url = EXCLUDED.icon_url,
    auth_mode = EXCLUDED.auth_mode,
    sort_order = EXCLUDED.sort_order,
    requires_central_admin = EXCLUDED.requires_central_admin,
    allowed_account_types = EXCLUDED.allowed_account_types,
    allowed_display_role_keys = EXCLUDED.allowed_display_role_keys,
    allowed_company_codes = EXCLUDED.allowed_company_codes,
    updated_by = actor_id,
    updated_at = now(),
    deleted_at = NULL,
    is_deleted = FALSE
  RETURNING id INTO v_service_id;

  INSERT INTO os_service_i18n (
    service_id, locale, title, badge, description, search_keywords,
    created_by, updated_by, is_deleted
  ) VALUES
    (v_service_id, 'zh-Hant', '系統使用者', 'Admin Users', '中央系統使用者管理', '["系統使用者","admin user","admin users"]'::jsonb, actor_id, actor_id, FALSE),
    (v_service_id, 'en', 'Admin Users', 'Admin Users', 'Central system user management', '["admin user","admin users"]'::jsonb, actor_id, actor_id, FALSE)
  ON CONFLICT (service_id, locale, is_deleted) DO UPDATE SET
    title = EXCLUDED.title,
    badge = EXCLUDED.badge,
    description = EXCLUDED.description,
    search_keywords = EXCLUDED.search_keywords,
    updated_by = actor_id,
    updated_at = now(),
    deleted_at = NULL;

  INSERT INTO os_service_registry (
    service_key, app_id, kind, launch_url, icon_url, auth_mode, sort_order,
    requires_central_admin, allowed_account_types, allowed_display_role_keys,
    allowed_company_codes, allowed_tenant_role_names, search_keywords, is_enabled,
    created_by, updated_by
  ) VALUES (
    'tenant-management', 'central-admin', 'micro', 'http://{hostname}:41002/central-admin', 'services/settings/icon.png', 'sso-session-ticket', 50,
    TRUE, '["central_admin"]'::jsonb, '["system_admin"]'::jsonb, '["ADMIN"]'::jsonb, '[]'::jsonb, '[]'::jsonb, TRUE,
    actor_id, actor_id
  )
  ON CONFLICT (app_id) DO UPDATE SET
    service_key = EXCLUDED.service_key,
    launch_url = EXCLUDED.launch_url,
    icon_url = EXCLUDED.icon_url,
    auth_mode = EXCLUDED.auth_mode,
    sort_order = EXCLUDED.sort_order,
    requires_central_admin = EXCLUDED.requires_central_admin,
    allowed_account_types = EXCLUDED.allowed_account_types,
    allowed_display_role_keys = EXCLUDED.allowed_display_role_keys,
    allowed_company_codes = EXCLUDED.allowed_company_codes,
    updated_by = actor_id,
    updated_at = now(),
    deleted_at = NULL,
    is_deleted = FALSE
  RETURNING id INTO v_service_id;

  INSERT INTO os_service_i18n (
    service_id, locale, title, badge, description, search_keywords,
    created_by, updated_by, is_deleted
  ) VALUES
    (v_service_id, 'zh-Hant', '中央管理', 'System Admin', '中央管理與系統控制台', '["中央","系統管理","admin","central"]'::jsonb, actor_id, actor_id, FALSE),
    (v_service_id, 'en', 'Central Admin', 'System Admin', 'Central administration workspace', '["central","admin","system admin"]'::jsonb, actor_id, actor_id, FALSE)
  ON CONFLICT (service_id, locale, is_deleted) DO UPDATE SET
    title = EXCLUDED.title,
    badge = EXCLUDED.badge,
    description = EXCLUDED.description,
    search_keywords = EXCLUDED.search_keywords,
    updated_by = actor_id,
    updated_at = now(),
    deleted_at = NULL;

  INSERT INTO os_service_registry (
    service_key, app_id, kind, launch_url, icon_url, auth_mode, sort_order,
    requires_central_admin, allowed_account_types, allowed_display_role_keys,
    allowed_company_codes, allowed_tenant_role_names, search_keywords, is_enabled,
    created_by, updated_by
  ) VALUES (
    'system-monitor', 'system-monitor', 'micro', 'http://{hostname}:41003/', 'services/settings/icon.png', 'sso-session-ticket', 60,
    TRUE, '["central_admin"]'::jsonb, '["system_admin"]'::jsonb, '["ADMIN"]'::jsonb, '[]'::jsonb, '[]'::jsonb, TRUE,
    actor_id, actor_id
  )
  ON CONFLICT (app_id) DO UPDATE SET
    service_key = EXCLUDED.service_key,
    launch_url = EXCLUDED.launch_url,
    icon_url = EXCLUDED.icon_url,
    auth_mode = EXCLUDED.auth_mode,
    sort_order = EXCLUDED.sort_order,
    requires_central_admin = EXCLUDED.requires_central_admin,
    allowed_account_types = EXCLUDED.allowed_account_types,
    allowed_display_role_keys = EXCLUDED.allowed_display_role_keys,
    allowed_company_codes = EXCLUDED.allowed_company_codes,
    updated_by = actor_id,
    updated_at = now(),
    deleted_at = NULL,
    is_deleted = FALSE
  RETURNING id INTO v_service_id;

  INSERT INTO os_service_i18n (
    service_id, locale, title, badge, description, search_keywords,
    created_by, updated_by, is_deleted
  ) VALUES
    (v_service_id, 'zh-Hant', '系統監控', 'Health Monitor', '系統健康監控', '["監控","健康","monitor","health","topology"]'::jsonb, actor_id, actor_id, FALSE),
    (v_service_id, 'en', 'System Monitor', 'Health Monitor', 'System health monitoring', '["monitor","health","topology"]'::jsonb, actor_id, actor_id, FALSE)
  ON CONFLICT (service_id, locale, is_deleted) DO UPDATE SET
    title = EXCLUDED.title,
    badge = EXCLUDED.badge,
    description = EXCLUDED.description,
    search_keywords = EXCLUDED.search_keywords,
    updated_by = actor_id,
    updated_at = now(),
    deleted_at = NULL;

  INSERT INTO os_service_registry (
    service_key, app_id, kind, launch_url, icon_url, auth_mode, sort_order,
    requires_central_admin, allowed_account_types, allowed_display_role_keys,
    allowed_company_codes, allowed_tenant_role_names, search_keywords, is_enabled,
    created_by, updated_by
  ) VALUES (
    NULL, 'settings', 'legacy', 'services/settings/index.html', 'services/settings/icon.png', 'none', 70,
    FALSE, '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, TRUE,
    actor_id, actor_id
  )
  ON CONFLICT (app_id) DO UPDATE SET
    launch_url = EXCLUDED.launch_url,
    icon_url = EXCLUDED.icon_url,
    auth_mode = EXCLUDED.auth_mode,
    sort_order = EXCLUDED.sort_order,
    updated_by = actor_id,
    updated_at = now(),
    deleted_at = NULL,
    is_deleted = FALSE
  RETURNING id INTO v_service_id;

  INSERT INTO os_service_i18n (
    service_id, locale, title, badge, description, search_keywords,
    created_by, updated_by, is_deleted
  ) VALUES
    (v_service_id, 'zh-Hant', '系統設定', 'Settings', '桌面與系統設定', '["系統","設定","settings","security","display"]'::jsonb, actor_id, actor_id, FALSE),
    (v_service_id, 'en', 'Settings', 'Settings', 'Desktop and system settings', '["settings","security","display"]'::jsonb, actor_id, actor_id, FALSE)
  ON CONFLICT (service_id, locale, is_deleted) DO UPDATE SET
    title = EXCLUDED.title,
    badge = EXCLUDED.badge,
    description = EXCLUDED.description,
    search_keywords = EXCLUDED.search_keywords,
    updated_by = actor_id,
    updated_at = now(),
    deleted_at = NULL;

  INSERT INTO os_service_registry (
    service_key, app_id, kind, launch_url, icon_url, auth_mode, sort_order,
    requires_central_admin, allowed_account_types, allowed_display_role_keys,
    allowed_company_codes, allowed_tenant_role_names, search_keywords, is_enabled,
    created_by, updated_by
  ) VALUES (
    NULL, 'LIMS', 'legacy', 'https://lims.cybersecurity.theonelab.co/', 'services/lims15/icon.png', 'none', 80,
    FALSE, '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, TRUE,
    actor_id, actor_id
  )
  ON CONFLICT (app_id) DO UPDATE SET
    launch_url = EXCLUDED.launch_url,
    icon_url = EXCLUDED.icon_url,
    auth_mode = EXCLUDED.auth_mode,
    sort_order = EXCLUDED.sort_order,
    updated_by = actor_id,
    updated_at = now(),
    deleted_at = NULL,
    is_deleted = FALSE
  RETURNING id INTO v_service_id;

  INSERT INTO os_service_i18n (
    service_id, locale, title, badge, description, search_keywords,
    created_by, updated_by, is_deleted
  ) VALUES
    (v_service_id, 'zh-Hant', '項目管理', 'LIMS', 'LIMS 1.5 外部系統入口', '["項目管理","lims"]'::jsonb, actor_id, actor_id, FALSE),
    (v_service_id, 'en', 'LIMS 1.5', 'LIMS', 'Legacy LIMS launcher', '["lims"]'::jsonb, actor_id, actor_id, FALSE)
  ON CONFLICT (service_id, locale, is_deleted) DO UPDATE SET
    title = EXCLUDED.title,
    badge = EXCLUDED.badge,
    description = EXCLUDED.description,
    search_keywords = EXCLUDED.search_keywords,
    updated_by = actor_id,
    updated_at = now(),
    deleted_at = NULL;

  INSERT INTO os_service_registry (
    service_key, app_id, kind, launch_url, icon_url, auth_mode, sort_order,
    requires_central_admin, allowed_account_types, allowed_display_role_keys,
    allowed_company_codes, allowed_tenant_role_names, search_keywords, is_enabled,
    created_by, updated_by
  ) VALUES (
    NULL, 'DailyReport', 'legacy', 'https://daily-report.theonelab.co/', 'services/dailyReport/icon.png', 'none', 90,
    FALSE, '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, TRUE,
    actor_id, actor_id
  )
  ON CONFLICT (app_id) DO UPDATE SET
    launch_url = EXCLUDED.launch_url,
    icon_url = EXCLUDED.icon_url,
    auth_mode = EXCLUDED.auth_mode,
    sort_order = EXCLUDED.sort_order,
    updated_by = actor_id,
    updated_at = now(),
    deleted_at = NULL,
    is_deleted = FALSE
  RETURNING id INTO v_service_id;

  INSERT INTO os_service_i18n (
    service_id, locale, title, badge, description, search_keywords,
    created_by, updated_by, is_deleted
  ) VALUES
    (v_service_id, 'zh-Hant', '日報', 'DailyReport', '日報系統入口', '["日報","daily report"]'::jsonb, actor_id, actor_id, FALSE),
    (v_service_id, 'en', 'Daily Report', 'DailyReport', 'Daily reporting workspace', '["daily report"]'::jsonb, actor_id, actor_id, FALSE)
  ON CONFLICT (service_id, locale, is_deleted) DO UPDATE SET
    title = EXCLUDED.title,
    badge = EXCLUDED.badge,
    description = EXCLUDED.description,
    search_keywords = EXCLUDED.search_keywords,
    updated_by = actor_id,
    updated_at = now(),
    deleted_at = NULL;

  INSERT INTO os_service_registry (
    service_key, app_id, kind, launch_url, icon_url, auth_mode, sort_order,
    requires_central_admin, allowed_account_types, allowed_display_role_keys,
    allowed_company_codes, allowed_tenant_role_names, search_keywords, is_enabled,
    created_by, updated_by
  ) VALUES (
    'cra-reporting', 'cra-reporting', 'micro', 'http://{hostname}:41005/', 'http://{hostname}:40000/services/cra-reporting/icon-v2.png', 'sso-session-ticket', 100,
    FALSE, '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, TRUE,
    actor_id, actor_id
  )
  ON CONFLICT (app_id) DO UPDATE SET
    service_key = EXCLUDED.service_key,
    launch_url = EXCLUDED.launch_url,
    icon_url = EXCLUDED.icon_url,
    auth_mode = EXCLUDED.auth_mode,
    sort_order = EXCLUDED.sort_order,
    updated_by = actor_id,
    updated_at = now(),
    deleted_at = NULL,
    is_deleted = FALSE
  RETURNING id INTO v_service_id;

  INSERT INTO os_service_i18n (
    service_id, locale, title, badge, description, search_keywords,
    created_by, updated_by, is_deleted
  ) VALUES
    (v_service_id, 'zh-Hant', 'CRA 通報中心', 'CRA', 'CRA Reporting 微服務', '["cra","cra reporting","通報"]'::jsonb, actor_id, actor_id, FALSE),
    (v_service_id, 'en', 'CRA Reporting', 'CRA', 'CRA Reporting microservice', '["cra","cra reporting"]'::jsonb, actor_id, actor_id, FALSE)
  ON CONFLICT (service_id, locale, is_deleted) DO UPDATE SET
    title = EXCLUDED.title,
    badge = EXCLUDED.badge,
    description = EXCLUDED.description,
    search_keywords = EXCLUDED.search_keywords,
    updated_by = actor_id,
    updated_at = now(),
    deleted_at = NULL;

  INSERT INTO os_service_registry (
    service_key, app_id, kind, launch_url, icon_url, auth_mode, sort_order,
    requires_central_admin, allowed_account_types, allowed_display_role_keys,
    allowed_company_codes, allowed_tenant_role_names, search_keywords, is_enabled,
    created_by, updated_by
  ) VALUES (
    NULL, 'PMSOperationPulse', 'legacy', 'http://127.0.0.1:5500/services/analytics/ops-pulse.html', 'services/dailyReport/icon.png', 'none', 110,
    FALSE, '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, TRUE,
    actor_id, actor_id
  )
  ON CONFLICT (app_id) DO UPDATE SET
    launch_url = EXCLUDED.launch_url,
    icon_url = EXCLUDED.icon_url,
    auth_mode = EXCLUDED.auth_mode,
    sort_order = EXCLUDED.sort_order,
    updated_by = actor_id,
    updated_at = now(),
    deleted_at = NULL,
    is_deleted = FALSE
  RETURNING id INTO v_service_id;

  INSERT INTO os_service_i18n (
    service_id, locale, title, badge, description, search_keywords,
    created_by, updated_by, is_deleted
  ) VALUES
    (v_service_id, 'zh-Hant', '案件圖表', 'OperationPulse', 'Operation Pulse 圖表頁', '["案件圖表","operation pulse"]'::jsonb, actor_id, actor_id, FALSE),
    (v_service_id, 'en', 'OperationPulse', 'OperationPulse', 'Operation pulse analytics page', '["operation pulse","operationpulse"]'::jsonb, actor_id, actor_id, FALSE)
  ON CONFLICT (service_id, locale, is_deleted) DO UPDATE SET
    title = EXCLUDED.title,
    badge = EXCLUDED.badge,
    description = EXCLUDED.description,
    search_keywords = EXCLUDED.search_keywords,
    updated_by = actor_id,
    updated_at = now(),
    deleted_at = NULL;

  INSERT INTO os_service_registry (
    service_key, app_id, kind, launch_url, icon_url, auth_mode, sort_order,
    requires_central_admin, allowed_account_types, allowed_display_role_keys,
    allowed_company_codes, allowed_tenant_role_names, search_keywords, is_enabled,
    created_by, updated_by
  ) VALUES (
    NULL, 'ui-playground', 'legacy', 'services/ui-playground/index.html', 'services/ui-playground/icon.png', 'none', 120,
    FALSE, '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, TRUE,
    actor_id, actor_id
  )
  ON CONFLICT (app_id) DO UPDATE SET
    launch_url = EXCLUDED.launch_url,
    icon_url = EXCLUDED.icon_url,
    auth_mode = EXCLUDED.auth_mode,
    sort_order = EXCLUDED.sort_order,
    updated_by = actor_id,
    updated_at = now(),
    deleted_at = NULL,
    is_deleted = FALSE
  RETURNING id INTO v_service_id;

  INSERT INTO os_service_i18n (
    service_id, locale, title, badge, description, search_keywords,
    created_by, updated_by, is_deleted
  ) VALUES
    (v_service_id, 'zh-Hant', '按鈕設計', 'UIPlayground', 'UI Playground', '["按鈕設計","ui playground"]'::jsonb, actor_id, actor_id, FALSE),
    (v_service_id, 'en', 'UI Playground', 'UIPlayground', 'UI playground sandbox', '["ui playground"]'::jsonb, actor_id, actor_id, FALSE)
  ON CONFLICT (service_id, locale, is_deleted) DO UPDATE SET
    title = EXCLUDED.title,
    badge = EXCLUDED.badge,
    description = EXCLUDED.description,
    search_keywords = EXCLUDED.search_keywords,
    updated_by = actor_id,
    updated_at = now(),
    deleted_at = NULL;
END $$;
