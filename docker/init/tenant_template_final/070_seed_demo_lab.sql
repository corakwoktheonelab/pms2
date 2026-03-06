-- ============================================================
-- 070_seed_demo_lab.sql
-- Tenant A aligned demo domain seed
-- ============================================================

BEGIN;

-- ------------------------------------------------------------
-- PROJECT REQUEST FORM
-- ------------------------------------------------------------
INSERT INTO project_request_form (
  id,
  prf_code,
  client_company_name,
  client_contact_name,
  product_name,
  model_name,
  prf_documents,
  created_by
)
SELECT
  gen_nano_id('prf'),
  'PRF-2401-001',
  'ACME Corporation',
  'John Smith',
  'Smart Speaker',
  'SPK-1000',
  '[
    {
      "document_id": "doc_001",
      "file_name": "client_requirement.pdf",
      "file_type": "pdf",
      "file_size": 32500,
      "uploaded_by": "system",
      "uploaded_at": "2025-01-05T10:00:00Z"
    }
  ]'::jsonb,
  'system'
WHERE NOT EXISTS (
  SELECT 1 FROM project_request_form WHERE prf_code = 'PRF-2401-001'
);

-- ------------------------------------------------------------
-- PROJECT
-- ------------------------------------------------------------
INSERT INTO project (
  id,
  project_code,
  project_title,
  client_name,
  status_id,
  prf_id,
  created_by
)
SELECT
  gen_nano_id('project'),
  'PT2401001',
  'Smart Speaker Safety Evaluation',
  'ACME Corporation',
  NULL,
  prf.id,
  'system'
FROM project_request_form prf
WHERE prf.prf_code = 'PRF-2401-001'
  AND NOT EXISTS (
    SELECT 1 FROM project WHERE project_code = 'PT2401001'
  );

-- ------------------------------------------------------------
-- SUB PROJECT
-- ------------------------------------------------------------
INSERT INTO sub_project (
  id,
  sub_project_code,
  project_id,
  sub_project_title,
  service_code,
  item_name,
  status_id,
  created_by
)
SELECT
  gen_nano_id('sub_project'),
  v.sub_project_code,
  p.id,
  v.sub_project_title,
  v.service_code,
  v.item_name,
  NULL,
  'system'
FROM (
  VALUES
    ('PT2401001-1', 'Safety Evaluation (IEC 62368)', 'SAFETY', '62368 Safety'),
    ('PT2401001-2', 'RF Evaluation (2.4 GHz)', 'RF', 'Bluetooth/WiFi')
) AS v(sub_project_code, sub_project_title, service_code, item_name)
JOIN project p ON p.project_code = 'PT2401001'
WHERE NOT EXISTS (
  SELECT 1 FROM sub_project sp WHERE sp.sub_project_code = v.sub_project_code
);

-- ------------------------------------------------------------
-- SAMPLES
-- ------------------------------------------------------------
INSERT INTO sample (
  id,
  sample_code,
  sample_type,
  model_number,
  project_id,
  sub_project_id,
  created_by
)
SELECT
  gen_nano_id('sample'),
  v.sample_code,
  'Normal',
  'SPK-1000',
  p.id,
  sp.id,
  'system'
FROM (
  VALUES
    ('SMP-2401-001', 'PT2401001-1'),
    ('SMP-2401-002', 'PT2401001-2')
) AS v(sample_code, sub_project_code)
JOIN project p ON p.project_code = 'PT2401001'
JOIN sub_project sp ON sp.sub_project_code = v.sub_project_code
WHERE NOT EXISTS (
  SELECT 1 FROM sample s WHERE s.sample_code = v.sample_code
);

-- ------------------------------------------------------------
-- SAMPLE EVENTS
-- ------------------------------------------------------------
INSERT INTO sample_event (
  id,
  sample_id,
  event_type,
  event_detail,
  performed_by,
  created_by
)
SELECT
  gen_nano_id('sample_event'),
  s.id,
  v.event_type,
  v.event_detail,
  'system',
  'system'
FROM (
  VALUES
    ('SMP-2401-001', 'RECEIVED', '{"location":"Lab A"}'::jsonb),
    ('SMP-2401-002', 'CHECKED-IN', '{"condition":"OK"}'::jsonb)
) AS v(sample_code, event_type, event_detail)
JOIN sample s ON s.sample_code = v.sample_code
WHERE NOT EXISTS (
  SELECT 1
  FROM sample_event se
  WHERE se.sample_id = s.id
    AND se.event_type = v.event_type
);

-- ------------------------------------------------------------
-- EQUIPMENT
-- ------------------------------------------------------------
INSERT INTO equipment (
  id,
  equipment_code,
  equipment_name,
  equipment_type,
  location,
  created_by
)
SELECT
  gen_nano_id('equip'),
  v.equipment_code,
  v.equipment_name,
  v.equipment_type,
  v.location,
  'system'
FROM (
  VALUES
    ('EQ-PSU-001', 'Power Supply Unit', 'PSU', 'LAB-A'),
    ('EQ-SCOPE-001', 'Oscilloscope', 'SCOPE', 'LAB-A'),
    ('EQ-RF-001', 'Spectrum Analyzer', 'SAFETY', 'LAB-B')
) AS v(equipment_code, equipment_name, equipment_type, location)
WHERE NOT EXISTS (
  SELECT 1 FROM equipment e WHERE e.equipment_code = v.equipment_code
);

-- ------------------------------------------------------------
-- EQUIPMENT CALIBRATION
-- ------------------------------------------------------------
INSERT INTO equipment_calibration (
  id,
  equipment_id,
  calibration_date,
  next_calibration_date,
  result,
  created_by
)
SELECT
  gen_nano_id('eqcal'),
  e.id,
  v.calibration_date,
  v.next_calibration_date,
  'PASS',
  'system'
FROM (
  VALUES
    ('EQ-PSU-001', '2024-01-01'::date, '2025-01-01'::date),
    ('EQ-SCOPE-001', '2024-01-02'::date, '2025-01-02'::date)
) AS v(equipment_code, calibration_date, next_calibration_date)
JOIN equipment e ON e.equipment_code = v.equipment_code
WHERE NOT EXISTS (
  SELECT 1
  FROM equipment_calibration ec
  WHERE ec.equipment_id = e.id
    AND ec.calibration_date = v.calibration_date
);

-- ------------------------------------------------------------
-- EQUIPMENT MAINTENANCE
-- ------------------------------------------------------------
INSERT INTO equipment_maintenance (
  id,
  equipment_id,
  maintenance_date,
  maintenance_type,
  remark,
  created_by
)
SELECT
  gen_nano_id('eqmain'),
  e.id,
  '2024-01-10'::date,
  'FAN REPLACEMENT',
  'Unit cleaned',
  'system'
FROM equipment e
WHERE e.equipment_code = 'EQ-RF-001'
  AND NOT EXISTS (
    SELECT 1
    FROM equipment_maintenance em
    WHERE em.equipment_id = e.id
      AND em.maintenance_date = '2024-01-10'::date
      AND em.maintenance_type = 'FAN REPLACEMENT'
  );

-- ------------------------------------------------------------
-- TEST STANDARD
-- ------------------------------------------------------------
INSERT INTO test_standard (
  id,
  standard_code,
  standard_name,
  standard_version,
  standard_category,
  country_code,
  created_by
)
SELECT
  gen_nano_id('test_standard'),
  v.standard_code,
  v.standard_name,
  v.standard_version,
  v.standard_category,
  'IEC',
  'system'
FROM (
  VALUES
    ('IEC 62368-1', 'Safety for AV/ICT Equipment', 'Ed2', 'SAFETY'),
    ('IEC 61000-4-3', 'EMC - Radiated Immunity', 'Ed3', 'EMC')
) AS v(standard_code, standard_name, standard_version, standard_category)
ON CONFLICT (standard_code, standard_version) DO NOTHING;

-- ------------------------------------------------------------
-- TEST ITEM
-- ------------------------------------------------------------
INSERT INTO test_item (
  id,
  standard_id,
  standard_code,
  standard_version,
  clause,
  test_item_name,
  created_by
)
SELECT
  gen_nano_id('test_item'),
  ts.id,
  v.standard_code,
  v.standard_version,
  v.clause,
  v.test_item_name,
  'system'
FROM (
  VALUES
    ('IEC 62368-1', 'Ed2', '5.4.1', 'Thermal Test'),
    ('IEC 62368-1', 'Ed2', '5.7', 'Electrical Strength Test'),
    ('IEC 61000-4-3', 'Ed3', '6.2', 'Radiated Immunity Test')
) AS v(standard_code, standard_version, clause, test_item_name)
JOIN test_standard ts
  ON ts.standard_code = v.standard_code
 AND ts.standard_version = v.standard_version
WHERE NOT EXISTS (
  SELECT 1
  FROM test_item ti
  WHERE ti.standard_id = ts.id
    AND ti.clause = v.clause
    AND ti.test_item_name = v.test_item_name
);

-- ------------------------------------------------------------
-- TEST SUITE
-- ------------------------------------------------------------
INSERT INTO test_suite (
  id,
  project_id,
  sub_project_id,
  test_suite_code,
  standard_id,
  standard_code,
  created_by
)
SELECT
  gen_nano_id('test_suite'),
  p.id,
  sp.id,
  v.test_suite_code,
  ts.id,
  ts.standard_code,
  'system'
FROM (
  VALUES
    ('TS-62368-01', 'PT2401001-1', 'IEC 62368-1', 'Ed2'),
    ('TS-61000-01', 'PT2401001-2', 'IEC 61000-4-3', 'Ed3')
) AS v(test_suite_code, sub_project_code, standard_code, standard_version)
JOIN project p ON p.project_code = 'PT2401001'
JOIN sub_project sp ON sp.sub_project_code = v.sub_project_code
JOIN test_standard ts
  ON ts.standard_code = v.standard_code
 AND ts.standard_version = v.standard_version
WHERE NOT EXISTS (
  SELECT 1 FROM test_suite t WHERE t.test_suite_code = v.test_suite_code
);

-- ------------------------------------------------------------
-- TEST TASK
-- ------------------------------------------------------------
INSERT INTO test_task (
  id,
  test_suite_id,
  test_task_code,
  standard_id,
  standard_code,
  standard_version,
  clause,
  test_item_name,
  test_item_id,
  equipment_used,
  sample_used,
  status_id,
  created_by
)
SELECT
  gen_nano_id('test_task'),
  tsuite.id,
  v.test_task_code,
  tstd.id,
  tstd.standard_code,
  tstd.standard_version,
  v.clause,
  ti.test_item_name,
  ti.id,
  v.equipment_used,
  v.sample_used,
  NULL,
  'system'
FROM (
  VALUES
    (
      'TT-THERMAL-001',
      'TS-62368-01',
      'IEC 62368-1',
      'Ed2',
      '5.4.1',
      '[{"eq":"EQ-PSU-001"}]'::jsonb,
      '[{"sample":"SMP-2401-001"}]'::jsonb
    ),
    (
      'TT-ES-001',
      'TS-62368-01',
      'IEC 62368-1',
      'Ed2',
      '5.7',
      '[{"eq":"EQ-SCOPE-001"}]'::jsonb,
      '[{"sample":"SMP-2401-001"}]'::jsonb
    )
) AS v(test_task_code, test_suite_code, standard_code, standard_version, clause, equipment_used, sample_used)
JOIN test_suite tsuite ON tsuite.test_suite_code = v.test_suite_code
JOIN test_standard tstd
  ON tstd.standard_code = v.standard_code
 AND tstd.standard_version = v.standard_version
JOIN test_item ti
  ON ti.standard_id = tstd.id
 AND ti.clause = v.clause
WHERE NOT EXISTS (
  SELECT 1 FROM test_task tt WHERE tt.test_task_code = v.test_task_code
);

-- ------------------------------------------------------------
-- STATUS TABLES
-- ------------------------------------------------------------
INSERT INTO test_suite_status (id, status_code, status_name, created_by)
SELECT gen_nano_id('test_suite_status'), v.status_code, v.status_name, 'system'
FROM (
  VALUES
    ('pending', 'Pending'),
    ('in_progress', 'In Progress'),
    ('completed', 'Completed')
) AS v(status_code, status_name)
ON CONFLICT (status_code) DO NOTHING;

INSERT INTO test_task_status (id, status_code, status_name, created_by)
SELECT gen_nano_id('test_task_status'), v.status_code, v.status_name, 'system'
FROM (
  VALUES
    ('pending', 'Pending'),
    ('testing', 'Testing'),
    ('completed', 'Completed')
) AS v(status_code, status_name)
ON CONFLICT (status_code) DO NOTHING;

COMMIT;
