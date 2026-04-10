\set ON_ERROR_STOP on

-- Usage example:
-- psql -U postgres -d central_db -v password_hash='...bcrypt hash...' -f scripts/seed-central-one-cra-users.sql
--
-- Legacy single-tenant example only.
-- Prefer: node scripts/bootstrap-cra-tenant-accounts.js

INSERT INTO login (
  company_code,
  account_type,
  email,
  password_hash,
  status,
  mfa_skip,
  mfa_skip_reason,
  mfa_method,
  failed_attempts,
  locked_at
)
VALUES
  ('ONE', 'tenant_user', 'one.cra.plm@theonelab.co', :'password_hash', 'active', TRUE, 'CRA bootstrap', 'email', 0, NULL),
  ('ONE', 'tenant_user', 'one.cra.psirt@theonelab.co', :'password_hash', 'active', TRUE, 'CRA bootstrap', 'email', 0, NULL),
  ('ONE', 'tenant_user', 'one.cra.compliance@theonelab.co', :'password_hash', 'active', TRUE, 'CRA bootstrap', 'email', 0, NULL)
ON CONFLICT (email) DO UPDATE
SET
  company_code = EXCLUDED.company_code,
  account_type = EXCLUDED.account_type,
  password_hash = EXCLUDED.password_hash,
  status = 'active',
  mfa_skip = TRUE,
  mfa_skip_reason = EXCLUDED.mfa_skip_reason,
  mfa_method = EXCLUDED.mfa_method,
  failed_attempts = 0,
  locked_at = NULL;

INSERT INTO central_user (
  login_id,
  username,
  email,
  display_name,
  role,
  status,
  is_deleted
)
SELECT
  login.id,
  seed.username,
  seed.email,
  seed.display_name,
  'operator',
  'active',
  FALSE
FROM (
  VALUES
    ('one_cra_plm', 'one.cra.plm@theonelab.co', 'ONE Product Line Manager'),
    ('one_cra_psirt', 'one.cra.psirt@theonelab.co', 'ONE PSIRT Manager'),
    ('one_cra_compliance', 'one.cra.compliance@theonelab.co', 'ONE Compliance Manager')
) AS seed(username, email, display_name)
JOIN login ON login.email = seed.email
ON CONFLICT (email) DO UPDATE
SET
  login_id = EXCLUDED.login_id,
  username = EXCLUDED.username,
  display_name = EXCLUDED.display_name,
  role = 'operator',
  status = 'active',
  is_deleted = FALSE,
  deleted_at = NULL,
  deleted_by = NULL,
  updated_at = now();
