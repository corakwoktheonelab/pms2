BEGIN;

-- Ensure the tenant-user request enums exist for approval/request workflows.
DO $$
BEGIN
  CREATE TYPE request_source_enum AS ENUM ('manual', 'excel_import', 'api', 'sync');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END
$$;

DO $$
BEGIN
  CREATE TYPE tenant_user_request_status_enum AS ENUM ('pending', 'approved', 'rejected');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END
$$;

-- Backfill the newer request table expected by tenant-management.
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
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz,
  created_by varchar(100),
  updated_by varchar(100),
  deleted_by varchar(100),
  is_deleted boolean NOT NULL DEFAULT false
);

CREATE INDEX IF NOT EXISTS idx_user_request_status
  ON tenant_user_request (status);

CREATE INDEX IF NOT EXISTS idx_user_request_source
  ON tenant_user_request (request_source);

CREATE INDEX IF NOT EXISTS idx_user_request_tenant
  ON tenant_user_request (tenant_code);

CREATE UNIQUE INDEX IF NOT EXISTS idx_user_request_tenant_email_pending
  ON tenant_user_request (tenant_code, email)
  WHERE status = 'pending';

-- Backfill the per-user permission table expected by current activation flows.
CREATE TABLE IF NOT EXISTS user_permission (
  id varchar(100) PRIMARY KEY DEFAULT gen_nano_id('user_permission'),
  personal_id varchar(100) NOT NULL,
  permission_name varchar(100) NOT NULL,
  granted_by varchar(100) NOT NULL DEFAULT 'system',
  granted_at timestamptz NOT NULL DEFAULT now(),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  created_by varchar(100),
  UNIQUE (personal_id, permission_name)
);

CREATE INDEX IF NOT EXISTS idx_user_permission_personal_id
  ON user_permission (personal_id);

CREATE INDEX IF NOT EXISTS idx_user_permission_name
  ON user_permission (permission_name);

CREATE INDEX IF NOT EXISTS idx_user_permission_active
  ON user_permission (is_active);

-- Provide read compatibility for legacy databases that still have tenant_settings.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.tables
    WHERE table_schema = 'public'
      AND table_name = 'tenant_settings'
  ) AND NOT EXISTS (
    SELECT 1
    FROM information_schema.tables
    WHERE table_schema = 'public'
      AND table_name = 'tenant_setting'
  ) THEN
    EXECUTE '
      CREATE VIEW tenant_setting AS
      SELECT
        id,
        company_code,
        max_account_no,
        default_timezone,
        default_locale,
        project_numbering_rule,
        sample_numbering_rule,
        equipment_numbering_rule,
        report_numbering_rule,
        enabled_modules,
        created_at,
        created_by
      FROM tenant_settings
    ';
  END IF;
END
$$;

-- Seed the canonical tenant-management roles and departments without disturbing legacy rows.
INSERT INTO department (id, department_name, status, created_by)
SELECT gen_nano_id('department'), 'Administration', 'active', 'system'
WHERE NOT EXISTS (
  SELECT 1
  FROM department
  WHERE department_name = 'Administration'
);

INSERT INTO department (id, department_name, status, created_by)
SELECT gen_nano_id('department'), 'Laboratory', 'active', 'system'
WHERE NOT EXISTS (
  SELECT 1
  FROM department
  WHERE department_name = 'Laboratory'
);

INSERT INTO role (id, role_name, role_type, status, created_by)
SELECT gen_nano_id('role'), v.role_name, 'system', 'active', 'system'
FROM (
  VALUES
    ('Tenant Admin'),
    ('Project Manager'),
    ('Customer Service Officer'),
    ('Engineer'),
    ('Reviewer')
) AS v(role_name)
WHERE NOT EXISTS (
  SELECT 1
  FROM role r
  WHERE r.role_name = v.role_name
);

COMMIT;
