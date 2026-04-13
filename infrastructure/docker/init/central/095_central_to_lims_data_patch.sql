BEGIN;

-- =========================================
-- 1. 修正 tenant_registry.company_code
-- =========================================

UPDATE tenant_registry
SET company_code = 'ECTEST'
WHERE company_code = 'ADMIN';

UPDATE tenant_registry
SET company_code = 'GDC'
WHERE company_code = 'NHY';

UPDATE login
SET company_code = 'ECTEST'
WHERE company_code = 'ADMIN';

UPDATE login
SET company_code = 'GDC'
WHERE company_code = 'NHY';

COMMIT;

-- ONE 保持不變

BEGIN;
WITH seed_accounts(company_code, email) AS (
  VALUES

    -- ECTEST
    ('ECTEST','ectest.cra.plm@theonelab.co'),
    ('ECTEST','ectest.cra.psirt@theonelab.co'),
    ('ECTEST','ectest.cra.compliance@theonelab.co'),

    -- ONE
    ('ONE','one.cra.plm@theonelab.co'),
    ('ONE','one.cra.psirt@theonelab.co'),
    ('ONE','one.cra.compliance@theonelab.co'),

    -- GDC
    ('GDC','gdc.cra.plm@theonelab.co'),
    ('GDC','gdc.cra.psirt@theonelab.co'),
    ('GDC','gdc.cra.compliance@theonelab.co')
)

-- 🔹 1. UPDATE existing（唔用 updated_at）
UPDATE login l
SET
  password_hash = crypt('CraV085!Temp', gen_salt('bf')),
  status = 'active'
FROM seed_accounts s
WHERE l.company_code = s.company_code
  AND l.email = s.email;

-- 🔹 2. INSERT missing（另一條 statement，要再 copy run）

-- INSERT missing
WITH seed_accounts(company_code, email) AS (
  VALUES
    ('ECTEST','ectest.cra.plm@theonelab.co'),
    ('ECTEST','ectest.cra.psirt@theonelab.co'),
    ('ECTEST','ectest.cra.compliance@theonelab.co'),
    ('ONE','one.cra.plm@theonelab.co'),
    ('ONE','one.cra.psirt@theonelab.co'),
    ('ONE','one.cra.compliance@theonelab.co'),
    ('GDC','gdc.cra.plm@theonelab.co'),
    ('GDC','gdc.cra.psirt@theonelab.co'),
    ('GDC','gdc.cra.compliance@theonelab.co')
)

INSERT INTO login (
  id,
  company_code,
  account_type,
  email,
  password_hash,
  status
)
SELECT
  gen_nano_id('login'),
  s.company_code,
  'tenant_admin',
  s.email,
  crypt('CraV085!Temp', gen_salt('bf')),
  'active'
FROM seed_accounts s
LEFT JOIN login l
  ON l.company_code = s.company_code
 AND l.email = s.email
WHERE l.id IS NULL;




COMMIT;




BEGIN;

-- 0. migration table
CREATE TABLE IF NOT EXISTS tenant_db_migration (
  id VARCHAR(64) PRIMARY KEY,
  migration_name VARCHAR(255) NOT NULL,
  migration_file VARCHAR(255),
  status VARCHAR(50) NOT NULL,
  started_at TIMESTAMP,
  completed_at TIMESTAMP,
  applied_by VARCHAR(100),
  notes TEXT
);

-- 1. guard: already applied -> stop
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM tenant_db_migration
    WHERE migration_name = '095_central_to_lims_data_patch'
      AND status = 'applied'
  ) THEN
    RAISE EXCEPTION 'Migration 095_central_to_lims_data_patch already applied';
  END IF;
END $$;

-- 2. insert running record once
INSERT INTO tenant_db_migration (
  id,
  migration_name,
  migration_file,
  status,
  started_at,
  applied_by,
  notes
)
SELECT
  gen_nano_id('tenant_db_migration'),
  '095_central_to_lims_data_patch',
  '095_central_to_lims_data_patch.sql',
  'running',
  now(),
  'system',
  'Sync missing records from central_data.sql into lims_data.sql; tenant_db_endpoint uses tenant_id as SSOT'
WHERE NOT EXISTS (
  SELECT 1
  FROM tenant_db_migration
  WHERE migration_name = '095_central_to_lims_data_patch'
    AND status = 'running'
);

-- 3. tenant_registry
INSERT INTO tenant_registry (
  id,
  company_code,
  company_legal_name,
  company_local_name,
  primary_domain,
  country_region,
  business_account_number,
  registered_address,
  contact_person_name,
  contact_position,
  contact_phone_number,
  office_phone,
  office_ext,
  mobile_phone,
  contact_email,
  company_website,
  plan,
  max_accounts,
  subscription_years,
  storage_quota_gb,
  enabled_modules,
  db_architecture,
  db_ownership,
  pg_version,
  tenant_seq,
  connection_verified_at,
  status,
  provisioned_at,
  last_health_check,
  last_notified_at,
  created_by,
  created_at,
  updated_by,
  updated_at,
  deleted_by,
  deleted_at,
  is_deleted,
  tenant_db_name
)
SELECT
  gen_nano_id('tenant_registry'),
  src.company_code,
  src.company_legal_name,
  src.company_local_name,
  src.primary_domain,
  src.country_region,
  src.business_account_number,
  src.registered_address,
  src.contact_person_name,
  src.contact_position,
  src.contact_phone_number,
  src.office_phone,
  src.office_ext,
  src.mobile_phone,
  src.contact_email,
  src.company_website,
  src.plan,
  COALESCE(src.max_accounts, 10),
  src.subscription_years,
  src.storage_quota_gb,
  COALESCE(src.enabled_modules, '{}'::jsonb),
  COALESCE(src.db_architecture, 'standard'::db_architecture_enum),
  COALESCE(src.db_ownership, 'provider'::db_ownership_enum),
  src.pg_version,
  src.tenant_seq,
  src.connection_verified_at,
  COALESCE(src.status, 'active'::tenant_status_enum),
  COALESCE(src.provisioned_at, now()),
  src.last_health_check,
  src.last_notified_at,
  src.created_by,
  COALESCE(src.created_at, now()),
  src.updated_by,
  COALESCE(src.updated_at, now()),
  src.deleted_by,
  src.deleted_at,
  COALESCE(src.is_deleted, false),
  COALESCE(src.tenant_db_name, 'tenant_' || src.company_code)
FROM central_db.public.tenant_registry src
LEFT JOIN tenant_registry tgt
  ON tgt.company_code = src.company_code
  AND tgt.deleted_at IS NULL
WHERE tgt.id IS NULL;

SELECT
  gen_nano_id('tenant_license'),
  tr_local.id,
  COALESCE(src.max_users, 100),
  COALESCE(src.modules, '[]'::jsonb),
  src.expires_at,
  COALESCE(src.issued_at, now()),
  COALESCE(src.status, 'active'::tenant_license_status_enum),
  COALESCE(src.created_at, now()),
  COALESCE(src.updated_at, now()),
  src.deleted_at,
  src.created_by,
  src.updated_by,
  src.deleted_by,
  COALESCE(src.is_deleted, false)
FROM central_db.public.tenant_license src
JOIN central_db.public.tenant_registry tr_src
  ON tr_src.id = src.tenant_id
JOIN tenant_registry tr_local
  ON tr_local.company_code = tr_src.company_code
LEFT JOIN tenant_license tgt
  ON tgt.tenant_id = tr_local.id
WHERE tgt.id IS NULL;

-- 5. tenant_db_endpoint
-- source currently keyed by tenant_code; target should store tenant_id as primary join key, keep tenant_code for transition if column still exists
INSERT INTO tenant_db_endpoint (
  tenant_id,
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
  ca_cert_ref,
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
  tr.id,
  src.db_host,
  COALESCE(src.db_port, 5432),
  src.db_name,
  src.db_user,
  src.db_password,
  COALESCE(src.credential_ref, 'inline_encrypted'),
  COALESCE(src.ssl_mode, 'require'::db_ssl_mode_enum),
  COALESCE(src.tls_min_version, 'tlsv1_3'::tls_min_version_enum),
  COALESCE(src.tls_verify_server_cert, true),
  src.tls_server_name,
  src.ca_cert_ref,
  src.tls_ca_cert_pem,
  COALESCE(src.connect_timeout_ms, 3000),
  COALESCE(src.pool_min, 1),
  COALESCE(src.pool_max, 20),
  COALESCE(src.status, 'active'::tenant_db_endpoint_status_enum),
  COALESCE(src.version, 1),
  COALESCE(src.created_at, now()),
  src.created_by,
  COALESCE(src.updated_at, now()),
  COALESCE(src.updated_by, 'system'),
  src.deleted_at,
  COALESCE(src.is_deleted, false)
FROM central_db.public.tenant_db_endpoint src
JOIN tenant_registry tr
  ON tr.company_code = src.tenant_id
LEFT JOIN tenant_db_endpoint tgt
  ON tgt.tenant_id = tr.id
WHERE tgt.tenant_id IS NULL;

-- 6. central_user
INSERT INTO central_user (
  id,
  login_id,
  username,
  company_code,
  email,
  display_name,
  full_name,
  phone_number,
  tenant_id,
  mfa_enabled,
  role,
  failed_attempts,
  locked_at,
  status,
  administrative_privileges,
  notes,
  created_at,
  updated_at,
  deleted_at,
  created_by,
  updated_by,
  deleted_by,
  is_deleted
)
SELECT
  gen_nano_id('central_user'),
  src.login_id,
  src.username,
  src.company_code,
  src.email,
  src.display_name,
  src.full_name,
  src.phone_number,
  tr.id,
  COALESCE(src.mfa_enabled, false),
  src.role,
  COALESCE(src.failed_attempts, 0),
  src.locked_at,
  COALESCE(src.status, 'active'::central_user_status_enum),
  src.administrative_privileges,
  src.notes,
  COALESCE(src.created_at, now()),
  COALESCE(src.updated_at, now()),
  src.deleted_at,
  src.created_by,
  src.updated_by,
  src.deleted_by,
  COALESCE(src.is_deleted, false)
FROM central_db.public.central_user src
LEFT JOIN tenant_registry tr
  ON tr.company_code = src.company_code
LEFT JOIN central_user tgt
  ON tgt.email = src.email
WHERE tgt.id IS NULL;

-- 7. add unique only if missing
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'uq_tenant_endpoint'
  ) THEN
    ALTER TABLE tenant_db_endpoint
      ADD CONSTRAINT uq_tenant_endpoint UNIQUE (tenant_id);
  END IF;
END $$;

-- 8. mark applied
UPDATE tenant_db_migration
SET
  status = 'applied',
  completed_at = now()
WHERE migration_name = '095_central_to_lims_data_patch'
  AND status = 'running';

COMMIT;