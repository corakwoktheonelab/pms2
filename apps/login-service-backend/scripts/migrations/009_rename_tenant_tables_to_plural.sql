-- =====================================================================
-- 009_rename_tenant_tables_to_plural.sql
-- Align tenant physical table names with the naming policy.
-- =====================================================================

BEGIN;

DO $$
BEGIN
  IF to_regclass('public.id_sequence_tracker') IS NOT NULL
     AND to_regclass('public.id_sequence_trackers') IS NULL THEN
    EXECUTE 'ALTER TABLE public.id_sequence_tracker RENAME TO id_sequence_trackers';
  END IF;

  IF to_regclass('public.id_sequence_trackers') IS NULL THEN
    RETURN;
  END IF;

  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'id_sequence_trackers'
      AND column_name = 'company_code'
  ) THEN
    EXECUTE $sql$
      CREATE TEMP TABLE tmp_id_sequence_trackers AS
      SELECT MIN(id) AS id,
             table_name,
             MAX(current_seq) AS current_seq,
             MIN(created_at) AS created_at,
             MAX(updated_at) AS updated_at
      FROM id_sequence_trackers
      GROUP BY table_name
    $sql$;

    EXECUTE 'TRUNCATE TABLE id_sequence_trackers';
    EXECUTE $sql$
      INSERT INTO id_sequence_trackers (id, table_name, current_seq, created_at, updated_at)
      SELECT id, table_name, current_seq, created_at, updated_at
      FROM tmp_id_sequence_trackers
    $sql$;
    EXECUTE 'DROP TABLE tmp_id_sequence_trackers';
    EXECUTE 'ALTER TABLE id_sequence_trackers DROP COLUMN IF EXISTS company_code';
  END IF;

  EXECUTE 'ALTER TABLE id_sequence_trackers DROP CONSTRAINT IF EXISTS id_sequence_trackers_table_name_company_code_key';
  EXECUTE 'ALTER TABLE id_sequence_trackers DROP CONSTRAINT IF EXISTS id_sequence_tracker_table_name_company_code_key';
  EXECUTE 'CREATE UNIQUE INDEX IF NOT EXISTS uq_id_sequence_trackers_table_name ON id_sequence_trackers(table_name)';
  EXECUTE 'CREATE INDEX IF NOT EXISTS idx_idseqtracker_table ON id_sequence_trackers(table_name)';
END $$;

DO $$
DECLARE
  rename_pairs text[][] := ARRAY[
    ARRAY['standard', 'standards'],
    ARRAY['document_type', 'document_types'],
    ARRAY['required_document_for_standard', 'required_documents_for_standards'],
    ARRAY['uploaded_document', 'uploaded_documents'],
    ARRAY['business_object', 'business_objects'],
    ARRAY['system_identity', 'system_identities'],
    ARRAY['tenant_user', 'tenant_users'],
    ARRAY['personal', 'persons'],
    ARRAY['department', 'departments'],
    ARRAY['personal_department', 'person_departments'],
    ARRAY['role', 'roles'],
    ARRAY['permission', 'permissions'],
    ARRAY['role_permission', 'role_permissions'],
    ARRAY['user_role', 'user_roles'],
    ARRAY['user_permission', 'user_permissions'],
    ARRAY['workflow_def', 'workflow_definitions'],
    ARRAY['workflow_step_def', 'workflow_step_definitions'],
    ARRAY['workflow_instance', 'workflow_instances'],
    ARRAY['workflow_step_instance', 'workflow_step_instances'],
    ARRAY['workflow_task_def', 'workflow_task_definitions'],
    ARRAY['workflow_task', 'workflow_tasks'],
    ARRAY['delegation', 'delegations'],
    ARRAY['shift', 'shifts'],
    ARRAY['personal_shift', 'person_shifts'],
    ARRAY['calendar_exception', 'calendar_exceptions'],
    ARRAY['leave_type', 'leave_types'],
    ARRAY['leave_request', 'leave_requests'],
    ARRAY['project_request_form', 'project_request_forms'],
    ARRAY['prf_status', 'prf_statuses'],
    ARRAY['project_status', 'project_statuses'],
    ARRAY['sub_project_status', 'sub_project_statuses'],
    ARRAY['status_history', 'status_histories'],
    ARRAY['project', 'projects'],
    ARRAY['sub_project', 'sub_projects'],
    ARRAY['service_and_country_catalog', 'service_and_country_catalogs'],
    ARRAY['sub_project_document_template', 'sub_project_document_templates'],
    ARRAY['document', 'documents'],
    ARRAY['sub_project_document_requirement', 'sub_project_document_requirements'],
    ARRAY['sample', 'samples'],
    ARRAY['sample_event', 'sample_events'],
    ARRAY['equipment_calibration', 'equipment_calibrations'],
    ARRAY['equipment_maintenance', 'equipment_maintenances'],
    ARRAY['test_standard', 'test_standards'],
    ARRAY['standard_test_engineer', 'standard_test_engineers'],
    ARRAY['standard_project_engineer', 'standard_project_engineers'],
    ARRAY['standard_reviewer', 'standard_reviewers'],
    ARRAY['test_item', 'test_items'],
    ARRAY['test_suite', 'test_suites'],
    ARRAY['test_suite_item', 'test_suite_items'],
    ARRAY['test_task', 'test_tasks'],
    ARRAY['test_report', 'test_reports'],
    ARRAY['sub_project_test_suite', 'sub_project_test_suites'],
    ARRAY['test_suite_status', 'test_suite_statuses'],
    ARRAY['test_task_status', 'test_task_statuses']
  ];
  pair text[];
BEGIN
  FOREACH pair SLICE 1 IN ARRAY rename_pairs LOOP
    IF to_regclass(format('public.%I', pair[1])) IS NOT NULL
       AND to_regclass(format('public.%I', pair[2])) IS NULL THEN
      EXECUTE format('ALTER TABLE public.%I RENAME TO %I', pair[1], pair[2]);
    END IF;
  END LOOP;
END $$;

DO $$
DECLARE
  tracker_pairs text[][] := ARRAY[
    ARRAY['standard', 'standards'],
    ARRAY['document_type', 'document_types'],
    ARRAY['required_document_for_standard', 'required_documents_for_standards'],
    ARRAY['uploaded_document', 'uploaded_documents'],
    ARRAY['business_object', 'business_objects'],
    ARRAY['system_identity', 'system_identities'],
    ARRAY['tenant_user', 'tenant_users'],
    ARRAY['personal', 'persons'],
    ARRAY['department', 'departments'],
    ARRAY['personal_department', 'person_departments'],
    ARRAY['role', 'roles'],
    ARRAY['permission', 'permissions'],
    ARRAY['role_permission', 'role_permissions'],
    ARRAY['user_role', 'user_roles'],
    ARRAY['user_permission', 'user_permissions'],
    ARRAY['workflow_def', 'workflow_definitions'],
    ARRAY['workflow_step_def', 'workflow_step_definitions'],
    ARRAY['workflow_instance', 'workflow_instances'],
    ARRAY['workflow_step_instance', 'workflow_step_instances'],
    ARRAY['workflow_task_def', 'workflow_task_definitions'],
    ARRAY['workflow_task', 'workflow_tasks'],
    ARRAY['delegation', 'delegations'],
    ARRAY['shift', 'shifts'],
    ARRAY['personal_shift', 'person_shifts'],
    ARRAY['calendar_exception', 'calendar_exceptions'],
    ARRAY['leave_type', 'leave_types'],
    ARRAY['leave_request', 'leave_requests'],
    ARRAY['project_request_form', 'project_request_forms'],
    ARRAY['prf_status', 'prf_statuses'],
    ARRAY['project_status', 'project_statuses'],
    ARRAY['sub_project_status', 'sub_project_statuses'],
    ARRAY['status_history', 'status_histories'],
    ARRAY['project', 'projects'],
    ARRAY['sub_project', 'sub_projects'],
    ARRAY['service_and_country_catalog', 'service_and_country_catalogs'],
    ARRAY['sub_project_document_template', 'sub_project_document_templates'],
    ARRAY['document', 'documents'],
    ARRAY['sub_project_document_requirement', 'sub_project_document_requirements'],
    ARRAY['sample', 'samples'],
    ARRAY['sample_event', 'sample_events'],
    ARRAY['equipment_calibration', 'equipment_calibrations'],
    ARRAY['equipment_maintenance', 'equipment_maintenances'],
    ARRAY['test_standard', 'test_standards'],
    ARRAY['standard_test_engineer', 'standard_test_engineers'],
    ARRAY['standard_project_engineer', 'standard_project_engineers'],
    ARRAY['standard_reviewer', 'standard_reviewers'],
    ARRAY['test_item', 'test_items'],
    ARRAY['test_suite', 'test_suites'],
    ARRAY['test_suite_item', 'test_suite_items'],
    ARRAY['test_task', 'test_tasks'],
    ARRAY['test_report', 'test_reports'],
    ARRAY['sub_project_test_suite', 'sub_project_test_suites'],
    ARRAY['test_suite_status', 'test_suite_statuses'],
    ARRAY['test_task_status', 'test_task_statuses'],
    ARRAY['req_doc_for_standard', 'required_documents_for_standards'],
    ARRAY['uploaded_doc', 'uploaded_documents'],
    ARRAY['person', 'persons'],
    ARRAY['dept', 'departments'],
    ARRAY['equip_cal', 'equipment_calibrations'],
    ARRAY['equip_maint', 'equipment_maintenances'],
    ARRAY['std_test_eng', 'standard_test_engineers'],
    ARRAY['std_proj_eng', 'standard_project_engineers'],
    ARRAY['std_reviewer', 'standard_reviewers'],
    ARRAY['subproj_doc_req', 'sub_project_document_requirements'],
    ARRAY['subproj_suite', 'sub_project_test_suites']
  ];
  pair text[];
BEGIN
  IF to_regclass('public.id_sequence_trackers') IS NULL THEN
    RETURN;
  END IF;

  FOREACH pair SLICE 1 IN ARRAY tracker_pairs LOOP
    UPDATE id_sequence_trackers
    SET table_name = pair[2],
        updated_at = now()
    WHERE table_name = pair[1];
  END LOOP;
END $$;

CREATE OR REPLACE FUNCTION gen_nano_id(tbl TEXT)
RETURNS TEXT
LANGUAGE plpgsql
AS $$
DECLARE
  seq_val BIGINT;
  last_reset DATE;
  ymd TEXT := to_char(now(), 'YYYYMMDD');
  padded TEXT;
BEGIN
  SELECT current_seq, date_trunc('day', updated_at)::date
  INTO seq_val, last_reset
  FROM id_sequence_trackers
  WHERE table_name = tbl;

  IF NOT FOUND THEN
    seq_val := 1;
    INSERT INTO id_sequence_trackers (table_name, current_seq)
    VALUES (tbl, seq_val);
  ELSE
    IF last_reset < CURRENT_DATE THEN
      seq_val := 1;
    ELSE
      seq_val := seq_val + 1;
    END IF;

    UPDATE id_sequence_trackers
      SET current_seq = seq_val,
          updated_at = now()
      WHERE table_name = tbl;
  END IF;

  padded := LPAD(seq_val::TEXT, 5, '0');
  RETURN tbl || '_' || ymd || '_' || padded;
END $$;

DO $$
DECLARE
  default_pairs text[][] := ARRAY[
    ARRAY['tenant_users', 'tenant_users'],
    ARRAY['persons', 'persons'],
    ARRAY['departments', 'departments'],
    ARRAY['roles', 'roles'],
    ARRAY['permissions', 'permissions'],
    ARRAY['role_permissions', 'role_permissions'],
    ARRAY['user_roles', 'user_roles'],
    ARRAY['user_permissions', 'user_permissions'],
    ARRAY['workflow_definitions', 'workflow_definitions'],
    ARRAY['workflow_step_definitions', 'workflow_step_definitions'],
    ARRAY['workflow_instances', 'workflow_instances'],
    ARRAY['workflow_step_instances', 'workflow_step_instances'],
    ARRAY['workflow_tasks', 'workflow_tasks'],
    ARRAY['workflow_task_definitions', 'workflow_task_definitions'],
    ARRAY['delegations', 'delegations'],
    ARRAY['shifts', 'shifts'],
    ARRAY['person_shifts', 'person_shifts'],
    ARRAY['calendar_exceptions', 'calendar_exceptions'],
    ARRAY['leave_types', 'leave_types'],
    ARRAY['leave_requests', 'leave_requests'],
    ARRAY['project_request_forms', 'project_request_forms'],
    ARRAY['projects', 'projects'],
    ARRAY['prf_statuses', 'prf_statuses'],
    ARRAY['project_statuses', 'project_statuses'],
    ARRAY['sub_project_statuses', 'sub_project_statuses'],
    ARRAY['status_histories', 'status_histories'],
    ARRAY['sub_projects', 'sub_projects'],
    ARRAY['service_and_country_catalogs', 'service_and_country_catalogs'],
    ARRAY['sub_project_document_templates', 'sub_project_document_templates'],
    ARRAY['documents', 'documents'],
    ARRAY['sub_project_document_requirements', 'sub_project_document_requirements'],
    ARRAY['samples', 'samples'],
    ARRAY['sample_events', 'sample_events'],
    ARRAY['equipment', 'equipment'],
    ARRAY['equipment_calibrations', 'equipment_calibrations'],
    ARRAY['equipment_maintenances', 'equipment_maintenances'],
    ARRAY['test_standards', 'test_standards'],
    ARRAY['standard_test_engineers', 'standard_test_engineers'],
    ARRAY['standard_project_engineers', 'standard_project_engineers'],
    ARRAY['standard_reviewers', 'standard_reviewers'],
    ARRAY['test_items', 'test_items'],
    ARRAY['test_suites', 'test_suites'],
    ARRAY['test_suite_items', 'test_suite_items'],
    ARRAY['test_tasks', 'test_tasks'],
    ARRAY['test_reports', 'test_reports'],
    ARRAY['sub_project_test_suites', 'sub_project_test_suites'],
    ARRAY['test_suite_statuses', 'test_suite_statuses'],
    ARRAY['test_task_statuses', 'test_task_statuses']
  ];
  pair text[];
BEGIN
  FOREACH pair SLICE 1 IN ARRAY default_pairs LOOP
    IF to_regclass(format('public.%I', pair[1])) IS NOT NULL
       AND EXISTS (
         SELECT 1
         FROM information_schema.columns
         WHERE table_schema = 'public'
           AND table_name = pair[1]
           AND column_name = 'id'
       ) THEN
      EXECUTE format(
        'ALTER TABLE public.%I ALTER COLUMN id SET DEFAULT gen_nano_id(%L)',
        pair[1],
        pair[2]
      );
    END IF;
  END LOOP;
END $$;

COMMIT;
