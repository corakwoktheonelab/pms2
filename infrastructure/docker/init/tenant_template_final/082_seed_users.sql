-- ============================================================
-- 082_seed_users.sql
-- Canonical tenant identity and IAM seed
-- ============================================================

BEGIN;

-- --------------------------------------------------
-- TENANT USERS
-- --------------------------------------------------
INSERT INTO tenant_users (id, central_user_id, central_user_email, role, status)
SELECT
  gen_nano_id('tenant_users'),
  NULLIF('{{TENANT_ADMIN_CENTRAL_USER_ID}}', ''),
  '{{TENANT_ADMIN_EMAIL}}',
  'ADMIN',
  'ACTIVE'
WHERE NOT EXISTS (
  SELECT 1
  FROM tenant_users
  WHERE LOWER(central_user_email) = LOWER('{{TENANT_ADMIN_EMAIL}}')
);

-- --------------------------------------------------
-- PERSONAL
-- --------------------------------------------------
INSERT INTO persons (
  id,
  first_name,
  last_name,
  display_name,
  tenant_user_id,
  created_by
)
SELECT
  gen_nano_id('persons'),
  '{{TENANT_ADMIN_FIRST_NAME}}',
  '{{TENANT_ADMIN_LAST_NAME}}',
  '{{TENANT_ADMIN_DISPLAY_NAME}}',
  tu.id,
  'system'
FROM tenant_users tu
WHERE tu.central_user_email = '{{TENANT_ADMIN_EMAIL}}'
  AND NOT EXISTS (
    SELECT 1 FROM persons WHERE display_name = '{{TENANT_ADMIN_DISPLAY_NAME}}'
  );

-- --------------------------------------------------
-- SYSTEM IDENTITY / TENANT SETTINGS
-- --------------------------------------------------
INSERT INTO system_identities (id, db_role)
SELECT gen_nano_id('system_identities'), 'tenant'
WHERE NOT EXISTS (
  SELECT 1 FROM system_identities WHERE db_role = 'tenant'
);

INSERT INTO tenant_settings (
  id,
  company_code,
  max_account_no,
  default_timezone,
  default_locale,
  sample_numbering_rule,
  equipment_numbering_rule,
  report_numbering_rule,
  created_at,
  created_by
)
SELECT
  gen_nano_id('tenant_settings'),
  '{{COMPANY_CODE}}',
  200,
  'Asia/Taipei',
  'en-US',
  'SMP-{YYYY}{MM}{SEQ:5}',
  'EQP-{YYYY}{SEQ:4}',
  'RPT-{YYYY}{MM}{SEQ:5}',
  now(),
  'system'
WHERE NOT EXISTS (
  SELECT 1 FROM tenant_settings WHERE company_code = '{{COMPANY_CODE}}'
);

-- --------------------------------------------------
-- DEPARTMENTS
-- --------------------------------------------------
INSERT INTO departments (id, department_name, status, created_by)
SELECT gen_nano_id('departments'), 'Administration', 'active'::department_status_enum, 'system'
WHERE NOT EXISTS (
  SELECT 1 FROM departments WHERE department_name = 'Administration'
);

INSERT INTO departments (id, department_name, status, created_by)
SELECT gen_nano_id('departments'), 'Laboratory', 'active'::department_status_enum, 'system'
WHERE NOT EXISTS (
  SELECT 1 FROM departments WHERE department_name = 'Laboratory'
);

INSERT INTO person_departments (personal_id, department_id, created_by)
SELECT p.id, d.id, 'system'
FROM persons p
JOIN departments d ON d.department_name = 'Administration'
WHERE p.display_name = '{{TENANT_ADMIN_DISPLAY_NAME}}'
  AND NOT EXISTS (
    SELECT 1
    FROM person_departments pd
    WHERE pd.personal_id = p.id
      AND pd.department_id = d.id
  );

-- --------------------------------------------------
-- PERMISSIONS
-- --------------------------------------------------
INSERT INTO permissions (id, permission_code, permission_name, category, created_by)
SELECT
  gen_nano_id('permissions'),
  v.permission_code,
  v.permission_name,
  v.category::permission_category_enum,
  'system'
FROM (
  VALUES
    ('CORE_LOGIN', 'Login system', 'core'),
    ('CORE_USER_MANAGE', 'Manage users', 'core'),
    ('LIMS_SAMPLE', 'Manage samples', 'samples'),
    ('LIMS_REPORT', 'Issue reports', 'documents'),
    ('LIMS_EQUIPMENT', 'Manage equipment', 'equipment'),
    ('ADMIN_ROLES', 'Manage roles', 'admin')
) AS v(permission_code, permission_name, category)
WHERE NOT EXISTS (
  SELECT 1 FROM permissions p WHERE p.permission_code = v.permission_code
);

-- --------------------------------------------------
-- ROLES
-- --------------------------------------------------
INSERT INTO roles (id, role_name, role_type, created_by)
SELECT gen_nano_id('roles'), v.role_name, 'system'::role_type_enum, 'system'
FROM (
  VALUES
    ('Tenant Admin'),
    ('Project Manager'),
    ('Customer Service Officer'),
    ('Engineer'),
    ('Reviewer')
) AS v(role_name)
WHERE NOT EXISTS (
  SELECT 1 FROM roles r WHERE r.role_name = v.role_name
);

-- --------------------------------------------------
-- ROLE ↔ PERMISSION
-- --------------------------------------------------
INSERT INTO role_permissions (id, role_id, permission_id, created_by)
SELECT gen_nano_id('role_permissions'), r.id, p.id, 'system'
FROM (
  VALUES
    ('Tenant Admin', 'CORE_LOGIN'),
    ('Tenant Admin', 'CORE_USER_MANAGE'),
    ('Tenant Admin', 'ADMIN_ROLES'),
    ('Tenant Admin', 'LIMS_SAMPLE'),
    ('Tenant Admin', 'LIMS_REPORT'),
    ('Tenant Admin', 'LIMS_EQUIPMENT'),
    ('Engineer', 'LIMS_SAMPLE'),
    ('Engineer', 'LIMS_EQUIPMENT')
) AS m(role_name, permission_code)
JOIN roles r ON r.role_name = m.role_name
JOIN permissions p ON p.permission_code = m.permission_code
WHERE NOT EXISTS (
  SELECT 1
  FROM role_permissions rp
  WHERE rp.role_id = r.id
    AND rp.permission_id = p.id
);

-- --------------------------------------------------
-- USER ↔ ROLE
-- --------------------------------------------------
INSERT INTO user_roles (id, personal_id, role_id, created_by)
SELECT gen_nano_id('user_roles'), p.id, r.id, 'system'
FROM (
  VALUES
    ('{{TENANT_ADMIN_DISPLAY_NAME}}', 'Tenant Admin')
) AS m(display_name, role_name)
JOIN persons p ON p.display_name = m.display_name
JOIN roles r ON r.role_name = m.role_name
WHERE NOT EXISTS (
  SELECT 1
  FROM user_roles ur
  WHERE ur.personal_id = p.id
    AND ur.role_id = r.id
);

-- --------------------------------------------------
-- SHIFT / LEAVE TYPES
-- --------------------------------------------------
INSERT INTO shifts (
  id,
  shift_code,
  name,
  start_time,
  end_time,
  timezone,
  is_default,
  created_by
)
SELECT
  gen_nano_id('shifts'),
  'DAY',
  'Day Shift',
  '08:00:00'::TIME,
  '17:00:00'::TIME,
  'Asia/Taipei',
  TRUE,
  'system'
WHERE NOT EXISTS (
  SELECT 1 FROM shifts WHERE shift_code = 'DAY'
);

INSERT INTO leave_types (id, leave_type_name, status, created_by)
SELECT
  gen_nano_id('leave_types'),
  v.leave_type_name,
  'active'::leave_type_status_enum,
  'system'
FROM (
  VALUES
    ('Annual Leave'),
    ('Sick Leave'),
    ('Unpaid Leave'),
    ('Maternity Leave'),
    ('Paternity Leave'),
    ('Compassionate Leave'),
    ('Bereavement Leave'),
    ('Study Leave'),
    ('Public Holiday'),
    ('Work From Home'),
    ('Marriage Leave'),
    ('Others')
) AS v(leave_type_name)
WHERE NOT EXISTS (
  SELECT 1 FROM leave_types lt WHERE lt.leave_type_name = v.leave_type_name
);

COMMIT;
