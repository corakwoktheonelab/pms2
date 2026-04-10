/* =====================================================
 * 073_seed_full_demo_workflow.sql
 * Canonical demo seed for PMS/LIMS (tenant)
 * Domain data + workflow attachment
 * ===================================================== */

BEGIN;

-----------------------------------------------------
-- 1. DOMAIN DEMO DATA (MUST EXIST)
-- (Minimal demo records; expand freely later)
-----------------------------------------------------

-- PRF
INSERT INTO project_request_form (
  id, prf_code, created_by
) VALUES (
  gen_nano_id('project_request_form'),
  'PRF-DEMO-001',
  'system'
);

-- Project
INSERT INTO project (
  id, project_code, created_by
)
SELECT
  gen_nano_id('project'),
  'PROJ-DEMO-001',
  'system'
FROM project_request_form
LIMIT 1;

-- Sub-Project
INSERT INTO sub_project (
  id, sub_project_id, created_by
)
SELECT
  gen_nano_id('sub_project'),
  'SUB-DEMO-001',
  'system'
FROM project
LIMIT 1;

-- Sample
INSERT INTO sample (
  id, sample_code, created_by
)
SELECT
  gen_nano_id('sample'),
  'SAMPLE-DEMO-001',
  'system'
FROM sub_project
LIMIT 1;

-- Test Task
INSERT INTO test_task (
  id, test_task_code, created_by
)
SELECT
  gen_nano_id('test_task'),
  'TEST-DEMO-001',
  'system'
FROM sample
LIMIT 1;

-----------------------------------------------------
-- 2. BUSINESS OBJECT REGISTRY (NEW, REQUIRED)
-----------------------------------------------------

INSERT INTO business_object (object_type, table_name, record_id, created_by)
SELECT 'project_request_form','project_request_form',id,'system'
FROM project_request_form;

INSERT INTO business_object (object_type, table_name, record_id, created_by)
SELECT 'project','project',id,'system'
FROM project;

INSERT INTO business_object (object_type, table_name, record_id, created_by)
SELECT 'sub_project','sub_project',id,'system'
FROM sub_project;

INSERT INTO business_object (object_type, table_name, record_id, created_by)
SELECT 'sample','sample',id,'system'
FROM sample;

INSERT INTO business_object (object_type, table_name, record_id, created_by)
SELECT 'test_task','test_task',id,'system'
FROM test_task;

-----------------------------------------------------
-- 3. WORKFLOW DEFINITIONS
-----------------------------------------------------

INSERT INTO workflow_def (id, workflow_name, description, created_by) VALUES
(gen_nano_id('workflow_def'),'PRF Workflow','PRF approval lifecycle','system'),
(gen_nano_id('workflow_def'),'Project Workflow','Project lifecycle','system'),
(gen_nano_id('workflow_def'),'Sub-Project Workflow','Sub-project lifecycle','system'),
(gen_nano_id('workflow_def'),'Sample Workflow','Sample lifecycle','system'),
(gen_nano_id('workflow_def'),'Test Task Workflow','Test execution lifecycle','system');

-----------------------------------------------------
-- 4. WORKFLOW STEP DEFINITIONS
-----------------------------------------------------

-- PRF
INSERT INTO workflow_step_def
SELECT wf.id, s.name, 'single', s.ord, 'system'
FROM workflow_def wf
JOIN (VALUES
 ('Submit PRF',1),
 ('Review',2),
 ('Approve',3)
) s(name,ord)
ON wf.workflow_name='PRF_WORKFLOW';

-- Project
INSERT INTO workflow_step_def
SELECT wf.id, s.name, 'single', s.ord, 'system'
FROM workflow_def wf
JOIN (VALUES
 ('Initiation',1),
 ('Execution',2),
 ('Closure',3)
) s(name,ord)
ON wf.workflow_name='PROJECT_WORKFLOW';

-- Sub-Project
INSERT INTO workflow_step_def
SELECT wf.id, s.name, 'single', s.ord, 'system'
FROM workflow_def wf
JOIN (VALUES
 ('Setup',1),
 ('Work',2),
 ('Complete',3)
) s(name,ord)
ON wf.workflow_name='SUB_PROJECT_WORKFLOW';

-- Sample
INSERT INTO workflow_step_def
SELECT wf.id, s.name, 'single', s.ord, 'system'
FROM workflow_def wf
JOIN (VALUES
 ('Receive',1),
 ('Test',2),
 ('Store / Dispose',3)
) s(name,ord)
ON wf.workflow_name='SAMPLE_WORKFLOW';

-- Test Task
INSERT INTO workflow_step_def
SELECT wf.id, s.name, 'single', s.ord, 'system'
FROM workflow_def wf
JOIN (VALUES
 ('Assign',1),
 ('Execute',2),
 ('Review',3)
) s(name,ord)
ON wf.workflow_name='TEST_TASK_WORKFLOW';

-----------------------------------------------------
-- 5. WORKFLOW INSTANCES (ATTACHED TO REAL DATA)
-----------------------------------------------------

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
  'WF-'||upper(bo.object_type)||'-001',
  bo.object_type||' demo workflow',
  'in_progress',
  'system'
FROM workflow_def wf
JOIN business_object bo
  ON wf.workflow_name ILIKE '%'||replace(bo.object_type,'_',' ')||'%';

-----------------------------------------------------
-- 6. INITIAL STEP ONLY (ENGINE SAFE)
-----------------------------------------------------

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
