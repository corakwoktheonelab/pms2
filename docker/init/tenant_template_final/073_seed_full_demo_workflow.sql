/* =====================================================
 * 073_seed_full_demo_workflow.sql
 * Canonical demo workflow seed for tenant_a-aligned schema
 * ===================================================== */

BEGIN;

-- ---------------------------------------------------
-- BUSINESS OBJECT REGISTRY
-- ---------------------------------------------------
WITH source_objects AS (
  SELECT 'project_request_form'::text AS object_type, 'project_request_form'::text AS table_name, prf.id AS record_id
  FROM project_request_form prf
  WHERE prf.prf_code = 'PRF-2401-001'

  UNION ALL

  SELECT 'project', 'project', p.id
  FROM project p
  WHERE p.project_code = 'PT2401001'

  UNION ALL

  SELECT 'sub_project', 'sub_project', sp.id
  FROM sub_project sp
  WHERE sp.sub_project_code = 'PT2401001-1'

  UNION ALL

  SELECT 'sample', 'sample', s.id
  FROM sample s
  WHERE s.sample_code = 'SMP-2401-001'

  UNION ALL

  SELECT 'test_task', 'test_task', tt.id
  FROM test_task tt
  WHERE tt.test_task_code = 'TT-THERMAL-001'
)
INSERT INTO business_object (id, object_type, table_name, record_id, created_by)
SELECT
  gen_nano_id('business_object'),
  so.object_type,
  so.table_name,
  so.record_id,
  'system'
FROM source_objects so
WHERE NOT EXISTS (
  SELECT 1
  FROM business_object bo
  WHERE bo.object_type = so.object_type
    AND bo.record_id = so.record_id
);

-- ---------------------------------------------------
-- WORKFLOW DEFINITIONS
-- ---------------------------------------------------
INSERT INTO workflow_def (id, workflow_name, description, created_by)
SELECT gen_nano_id('workflow_def'), v.workflow_name, v.description, 'system'
FROM (
  VALUES
    ('PRF_WORKFLOW', 'PRF approval lifecycle'),
    ('PROJECT_WORKFLOW', 'Project lifecycle'),
    ('SUB_PROJECT_WORKFLOW', 'Sub-project lifecycle'),
    ('SAMPLE_WORKFLOW', 'Sample lifecycle'),
    ('TEST_TASK_WORKFLOW', 'Test execution lifecycle')
) AS v(workflow_name, description)
WHERE NOT EXISTS (
  SELECT 1 FROM workflow_def wd WHERE wd.workflow_name = v.workflow_name
);

-- ---------------------------------------------------
-- WORKFLOW STEP DEFINITIONS
-- ---------------------------------------------------
INSERT INTO workflow_step_def (id, workflow_def_id, step_name, approval_mode, step_order, created_by)
SELECT
  gen_nano_id('workflow_step_def'),
  wd.id,
  v.step_name,
  'single',
  v.step_order,
  'system'
FROM (
  VALUES
    ('PRF_WORKFLOW', 'Submit PRF', 1),
    ('PRF_WORKFLOW', 'Review', 2),
    ('PRF_WORKFLOW', 'Approve', 3),
    ('PROJECT_WORKFLOW', 'Initiation', 1),
    ('PROJECT_WORKFLOW', 'Execution', 2),
    ('PROJECT_WORKFLOW', 'Closure', 3),
    ('SUB_PROJECT_WORKFLOW', 'Setup', 1),
    ('SUB_PROJECT_WORKFLOW', 'Work', 2),
    ('SUB_PROJECT_WORKFLOW', 'Complete', 3),
    ('SAMPLE_WORKFLOW', 'Receive', 1),
    ('SAMPLE_WORKFLOW', 'Test', 2),
    ('SAMPLE_WORKFLOW', 'Store / Dispose', 3),
    ('TEST_TASK_WORKFLOW', 'Assign', 1),
    ('TEST_TASK_WORKFLOW', 'Execute', 2),
    ('TEST_TASK_WORKFLOW', 'Review', 3)
) AS v(workflow_name, step_name, step_order)
JOIN workflow_def wd ON wd.workflow_name = v.workflow_name
WHERE NOT EXISTS (
  SELECT 1
  FROM workflow_step_def wsd
  WHERE wsd.workflow_def_id = wd.id
    AND wsd.step_order = v.step_order
);

-- ---------------------------------------------------
-- WORKFLOW INSTANCES
-- ---------------------------------------------------
WITH domain_objects AS (
  SELECT 'project_request_form'::text AS object_type, prf.id AS record_id
  FROM project_request_form prf
  WHERE prf.prf_code = 'PRF-2401-001'

  UNION ALL

  SELECT 'project', p.id
  FROM project p
  WHERE p.project_code = 'PT2401001'

  UNION ALL

  SELECT 'sub_project', sp.id
  FROM sub_project sp
  WHERE sp.sub_project_code = 'PT2401001-1'

  UNION ALL

  SELECT 'sample', s.id
  FROM sample s
  WHERE s.sample_code = 'SMP-2401-001'

  UNION ALL

  SELECT 'test_task', tt.id
  FROM test_task tt
  WHERE tt.test_task_code = 'TT-THERMAL-001'
)
INSERT INTO workflow_instance (
  id,
  workflow_def_id,
  business_object_id,
  owner_personal_id,
  instance_code,
  instance_name,
  initiator_account_id,
  current_step_id,
  status,
  created_by
)
SELECT
  gen_nano_id('workflow_instance'),
  wd.id,
  bo.id,
  p.id,
  v.instance_code,
  v.instance_name,
  tu.id,
  wsd.id,
  'in_progress',
  'system'
FROM (
  VALUES
    ('PRF_WORKFLOW', 'project_request_form', 'WF-PROJECT_REQUEST_FORM-001', 'project_request_form demo workflow'),
    ('PROJECT_WORKFLOW', 'project', 'WF-PROJECT-001', 'project demo workflow'),
    ('SUB_PROJECT_WORKFLOW', 'sub_project', 'WF-SUB_PROJECT-001', 'sub_project demo workflow'),
    ('SAMPLE_WORKFLOW', 'sample', 'WF-SAMPLE-001', 'sample demo workflow'),
    ('TEST_TASK_WORKFLOW', 'test_task', 'WF-TEST_TASK-001', 'test_task demo workflow')
) AS v(workflow_name, object_type, instance_code, instance_name)
JOIN workflow_def wd ON wd.workflow_name = v.workflow_name
JOIN workflow_step_def wsd
  ON wsd.workflow_def_id = wd.id
 AND wsd.step_order = 1
JOIN domain_objects dobj ON dobj.object_type = v.object_type
JOIN business_object bo
  ON bo.object_type = dobj.object_type
 AND bo.record_id = dobj.record_id
JOIN tenant_user tu ON tu.central_user_email = '{{TENANT_ADMIN_EMAIL}}'
JOIN personal p ON p.tenant_user_id = tu.id
WHERE NOT EXISTS (
  SELECT 1
  FROM workflow_instance wi
  WHERE wi.instance_code = v.instance_code
);

-- ---------------------------------------------------
-- INITIAL STEP INSTANCES
-- ---------------------------------------------------
INSERT INTO workflow_step_instance (
  id,
  workflow_instance_id,
  workflow_step_def_id,
  status,
  created_by
)
SELECT
  gen_nano_id('workflow_step_instance'),
  wi.id,
  wsd.id,
  'in_progress',
  'system'
FROM workflow_instance wi
JOIN workflow_def wd ON wd.id = wi.workflow_def_id
JOIN workflow_step_def wsd
  ON wsd.workflow_def_id = wd.id
 AND wsd.step_order = 1
WHERE wi.instance_code IN (
  'WF-PROJECT_REQUEST_FORM-001',
  'WF-PROJECT-001',
  'WF-SUB_PROJECT-001',
  'WF-SAMPLE-001',
  'WF-TEST_TASK-001'
)
  AND NOT EXISTS (
    SELECT 1
    FROM workflow_step_instance wsi
    WHERE wsi.workflow_instance_id = wi.id
      AND wsi.workflow_step_def_id = wsd.id
  );

-- ---------------------------------------------------
-- WORKFLOW TASK DEFINITIONS
-- ---------------------------------------------------
INSERT INTO workflow_task_def (
  id,
  workflow_step_def_id,
  task_name,
  assignee_type,
  assignee_role,
  is_mandatory,
  metadata,
  created_by
)
SELECT
  gen_nano_id('workflow_task_def'),
  wsd.id,
  v.task_name,
  'role',
  v.assignee_role,
  TRUE,
  '{}'::jsonb,
  'system'
FROM (
  VALUES
    ('PRF_WORKFLOW', 1, 'Draft Review - Reviewer', 'reviewer'),
    ('PRF_WORKFLOW', 2, 'Technical Review - Technical Manager', 'technical_manager'),
    ('PRF_WORKFLOW', 3, 'Final Approval - Lab Director', 'lab_director')
 ) AS v(workflow_name, step_order, task_name, assignee_role)
JOIN workflow_def wd ON wd.workflow_name = v.workflow_name
JOIN workflow_step_def wsd
  ON wsd.workflow_def_id = wd.id
 AND wsd.step_order = v.step_order
WHERE NOT EXISTS (
  SELECT 1
  FROM workflow_task_def wtd
  WHERE wtd.workflow_step_def_id = wsd.id
    AND wtd.task_name = v.task_name
);

COMMIT;
