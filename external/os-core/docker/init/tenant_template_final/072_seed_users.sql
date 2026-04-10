BEGIN;

DO $$
DECLARE
  v_sys_auth_id   text;
  v_admin_person  text;
  v_manager_person text;
  v_eng1_person   text;
  v_eng2_person   text;
  v_reviewer_person text;
  v_cs_person     text;
BEGIN
  --------------------------------------------------
  -- SYSTEM ACCOUNT (ROOT)
  --------------------------------------------------
  INSERT INTO auth_account (
    id, email, password_hash, status, created_by
  )
  VALUES (
    gen_nano_id('auth'),
    'system@tenant.local',
    'SYSTEM',
    'active',
    'system'
  )
  ON CONFLICT (email) DO NOTHING
  RETURNING id INTO v_sys_auth_id;

  --------------------------------------------------
  -- DEPARTMENTS
  --------------------------------------------------
  INSERT INTO department (id, department_name, created_by)
  VALUES
    (gen_nano_id('dept'),'Administration',      v_sys_auth_id),
    (gen_nano_id('dept'),'Project Management',  v_sys_auth_id),
    (gen_nano_id('dept'),'Testing Laboratory',  v_sys_auth_id),
    (gen_nano_id('dept'),'Customer Service',    v_sys_auth_id);

  --------------------------------------------------
  -- ROLES
  --------------------------------------------------
  INSERT INTO role (id, role_name, role_type, created_by)
  VALUES
    (gen_nano_id('role'),'System Admin','system', v_sys_auth_id),
    (gen_nano_id('role'),'Project Manager','system', v_sys_auth_id),
    (gen_nano_id('role'),'Lab Engineer','system', v_sys_auth_id),
    (gen_nano_id('role'),'Reviewer','system', v_sys_auth_id),
    (gen_nano_id('role'),'Customer Service','system', v_sys_auth_id);

  --------------------------------------------------
  -- PERSONAL
  --------------------------------------------------
  INSERT INTO personal (id, english_name, department_id, created_by)
  SELECT gen_nano_id('person'),'System Administrator', d.id, v_sys_auth_id
  FROM department d WHERE d.department_name='Administration'
  RETURNING id INTO v_admin_person;

  INSERT INTO personal (id, english_name, department_id, created_by)
  SELECT gen_nano_id('person'),'Project Manager', d.id, v_sys_auth_id
  FROM department d WHERE d.department_name='Project Management'
  RETURNING id INTO v_manager_person;

  INSERT INTO personal (id, english_name, department_id, created_by)
  SELECT gen_nano_id('person'),'Engineer One', d.id, v_sys_auth_id
  FROM department d WHERE d.department_name='Testing Laboratory'
  RETURNING id INTO v_eng1_person;

  INSERT INTO personal (id, english_name, department_id, created_by)
  SELECT gen_nano_id('person'),'Engineer Two', d.id, v_sys_auth_id
  FROM department d WHERE d.department_name='Testing Laboratory'
  RETURNING id INTO v_eng2_person;

  INSERT INTO personal (id, english_name, department_id, created_by)
  SELECT gen_nano_id('person'),'Reviewer One', d.id, v_sys_auth_id
  FROM department d WHERE d.department_name='Project Management'
  RETURNING id INTO v_reviewer_person;

  INSERT INTO personal (id, english_name, department_id, created_by)
  SELECT gen_nano_id('person'),'Customer Service One', d.id, v_sys_auth_id
  FROM department d WHERE d.department_name='Customer Service'
  RETURNING id INTO v_cs_person;

  --------------------------------------------------
  -- AUTH ACCOUNTS
  --------------------------------------------------
  INSERT INTO auth_account (id,email,password_hash,personal_id,created_by)
  VALUES
    (gen_nano_id('auth'),'admin@demo.lab','hash123',v_admin_person,v_sys_auth_id),
    (gen_nano_id('auth'),'manager@demo.lab','hash123',v_manager_person,v_sys_auth_id),
    (gen_nano_id('auth'),'eng1@demo.lab','hash123',v_eng1_person,v_sys_auth_id),
    (gen_nano_id('auth'),'eng2@demo.lab','hash123',v_eng2_person,v_sys_auth_id),
    (gen_nano_id('auth'),'reviewer@demo.lab','hash123',v_reviewer_person,v_sys_auth_id),
    (gen_nano_id('auth'),'cs1@demo.lab','hash123',v_cs_person,v_sys_auth_id);

  --------------------------------------------------
  -- USER ROLE MAPPING
  --------------------------------------------------
  INSERT INTO user_role (id, account_id, role_id, created_by)
  SELECT
    gen_nano_id('usrrole'),
    a.id,
    r.id,
    v_sys_auth_id
  FROM auth_account a
  JOIN role r
    ON (a.email='admin@demo.lab'    AND r.role_name='System Admin')
    OR (a.email='manager@demo.lab'  AND r.role_name='Project Manager')
    OR (a.email='eng1@demo.lab'     AND r.role_name='Lab Engineer')
    OR (a.email='eng2@demo.lab'     AND r.role_name='Lab Engineer')
    OR (a.email='reviewer@demo.lab' AND r.role_name='Reviewer')
    OR (a.email='cs1@demo.lab'      AND r.role_name='Customer Service');

END $$;

COMMIT;
-- ============================================================
-- IGNORE BELOW - FOR DEMO DATA ONLY