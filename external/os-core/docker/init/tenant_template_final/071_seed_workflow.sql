/* =====================================================
 * 073_seed_full_demo_workflow.sql
 * Demo workflow seed aligned with PMS 2.0 workflow engine
 * ===================================================== */

BEGIN;

-----------------------------------------------------
-- CLEAN DEMO DATA (SAFE)
-----------------------------------------------------
DELETE FROM workflow_step_instance WHERE created_by = 'system';
DELETE FROM workflow_instance      WHERE created_by = 'system';
DELETE FROM workflow_step_def      WHERE created_by = 'system';
DELETE FROM workflow_def           WHERE created_by = 'system';
DELETE FROM business_object        WHERE created_by = 'system';

-- ---------------------------------------------------
-- BUSINESS OBJECT (DEMO)
-- ---------------------------------------------------
BEGIN;

-- --------------------------------------------------
-- BUSINESS OBJECT REGISTRY
-- --------------------------------------------------
BEGIN;

-- --------------------------------------------------
-- BUSINESS OBJECT REGISTRY
-- --------------------------------------------------
INSERT INTO business_object (object_type, table_name, record_id, created_by)
SELECT 'project','project',id,'system'
FROM project;

INSERT INTO business_object (object_type, table_name, record_id, created_by)
SELECT 'sub_project','sub_project',id,'system'
FROM sub_project;

-- --------------------------------------------------
-- WORKFLOW DEF
-- --------------------------------------------------
WITH wf AS (
  INSERT INTO workflow_def (
    id, workflow_name, description, created_by
  ) VALUES (
    gen_nano_id('workflow'),
    'PROJECT_WORKFLOW',
    'Project lifecycle',
    'system'
  )
  RETURNING id
)
INSERT INTO workflow_step_def (
  workflow_def_id, step_name, step_type, step_order, created_by
)
SELECT wf.id, s.name, 'single', s.ord, 'system'
FROM wf
JOIN (VALUES
 ('Initiation',1),
 ('Execution',2),
 ('Closure',3)
) s(name,ord) ON true;

-- --------------------------------------------------
-- WORKFLOW INSTANCE (ATTACH)
-- --------------------------------------------------
INSERT INTO workflow_instance (
  workflow_def_id,
  business_object_id,
  instance_code,
  instance_name,
  status,
  created_by
)
SELECT
  wf.id,
  bo.id,
  'WF-PROJECT-001',
  'Project Demo Workflow',
  'in_progress',
  'system'
FROM workflow_def wf
JOIN business_object bo
  ON bo.object_type = 'project'
WHERE wf.workflow_name = 'PROJECT_WORKFLOW';

-- --------------------------------------------------
-- INITIAL STEP
-- --------------------------------------------------
INSERT INTO workflow_step_instance (
  workflow_instance_id,
  workflow_step_def_id,
  status,
  created_by
)
SELECT
  wi.id,
  wsd.id,
  'in_progress',
  'system'
FROM workflow_instance wi
JOIN workflow_step_def wsd
  ON wsd.workflow_def_id = wi.workflow_def_id
WHERE wsd.step_order = 1;

COMMIT;
-- ============================================================