/* =====================================================
 * 083_seed_full_demo_workflow.sql
 * Seed workflow metadata and runtime sequence trackers
 * ===================================================== */

BEGIN;

-- ---------------------------------------------------
-- BUSINESS SEQUENCE TRACKERS
-- ---------------------------------------------------
INSERT INTO id_sequence_tracker (table_name, current_seq)
SELECT v.table_name, 0
FROM (
  VALUES
    ('prf'),
    ('project'),
    ('subproject'),
    ('doc'),
    ('sample'),
    ('testSuite'),
    ('testTask'),
    ('report')
) AS v(table_name)
ON CONFLICT (table_name) DO NOTHING;

-- ---------------------------------------------------
-- STATUS LOOKUPS
-- ---------------------------------------------------
INSERT INTO prf_status (id, status_code, status_name, description, is_active, is_default, sort_order, created_by)
VALUES
  (gen_nano_id('prf_status'), 'draft', 'Draft', 'Draft PRF', TRUE, FALSE, 1, 'system'),
  (gen_nano_id('prf_status'), 'submitted', 'Submitted', 'Submitted for project conversion', TRUE, TRUE, 2, 'system'),
  (gen_nano_id('prf_status'), 'approved', 'Approved', 'Approved and converted to project', TRUE, FALSE, 3, 'system')
ON CONFLICT (status_code) DO NOTHING;

INSERT INTO project_status (id, status_code, status_name, description, is_active, is_default, sort_order, created_by)
VALUES
  (gen_nano_id('project_status'), 'initiated', 'Initiated', 'Project created from PRF', TRUE, TRUE, 1, 'system'),
  (gen_nano_id('project_status'), 'in_progress', 'In Progress', 'Project execution in progress', TRUE, FALSE, 2, 'system'),
  (gen_nano_id('project_status'), 'completed', 'Completed', 'Project completed', TRUE, FALSE, 3, 'system')
ON CONFLICT (status_code) DO NOTHING;

INSERT INTO sub_project_status (id, status_code, status_name, description, is_active, is_default, sort_order, created_by)
VALUES
  (gen_nano_id('sub_project_status'), 'queued', 'Queued', 'Queued for service execution', TRUE, TRUE, 1, 'system'),
  (gen_nano_id('sub_project_status'), 'in_progress', 'In Progress', 'Service execution in progress', TRUE, FALSE, 2, 'system'),
  (gen_nano_id('sub_project_status'), 'completed', 'Completed', 'Sub-project completed', TRUE, FALSE, 3, 'system')
ON CONFLICT (status_code) DO NOTHING;

INSERT INTO test_suite_status (id, status_code, status_name, created_by)
VALUES
  (gen_nano_id('test_suite_status'), 'pending', 'Pending', 'system'),
  (gen_nano_id('test_suite_status'), 'in_progress', 'In Progress', 'system'),
  (gen_nano_id('test_suite_status'), 'completed', 'Completed', 'system')
ON CONFLICT (status_code) DO NOTHING;

INSERT INTO test_task_status (id, status_code, status_name, created_by)
VALUES
  (gen_nano_id('test_task_status'), 'pending', 'Pending', 'system'),
  (gen_nano_id('test_task_status'), 'testing', 'Testing', 'system'),
  (gen_nano_id('test_task_status'), 'completed', 'Completed', 'system')
ON CONFLICT (status_code) DO NOTHING;

-- ---------------------------------------------------
-- WORKFLOW DEFINITIONS
-- ---------------------------------------------------
INSERT INTO workflow_def (id, workflow_name, description, created_by)
SELECT gen_nano_id('workflow_def'), v.workflow_name, v.description, 'system'
FROM (
  VALUES
    ('PRF_WORKFLOW', 'PRF approval lifecycle'),
    ('PROJECT_WORKFLOW', 'Project delivery lifecycle'),
    ('SUB_PROJECT_WORKFLOW', 'Sub-project execution lifecycle')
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
    ('PRF_WORKFLOW', 'Review Requirements', 2),
    ('PRF_WORKFLOW', 'Approve Conversion', 3),
    ('PROJECT_WORKFLOW', 'Initiation', 1),
    ('PROJECT_WORKFLOW', 'Execution', 2),
    ('PROJECT_WORKFLOW', 'Closure', 3),
    ('SUB_PROJECT_WORKFLOW', 'Prepare Service', 1),
    ('SUB_PROJECT_WORKFLOW', 'Execute Service', 2),
    ('SUB_PROJECT_WORKFLOW', 'Complete Service', 3)
) AS v(workflow_name, step_name, step_order)
JOIN workflow_def wd ON wd.workflow_name = v.workflow_name
WHERE NOT EXISTS (
  SELECT 1
  FROM workflow_step_def wsd
  WHERE wsd.workflow_def_id = wd.id
    AND wsd.step_order = v.step_order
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
    ('PRF_WORKFLOW', 1, 'Draft Intake Review', 'Customer Service Officer'),
    ('PRF_WORKFLOW', 2, 'Requirements Review', 'Project Manager'),
    ('PRF_WORKFLOW', 3, 'Conversion Approval', 'Tenant Admin'),
    ('PROJECT_WORKFLOW', 1, 'Project Kickoff', 'Project Manager'),
    ('PROJECT_WORKFLOW', 2, 'Project Follow-up', 'Customer Service Officer'),
    ('PROJECT_WORKFLOW', 3, 'Project Closure Review', 'Reviewer'),
    ('SUB_PROJECT_WORKFLOW', 1, 'Service Preparation', 'Project Manager'),
    ('SUB_PROJECT_WORKFLOW', 2, 'Service Execution', 'Engineer'),
    ('SUB_PROJECT_WORKFLOW', 3, 'Service Completion Review', 'Reviewer')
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
