-- =========================================================
-- ENUMS
-- =========================================================

DO $$
BEGIN

CREATE TYPE request_source_enum AS ENUM (
  'manual',
  'excel_import',
  'api',
  'sync'
);

EXCEPTION
WHEN duplicate_object THEN NULL;

END
$$;

DO $$
BEGIN

CREATE TYPE tenant_user_request_status_enum AS ENUM (
  'pending',
  'approved',
  'rejected'
);

EXCEPTION
WHEN duplicate_object THEN NULL;

END
$$;


-- =========================================================
-- TABLE
-- =========================================================

CREATE TABLE IF NOT EXISTS tenant_user_request (

  id varchar(100) PRIMARY KEY,

  tenant_code varchar(50) NOT NULL,

  email varchar(255) NOT NULL,

  full_name varchar(255) NOT NULL,

  phone_number varchar(50),

  personal_id varchar(100),

  department_id varchar(100),

  role_ids jsonb,

  permission_codes jsonb,

  status tenant_user_request_status_enum NOT NULL DEFAULT 'pending',

  request_source request_source_enum NOT NULL DEFAULT 'manual',

  submitted_by varchar(100),

  reviewed_by varchar(100),

  reviewed_at timestamptz,

  rejection_reason text,

  -- Audit fields

  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  deleted_at TIMESTAMPTZ,

  created_by varchar(100),

  updated_by varchar(100),

  deleted_by varchar(100),

  is_deleted boolean NOT NULL DEFAULT FALSE
);


-- =========================================================
-- INDEXES
-- =========================================================

CREATE INDEX IF NOT EXISTS idx_user_request_status
ON tenant_user_request (status);

CREATE INDEX IF NOT EXISTS idx_user_request_source
ON tenant_user_request (request_source);

CREATE INDEX IF NOT EXISTS idx_user_request_tenant
ON tenant_user_request (tenant_code);

CREATE UNIQUE INDEX IF NOT EXISTS idx_user_request_tenant_email_pending
ON tenant_user_request (tenant_code, email)
WHERE status = 'pending';
