-- =====================================================================
-- 013-rollback-tenant-table-names-to-singular.sql
-- Roll back any pluralized tenant physical table names to singular.
-- Safe to run on databases that are already singular.
-- =====================================================================

BEGIN;

DO $$
BEGIN
  IF to_regclass('public.id_sequence_trackers') IS NOT NULL
     AND to_regclass('public.id_sequence_tracker') IS NULL THEN
    EXECUTE 'ALTER TABLE public.id_sequence_trackers RENAME TO id_sequence_tracker';
  END IF;

  IF to_regclass('public.id_sequence_tracker') IS NOT NULL THEN
    EXECUTE 'ALTER TABLE id_sequence_tracker DROP CONSTRAINT IF EXISTS id_sequence_trackers_table_name_company_code_key';
    EXECUTE 'ALTER TABLE id_sequence_tracker DROP CONSTRAINT IF EXISTS id_sequence_tracker_table_name_company_code_key';
    EXECUTE 'CREATE UNIQUE INDEX IF NOT EXISTS uq_id_sequence_tracker_table_name ON id_sequence_tracker(table_name)';
    EXECUTE 'CREATE INDEX IF NOT EXISTS idx_idseqtracker_table ON id_sequence_tracker(table_name)';
  END IF;
END $$;

DO $$
DECLARE
  rename_pairs text[][] := ARRAY[
    ARRAY['standards', 'standard'],
    ARRAY['document_types', 'document_type'],
    ARRAY['required_documents_for_standards', 'required_document_for_standard'],
    ARRAY['uploaded_documents', 'uploaded_document'],
    ARRAY['business_objects', 'business_object'],
    ARRAY['system_identities', 'system_identity'],
    ARRAY['tenant_users', 'tenant_user'],
    ARRAY['persons', 'personal'],
    ARRAY['departments', 'department'],
    ARRAY['person_departments', 'personal_department'],
    ARRAY['roles', 'role'],
    ARRAY['permissions', 'permission'],
    ARRAY['role_permissions', 'role_permission'],
    ARRAY['user_roles', 'user_role'],
    ARRAY['user_permissions', 'user_permission'],
    ARRAY['workflow_definitions', 'workflow_def'],
    ARRAY['workflow_step_definitions', 'workflow_step_def'],
    ARRAY['workflow_instances', 'workflow_instance'],
    ARRAY['workflow_step_instances', 'workflow_step_instance'],
    ARRAY['workflow_task_definitions', 'workflow_task_def'],
    ARRAY['workflow_tasks', 'workflow_task'],
    ARRAY['delegations', 'delegation'],
    ARRAY['shifts', 'shift'],
    ARRAY['person_shifts', 'personal_shift'],
    ARRAY['calendar_exceptions', 'calendar_exception'],
    ARRAY['leave_types', 'leave_type'],
    ARRAY['leave_requests', 'leave_request'],
    ARRAY['project_request_forms', 'project_request_form'],
    ARRAY['prf_statuses', 'prf_status'],
    ARRAY['project_statuses', 'project_status'],
    ARRAY['sub_project_statuses', 'sub_project_status'],
    ARRAY['status_histories', 'status_history'],
    ARRAY['projects', 'project'],
    ARRAY['sub_projects', 'sub_project'],
    ARRAY['service_and_country_catalogs', 'service_and_country_catalog'],
    ARRAY['sub_project_document_templates', 'sub_project_document_template'],
    ARRAY['documents', 'document'],
    ARRAY['sub_project_document_requirements', 'sub_project_document_requirement'],
    ARRAY['samples', 'sample'],
    ARRAY['sample_events', 'sample_event'],
    ARRAY['equipment_calibrations', 'equipment_calibration'],
    ARRAY['equipment_maintenances', 'equipment_maintenance'],
    ARRAY['test_standards', 'test_standard'],
    ARRAY['standard_test_engineers', 'standard_test_engineer'],
    ARRAY['standard_project_engineers', 'standard_project_engineer'],
    ARRAY['standard_reviewers', 'standard_reviewer'],
    ARRAY['test_items', 'test_item'],
    ARRAY['test_suites', 'test_suite'],
    ARRAY['test_suite_items', 'test_suite_item'],
    ARRAY['test_tasks', 'test_task'],
    ARRAY['test_reports', 'test_report'],
    ARRAY['sub_project_test_suites', 'sub_project_test_suite'],
    ARRAY['test_suite_statuses', 'test_suite_status'],
    ARRAY['test_task_statuses', 'test_task_status']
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
    ARRAY['standards', 'standard'],
    ARRAY['document_types', 'document_type'],
    ARRAY['required_documents_for_standards', 'required_document_for_standard'],
    ARRAY['uploaded_documents', 'uploaded_document'],
    ARRAY['business_objects', 'business_object'],
    ARRAY['system_identities', 'system_identity'],
    ARRAY['tenant_users', 'tenant_user'],
    ARRAY['persons', 'personal'],
    ARRAY['departments', 'department'],
    ARRAY['person_departments', 'personal_department'],
    ARRAY['roles', 'role'],
    ARRAY['permissions', 'permission'],
    ARRAY['role_permissions', 'role_permission'],
    ARRAY['user_roles', 'user_role'],
    ARRAY['user_permissions', 'user_permission'],
    ARRAY['workflow_definitions', 'workflow_def'],
    ARRAY['workflow_step_definitions', 'workflow_step_def'],
    ARRAY['workflow_instances', 'workflow_instance'],
    ARRAY['workflow_step_instances', 'workflow_step_instance'],
    ARRAY['workflow_task_definitions', 'workflow_task_def'],
    ARRAY['workflow_tasks', 'workflow_task'],
    ARRAY['delegations', 'delegation'],
    ARRAY['shifts', 'shift'],
    ARRAY['person_shifts', 'personal_shift'],
    ARRAY['calendar_exceptions', 'calendar_exception'],
    ARRAY['leave_types', 'leave_type'],
    ARRAY['leave_requests', 'leave_request'],
    ARRAY['project_request_forms', 'project_request_form'],
    ARRAY['prf_statuses', 'prf_status'],
    ARRAY['project_statuses', 'project_status'],
    ARRAY['sub_project_statuses', 'sub_project_status'],
    ARRAY['status_histories', 'status_history'],
    ARRAY['projects', 'project'],
    ARRAY['sub_projects', 'sub_project'],
    ARRAY['service_and_country_catalogs', 'service_and_country_catalog'],
    ARRAY['sub_project_document_templates', 'sub_project_document_template'],
    ARRAY['documents', 'document'],
    ARRAY['sub_project_document_requirements', 'sub_project_document_requirement'],
    ARRAY['samples', 'sample'],
    ARRAY['sample_events', 'sample_event'],
    ARRAY['equipment_calibrations', 'equipment_calibration'],
    ARRAY['equipment_maintenances', 'equipment_maintenance'],
    ARRAY['test_standards', 'test_standard'],
    ARRAY['standard_test_engineers', 'standard_test_engineer'],
    ARRAY['standard_project_engineers', 'standard_project_engineer'],
    ARRAY['standard_reviewers', 'standard_reviewer'],
    ARRAY['test_items', 'test_item'],
    ARRAY['test_suites', 'test_suite'],
    ARRAY['test_suite_items', 'test_suite_item'],
    ARRAY['test_tasks', 'test_task'],
    ARRAY['test_reports', 'test_report'],
    ARRAY['sub_project_test_suites', 'sub_project_test_suite'],
    ARRAY['test_suite_statuses', 'test_suite_status'],
    ARRAY['test_task_statuses', 'test_task_status']
  ];
  pair text[];
BEGIN
  IF to_regclass('public.id_sequence_tracker') IS NULL THEN
    RETURN;
  END IF;

  FOREACH pair SLICE 1 IN ARRAY tracker_pairs LOOP
    UPDATE id_sequence_tracker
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
  FROM id_sequence_tracker
  WHERE table_name = tbl;

  IF NOT FOUND THEN
    seq_val := 1;
    INSERT INTO id_sequence_tracker (table_name, current_seq)
    VALUES (tbl, seq_val);
  ELSE
    IF last_reset < CURRENT_DATE THEN
      seq_val := 1;
    ELSE
      seq_val := seq_val + 1;
    END IF;

    UPDATE id_sequence_tracker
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
    ARRAY['standard', 'standard'],
    ARRAY['document_type', 'document_type'],
    ARRAY['required_document_for_standard', 'required_document_for_standard'],
    ARRAY['uploaded_document', 'uploaded_document'],
    ARRAY['business_object', 'business_object'],
    ARRAY['system_identity', 'system_identity'],
    ARRAY['tenant_user', 'tenant_user'],
    ARRAY['personal', 'personal'],
    ARRAY['department', 'department'],
    ARRAY['personal_department', 'personal_department'],
    ARRAY['role', 'role'],
    ARRAY['permission', 'permission'],
    ARRAY['role_permission', 'role_permission'],
    ARRAY['user_role', 'user_role'],
    ARRAY['user_permission', 'user_permission'],
    ARRAY['workflow_def', 'workflow_def'],
    ARRAY['workflow_step_def', 'workflow_step_def'],
    ARRAY['workflow_instance', 'workflow_instance'],
    ARRAY['workflow_step_instance', 'workflow_step_instance'],
    ARRAY['workflow_task_def', 'workflow_task_def'],
    ARRAY['workflow_task', 'workflow_task'],
    ARRAY['delegation', 'delegation'],
    ARRAY['shift', 'shift'],
    ARRAY['personal_shift', 'personal_shift'],
    ARRAY['calendar_exception', 'calendar_exception'],
    ARRAY['leave_type', 'leave_type'],
    ARRAY['leave_request', 'leave_request'],
    ARRAY['project_request_form', 'project_request_form'],
    ARRAY['prf_status', 'prf_status'],
    ARRAY['project_status', 'project_status'],
    ARRAY['sub_project_status', 'sub_project_status'],
    ARRAY['status_history', 'status_history'],
    ARRAY['project', 'project'],
    ARRAY['sub_project', 'sub_project'],
    ARRAY['service_and_country_catalog', 'service_and_country_catalog'],
    ARRAY['sub_project_document_template', 'sub_project_document_template'],
    ARRAY['document', 'document'],
    ARRAY['sub_project_document_requirement', 'sub_project_document_requirement'],
    ARRAY['sample', 'sample'],
    ARRAY['sample_event', 'sample_event'],
    ARRAY['equipment_calibration', 'equipment_calibration'],
    ARRAY['equipment_maintenance', 'equipment_maintenance'],
    ARRAY['test_standard', 'test_standard'],
    ARRAY['standard_test_engineer', 'standard_test_engineer'],
    ARRAY['standard_project_engineer', 'standard_project_engineer'],
    ARRAY['standard_reviewer', 'standard_reviewer'],
    ARRAY['test_item', 'test_item'],
    ARRAY['test_suite', 'test_suite'],
    ARRAY['test_suite_item', 'test_suite_item'],
    ARRAY['test_task', 'test_task'],
    ARRAY['test_report', 'test_report'],
    ARRAY['sub_project_test_suite', 'sub_project_test_suite'],
    ARRAY['test_suite_status', 'test_suite_status'],
    ARRAY['test_task_status', 'test_task_status']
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
