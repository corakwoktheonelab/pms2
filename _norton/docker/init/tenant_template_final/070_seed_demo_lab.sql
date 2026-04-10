-- ============================================================
--  DEMO LAB SEED DATA (070_seed_demo_lab.sql)
--  Aligned with final schema, workflow, roles & accounts
-- ============================================================

-- ============================================================
-- 6. EQUIPMENT MASTER
-- ============================================================

INSERT INTO equipment (
  id, equipment_code, equipment_name, equipment_type, created_by
)
SELECT
  gen_nano_id('equip'),
  e.code,
  e.name,
  e.type,
  a.id
FROM (
  VALUES
    ('EQ-PSU-01', 'Programmable Power Supply', 'Power Supply'),
    ('EQ-OSC-01', 'Digital Oscilloscope',      'Oscilloscope'),
    ('EQ-RF-01',  'RF Test System',            'RF Tester')
) e(code, name, type)
JOIN auth_account a
  ON a.email = 'admin@demo.lab';


-- ============================================================
-- 7. EQUIPMENT CALIBRATION
-- ============================================================
INSERT INTO equipment_calibration (
  id, equipment_id, calibration_date, next_calibration_date,
  result, created_by
)
SELECT
  gen_nano_id('eqcal'),
  eq.id,
  c.cal_date,
  c.next_date,
  'PASS',
  a.id
FROM (
  VALUES
    ('EQ-PSU-01', '2024-01-01', '2025-01-01', 'eng1@demo.lab'),
    ('EQ-OSC-01', '2024-01-03', '2025-01-03', 'eng2@demo.lab')
) c(code, cal_date, next_date, email)
JOIN equipment eq ON eq.equipment_code = c.code
JOIN auth_account a ON a.email = c.email;



-- ============================================================
-- 8. EQUIPMENT MAINTENANCE
-- ============================================================
INSERT INTO equipment_maintenance (
  id, equipment_id, maintenance_date, maintenance_type, remark, created_by
)
SELECT
  gen_nano_id('eqmain'),
  eq.id,
  '2024-02-10',
  'Preventive',
  'RF module cleaned + fans inspected',
  a.id
FROM equipment eq
JOIN auth_account a
  ON a.email = 'eng2@demo.lab'
WHERE eq.equipment_code = 'EQ-RF-01';



-- ============================================================
-- 9. TEST STANDARDS
-- ============================================================
INSERT INTO test_standard (
  id,
  service_code,
  standard_code,
  sd_code,
  standard_name,
  standard_version,
  standard_year,
  standard_category,
  standard_field,
  remark,
  status,
  document_key,
  info_to_external,
  cert_fields,
  cert_name,
  short_name,
  standard_scope,
  country,
  country_code,
  country_region,
  expire_date,
  effective_date,
  mandatory_date,
  link,
  isDeleted,
  created_by,
  created_at,
  updated_at
)
VALUES (
  gen_nano_id('test_standard'),
  'TU-ITAV',
  'IEC 60950-1',
  'TU-ITAV-SD-001',
  'Information technology equipment — Safety Part 1: General requirements',
  '2',
  '2013',
  'General Products',
  'SAFETY',
  'Under review by Hank',
  'Active',
  '2d44b86c-5126-4b40-946d-1c6480fba843',
  'Class1,Class2,Class3',
  '[]'::jsonb,
  'TUV RH-ITE/AV',
  'IEC 60950-1',
  '影音資訊類產品',
  'TUV RH',
  'TU',
  'NA',
  NULL,
  NULL,
  NULL,
  NULL,
  FALSE,
  '62e7911f2b5fd52fdebf969f',
  '2023-10-30T13:28:15.094Z',
  '2023-10-30T15:08:54.342Z'
)
ON CONFLICT (standard_code, standard_version) DO NOTHING;


-- ============================================================
-- 10. TEST ITEMS (linked to test_standard)
-- ============================================================

INSERT INTO test_item (
  id,
  standard_id,
  standard_code,
  standard_version,
  clause,
  test_item_name,
  document_key,
  equipment_available,
  test_engineers,
  reviewers,
  created_by,
  created_at,
  updated_at
)
VALUES (
  gen_nano_id('test_item'),
  (
    SELECT id
    FROM test_standard
    WHERE standard_code = 'IEC 60950-1'
      AND standard_version = '2'
    LIMIT 1
  ),
  'IEC 60950-1',
  '2',
  '1.2.2.1',
  'MAXIMUM OUTPUT VOLT AMPERE MEASUREMENT TEST(1.2.2.1)',
  '2d44b86c-5126-4b40-946d-1c6480fba843',
  '[]'::jsonb,
  '[
    "650c267b82623214f1dc4521",
    "650c268182623214f1dc455d",
    "650c268882623214f1dc45a3",
    "650c268882623214f1dc459e",
    "650c268482623214f1dc4580",
    "650c268c82623214f1dc45c1",
    "650c268282623214f1dc456c",
    "650c267882623214f1dc4503"
  ]'::jsonb,
  '[
    "650c3fc382623214f1dc46a2",
    "650c267d82623214f1dc453a",
    "650c268e82623214f1dc45cb",
    "650c267e82623214f1dc4544"
  ]'::jsonb,
  '62e7911f2b5fd52fdebf969f',
  '2023-10-30T13:28:15.094Z',
  '2023-10-30T15:08:54.342Z'
)
ON CONFLICT DO NOTHING;



-- ============================================================
-- 10. TEST SUITE
-- ============================================================
-- ============================================================
-- TEST SUITE (INSTANCE, PER SUB_PROJECT)
-- ============================================================
INSERT INTO test_suite (
  id,
  sub_project_id,
  test_suite_code,
  standard_id,
  standard_code,
  standard_version,
  created_by
)
SELECT
  gen_nano_id('test_suite'),
  sp.id,
  'TS-' || sp.sub_project_code || '-' || ts.standard_code,
  ts.id,
  ts.standard_code,
  ts.standard_version,
  a.id
FROM sub_project sp
JOIN test_standard ts
  ON ts.standard_code IN ('STD-EMC-001', 'STD-EMC-002')
JOIN auth_account a
  ON a.email = 'manager@demo.lab'
WHERE sp.sub_project_code IN ('PT2401001-1', 'PT2401001-2');




-- ============================================================
-- 12. LINK SUITE → ITEMS
-- ============================================================
INSERT INTO suite_item (id, suite_id, test_item_id, created_by)
VALUES
 (gen_nano_id('suiteitem'),
   (SELECT id FROM test_suite WHERE suite_code='TS-EMC-BASIC'),
   (SELECT id FROM test_item WHERE item_code='EMI-001'),
   'auth_manager'),

 (gen_nano_id('suiteitem'),
   (SELECT id FROM test_suite WHERE suite_code='TS-EMC-BASIC'),
   (SELECT id FROM test_item WHERE item_code='EMI-002'),
   'auth_manager')
ON CONFLICT DO NOTHING;


-- ============================================================
-- 13. PROJECT
-- ============================================================
BEGIN;

DO $$
DECLARE
  -- users
  v_manager_auth_id    text;
  v_eng1_auth_id       text;
  v_eng2_auth_id       text;

  -- domain mainline
  v_project_id         text;
  v_subproj_emi_id     text;
  v_subproj_emission_id text;
  v_sample_emi_id      text;
  v_sample_emission_id text;
BEGIN
  --------------------------------------------------
  -- RESOLVE USERS (FROM 072)
  --------------------------------------------------
  SELECT id INTO v_manager_auth_id
  FROM auth_account WHERE email = 'manager@demo.lab';

  SELECT id INTO v_eng1_auth_id
  FROM auth_account WHERE email = 'eng1@demo.lab';

  SELECT id INTO v_eng2_auth_id
  FROM auth_account WHERE email = 'eng2@demo.lab';

  IF v_manager_auth_id IS NULL THEN
    RAISE EXCEPTION 'Required user not found: manager@demo.lab';
  END IF;

  --------------------------------------------------
  -- PROJECT
  --------------------------------------------------
  INSERT INTO project (
    id, project_code, project_name, created_by
  )
  VALUES (
    gen_nano_id('project'),
    'PT2401001',
    'Demo EMC Compliance Project',
    v_manager_auth_id
  )
  RETURNING id INTO v_project_id;

  --------------------------------------------------
  -- SUB PROJECTS
  --------------------------------------------------
  INSERT INTO sub_project (
    id, sub_project_code, project_id, sub_project_name, created_by
  )
  VALUES (
    gen_nano_id('sub_project'),
    'PT2401001-1',
    v_project_id,
    'Immunity Test Subproject',
    v_manager_auth_id
  )
  RETURNING id INTO v_subproj_emi_id;

  INSERT INTO sub_project (
    id, sub_project_code, project_id, sub_project_name, created_by
  )
  VALUES (
    gen_nano_id('sub_project'),
    'PT2401001-2',
    v_project_id,
    'Emission Test Subproject',
    v_manager_auth_id
  )
  RETURNING id INTO v_subproj_emission_id;

  --------------------------------------------------
  -- SAMPLES
  --------------------------------------------------
  INSERT INTO sample (
    id, sample_code, sample_type, model_number,
    project_id, sub_project_id, created_by
  )
  VALUES (
    gen_nano_id('sample'),
    'SMP-2401-001',
    'Normal',
    'SPK-1000',
    v_project_id,
    v_subproj_emi_id,
    v_eng1_auth_id
  )
  RETURNING id INTO v_sample_emi_id;

  INSERT INTO sample (
    id, sample_code, sample_type, model_number,
    project_id, sub_project_id, created_by
  )
  VALUES (
    gen_nano_id('sample'),
    'SMP-2401-002',
    'Normal',
    'SPK-1000',
    v_project_id,
    v_subproj_emission_id,
    v_eng2_auth_id
  )
  RETURNING id INTO v_sample_emission_id;

  --------------------------------------------------
  -- TEST TASKS (ASSIGNED TO ENGINEERS)
  --------------------------------------------------
  INSERT INTO test_task (
    id,
    sub_project_id,
    sample_id,
    test_item_id,
    assigned_to,
    status,
    created_by
  )
  SELECT
    gen_nano_id('test_task'),
    v_subproj_emi_id,
    v_sample_emi_id,
    ti.id,
    v_eng1_auth_id,
    'pending',
    v_manager_auth_id
  FROM test_item ti
  WHERE ti.item_code = 'EMI-001';

  INSERT INTO test_task (
    id,
    sub_project_id,
    sample_id,
    test_item_id,
    assigned_to,
    status,
    created_by
  )
  SELECT
    gen_nano_id('test_task'),
    v_subproj_emission_id,
    v_sample_emission_id,
    ti.id,
    v_eng2_auth_id,
    'pending',
    v_manager_auth_id
  FROM test_item ti
  WHERE ti.item_code = 'EMI-002';

END $$;



COMMIT;

-- ============================================================
-- FINISHED DEMO LAB SEED
-- ============================================================
RAISE NOTICE 'Demo lab seed (070) loaded successfully.';
