\set ON_ERROR_STOP on

-- Usage example:
-- psql -U postgres -d tenant_b_db \
--   -v plm_login_id='login_...' \
--   -v psirt_login_id='login_...' \
--   -v compliance_login_id='login_...' \
--   -f scripts/seed-tenant-one-cra-team.sql
--
-- Legacy single-tenant example only.
-- Prefer: node scripts/bootstrap-cra-tenant-accounts.js

WITH tenant_scope AS (
  SELECT id AS tenant_id
  FROM tenant
  WHERE company_code = 'ONE'
  LIMIT 1
)
INSERT INTO tenant_user (central_user_id, central_user_email, role, status)
SELECT :'plm_login_id', 'one.cra.plm@theonelab.co', 'custom', 'active'
FROM tenant_scope
ON CONFLICT (central_user_id) DO UPDATE
SET
  central_user_email = EXCLUDED.central_user_email,
  role = 'custom',
  status = 'active';

WITH tenant_scope AS (
  SELECT id AS tenant_id
  FROM tenant
  WHERE company_code = 'ONE'
  LIMIT 1
)
INSERT INTO tenant_user (central_user_id, central_user_email, role, status)
SELECT :'psirt_login_id', 'one.cra.psirt@theonelab.co', 'custom', 'active'
FROM tenant_scope
ON CONFLICT (central_user_id) DO UPDATE
SET
  central_user_email = EXCLUDED.central_user_email,
  role = 'custom',
  status = 'active';

WITH tenant_scope AS (
  SELECT id AS tenant_id
  FROM tenant
  WHERE company_code = 'ONE'
  LIMIT 1
)
INSERT INTO tenant_user (central_user_id, central_user_email, role, status)
SELECT :'compliance_login_id', 'one.cra.compliance@theonelab.co', 'custom', 'active'
FROM tenant_scope
ON CONFLICT (central_user_id) DO UPDATE
SET
  central_user_email = EXCLUDED.central_user_email,
  role = 'custom',
  status = 'active';

INSERT INTO personal (first_name, last_name, display_name, status, tenant_user_id)
SELECT 'ONE', 'PLM', 'ONE Product Line Manager', 'active', tu.id
FROM tenant_user tu
WHERE tu.central_user_id = :'plm_login_id'
ON CONFLICT (tenant_user_id) DO UPDATE
SET
  first_name = EXCLUDED.first_name,
  last_name = EXCLUDED.last_name,
  display_name = EXCLUDED.display_name,
  status = EXCLUDED.status;

INSERT INTO personal (first_name, last_name, display_name, status, tenant_user_id)
SELECT 'ONE', 'PSIRT', 'ONE PSIRT Manager', 'active', tu.id
FROM tenant_user tu
WHERE tu.central_user_id = :'psirt_login_id'
ON CONFLICT (tenant_user_id) DO UPDATE
SET
  first_name = EXCLUDED.first_name,
  last_name = EXCLUDED.last_name,
  display_name = EXCLUDED.display_name,
  status = EXCLUDED.status;

INSERT INTO personal (first_name, last_name, display_name, status, tenant_user_id)
SELECT 'ONE', 'Compliance', 'ONE Compliance Manager', 'active', tu.id
FROM tenant_user tu
WHERE tu.central_user_id = :'compliance_login_id'
ON CONFLICT (tenant_user_id) DO UPDATE
SET
  first_name = EXCLUDED.first_name,
  last_name = EXCLUDED.last_name,
  display_name = EXCLUDED.display_name,
  status = EXCLUDED.status;

WITH tenant_scope AS (
  SELECT id AS tenant_id
  FROM tenant
  WHERE company_code = 'ONE'
  LIMIT 1
)
INSERT INTO cra_team_member (
  id,
  tenant_id,
  login_id,
  user_email,
  display_name,
  cra_role,
  status,
  notes
)
SELECT
  md5('one.cra.plm@theonelab.co-v081'),
  tenant_scope.tenant_id,
  :'plm_login_id',
  'one.cra.plm@theonelab.co',
  'ONE Product Line Manager',
  'PRODUCT_LINE_MANAGER',
  'active',
  'CRA tenant bootstrap'
FROM tenant_scope
ON CONFLICT (tenant_id, user_email) DO UPDATE
SET
  login_id = EXCLUDED.login_id,
  display_name = EXCLUDED.display_name,
  cra_role = EXCLUDED.cra_role,
  status = 'active',
  notes = EXCLUDED.notes,
  updated_at = now();

WITH tenant_scope AS (
  SELECT id AS tenant_id
  FROM tenant
  WHERE company_code = 'ONE'
  LIMIT 1
)
INSERT INTO cra_team_member (
  id,
  tenant_id,
  login_id,
  user_email,
  display_name,
  cra_role,
  status,
  notes
)
SELECT
  md5('one.cra.psirt@theonelab.co-v081'),
  tenant_scope.tenant_id,
  :'psirt_login_id',
  'one.cra.psirt@theonelab.co',
  'ONE PSIRT Manager',
  'PSIRT_MANAGER',
  'active',
  'CRA tenant bootstrap'
FROM tenant_scope
ON CONFLICT (tenant_id, user_email) DO UPDATE
SET
  login_id = EXCLUDED.login_id,
  display_name = EXCLUDED.display_name,
  cra_role = EXCLUDED.cra_role,
  status = 'active',
  notes = EXCLUDED.notes,
  updated_at = now();

WITH tenant_scope AS (
  SELECT id AS tenant_id
  FROM tenant
  WHERE company_code = 'ONE'
  LIMIT 1
)
INSERT INTO cra_team_member (
  id,
  tenant_id,
  login_id,
  user_email,
  display_name,
  cra_role,
  status,
  notes
)
SELECT
  md5('one.cra.compliance@theonelab.co-v081'),
  tenant_scope.tenant_id,
  :'compliance_login_id',
  'one.cra.compliance@theonelab.co',
  'ONE Compliance Manager',
  'COMPLIANCE_MANAGER',
  'active',
  'CRA tenant bootstrap'
FROM tenant_scope
ON CONFLICT (tenant_id, user_email) DO UPDATE
SET
  login_id = EXCLUDED.login_id,
  display_name = EXCLUDED.display_name,
  cra_role = EXCLUDED.cra_role,
  status = 'active',
  notes = EXCLUDED.notes,
  updated_at = now();
