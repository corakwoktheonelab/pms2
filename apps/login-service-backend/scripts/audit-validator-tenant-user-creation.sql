-- =============================================================
-- TENANT / CENTRAL DATABASE STRUCTURE VALIDATOR
-- Purpose: Validate the current central schema or tenant_template_final schema
-- Version: 2.0.0
-- =============================================================

DO $$
DECLARE
  v_missing_tables TEXT[] := ARRAY[]::TEXT[];
  v_missing_columns TEXT[] := ARRAY[]::TEXT[];
  v_missing_indexes TEXT[] := ARRAY[]::TEXT[];
  v_missing_constraints TEXT[] := ARRAY[]::TEXT[];
  v_validation_errors TEXT[] := ARRAY[]::TEXT[];
  v_table_name TEXT;
  v_column_name TEXT;
  v_index_name TEXT;
  v_constraint_name TEXT;
  v_error_count INTEGER := 0;
  v_is_central BOOLEAN := EXISTS (
    SELECT 1
    FROM information_schema.tables
    WHERE table_schema = 'public'
      AND table_name = 'tenant_registries'
  );
  v_is_tenant BOOLEAN := EXISTS (
    SELECT 1
    FROM information_schema.tables
    WHERE table_schema = 'public'
      AND table_name = 'tenant_users'
  );
BEGIN
  IF v_is_central THEN
    FOREACH v_table_name IN ARRAY ARRAY[
      'tenant_registries',
      'central_users',
      'tenant_licenses',
      'tenant_user_approval_requests',
      'tenant_db_provisions',
      'central_audit_logs'
    ] LOOP
      IF NOT EXISTS (
        SELECT 1
        FROM information_schema.tables
        WHERE table_schema = 'public'
          AND table_name = v_table_name
      ) THEN
        v_missing_tables := array_append(v_missing_tables, 'public.' || v_table_name);
        v_error_count := v_error_count + 1;
      END IF;
    END LOOP;

    FOREACH v_column_name IN ARRAY ARRAY[
      'company_code',
      'contact_person_name',
      'contact_phone_number',
      'plan',
      'db_ownership',
      'db_name'
    ] LOOP
      IF NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'tenant_registries'
          AND column_name = v_column_name
      ) THEN
        v_missing_columns := array_append(v_missing_columns, 'tenant_registry.' || v_column_name);
        v_error_count := v_error_count + 1;
      END IF;
    END LOOP;

    FOREACH v_column_name IN ARRAY ARRAY[
      'email',
      'company_code',
      'login_id'
    ] LOOP
      IF NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'central_users'
          AND column_name = v_column_name
      ) THEN
        v_missing_columns := array_append(v_missing_columns, 'central_user.' || v_column_name);
        v_error_count := v_error_count + 1;
      END IF;
    END LOOP;

    FOREACH v_column_name IN ARRAY ARRAY[
      'tenant_id',
      'status',
      'modules'
    ] LOOP
      IF NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'tenant_licenses'
          AND column_name = v_column_name
      ) THEN
        v_missing_columns := array_append(v_missing_columns, 'tenant_license.' || v_column_name);
        v_error_count := v_error_count + 1;
      END IF;
    END LOOP;

    FOREACH v_column_name IN ARRAY ARRAY[
      'company_code',
      'payload',
      'status'
    ] LOOP
      IF NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'tenant_user_approval_requests'
          AND column_name = v_column_name
      ) THEN
        v_missing_columns := array_append(v_missing_columns, 'tenant_user_approval_request.' || v_column_name);
        v_error_count := v_error_count + 1;
      END IF;
    END LOOP;

    FOREACH v_column_name IN ARRAY ARRAY[
      'tenant_id',
      'company_code',
      'db_name',
      'db_host',
      'status'
    ] LOOP
      IF NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'tenant_db_provisions'
          AND column_name = v_column_name
      ) THEN
        v_missing_columns := array_append(v_missing_columns, 'tenant_db_provision.' || v_column_name);
        v_error_count := v_error_count + 1;
      END IF;
    END LOOP;

    FOREACH v_column_name IN ARRAY ARRAY[
      'event_type',
      'summary',
      'event_time',
      'metadata',
      'created_at'
    ] LOOP
      IF NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'central_audit_logs'
          AND column_name = v_column_name
      ) THEN
        v_missing_columns := array_append(v_missing_columns, 'central_audit_logs.' || v_column_name);
        v_error_count := v_error_count + 1;
      END IF;
    END LOOP;
  ELSIF v_is_tenant THEN
    FOREACH v_table_name IN ARRAY ARRAY[
      'id_sequence_trackers',
      'tenant_audit_logs',
      'tenant_settings',
      'system_identities',
      'tenant_users',
      'persons',
      'roles',
      'permissions',
      'role_permissions',
      'user_roles',
      'user_permissions',
      'workflow_definitions',
      'workflow_step_definitions',
      'workflow_instances',
      'workflow_step_instances',
      'workflow_task_definitions',
      'project_request_forms',
      'projects',
      'sub_projects',
      'samples',
      'equipment',
      'test_standards',
      'test_items',
      'test_suites',
      'test_tasks'
    ] LOOP
      IF NOT EXISTS (
        SELECT 1
        FROM information_schema.tables
        WHERE table_schema = 'public'
          AND table_name = v_table_name
      ) THEN
        v_missing_tables := array_append(v_missing_tables, 'public.' || v_table_name);
        v_error_count := v_error_count + 1;
      END IF;
    END LOOP;

    FOREACH v_column_name IN ARRAY ARRAY[
      'id',
      'central_user_id',
      'central_user_email',
      'roles',
      'status'
    ] LOOP
      IF NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'tenant_users'
          AND column_name = v_column_name
      ) THEN
        v_missing_columns := array_append(v_missing_columns, 'tenant_user.' || v_column_name);
        v_error_count := v_error_count + 1;
      END IF;
    END LOOP;

    FOREACH v_column_name IN ARRAY ARRAY[
      'id',
      'first_name',
      'last_name',
      'display_name',
      'tenant_user_id'
    ] LOOP
      IF NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'persons'
          AND column_name = v_column_name
      ) THEN
        v_missing_columns := array_append(v_missing_columns, 'personal.' || v_column_name);
        v_error_count := v_error_count + 1;
      END IF;
    END LOOP;

    FOREACH v_column_name IN ARRAY ARRAY[
      'id',
      'personal_id',
      'role_id'
    ] LOOP
      IF NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'user_roles'
          AND column_name = v_column_name
      ) THEN
        v_missing_columns := array_append(v_missing_columns, 'user_role.' || v_column_name);
        v_error_count := v_error_count + 1;
      END IF;
    END LOOP;

    FOREACH v_column_name IN ARRAY ARRAY[
      'id',
      'personal_id',
      'permission_name',
      'granted_by',
      'granted_at',
      'is_active'
    ] LOOP
      IF NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'user_permissions'
          AND column_name = v_column_name
      ) THEN
        v_missing_columns := array_append(v_missing_columns, 'user_permission.' || v_column_name);
        v_error_count := v_error_count + 1;
      END IF;
    END LOOP;

    FOREACH v_column_name IN ARRAY ARRAY[
      'id',
      'action',
      'table_name',
      'record_id',
      'old_data',
      'new_data',
      'performed_by',
      'performed_at'
    ] LOOP
      IF NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'tenant_audit_logs'
          AND column_name = v_column_name
      ) THEN
        v_missing_columns := array_append(v_missing_columns, 'tenant_audit_logs.' || v_column_name);
        v_error_count := v_error_count + 1;
      END IF;
    END LOOP;

    FOREACH v_column_name IN ARRAY ARRAY[
      'id',
      'company_code',
      'enabled_modules'
    ] LOOP
      IF NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'tenant_settings'
          AND column_name = v_column_name
      ) THEN
        v_missing_columns := array_append(v_missing_columns, 'tenant_settings.' || v_column_name);
        v_error_count := v_error_count + 1;
      END IF;
    END LOOP;

    FOREACH v_column_name IN ARRAY ARRAY[
      'workflow_name'
    ] LOOP
      IF NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'workflow_definitions'
          AND column_name = v_column_name
      ) THEN
        v_missing_columns := array_append(v_missing_columns, 'workflow_def.' || v_column_name);
        v_error_count := v_error_count + 1;
      END IF;
    END LOOP;

    FOREACH v_column_name IN ARRAY ARRAY[
      'workflow_def_id',
      'business_object_id',
      'owner_personal_id',
      'instance_code',
      'status'
    ] LOOP
      IF NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'workflow_instances'
          AND column_name = v_column_name
      ) THEN
        v_missing_columns := array_append(v_missing_columns, 'workflow_instance.' || v_column_name);
        v_error_count := v_error_count + 1;
      END IF;
    END LOOP;

    FOREACH v_index_name IN ARRAY ARRAY[
      'idx_idseqtracker_table',
      'idx_tenant_audit_logs_table',
      'idx_tenant_audit_logs_record',
      'idx_tenant_audit_logs_performed_time',
      'idx_user_permission_personal_id',
      'idx_user_permission_name',
      'idx_user_permission_active',
      'idx_project_code',
      'idx_sample_code',
      'idx_equipment_code',
      'idx_test_item_standard',
      'idx_test_task_suite'
    ] LOOP
      IF NOT EXISTS (
        SELECT 1
        FROM pg_indexes
        WHERE schemaname = 'public'
          AND indexname = v_index_name
      ) THEN
        v_missing_indexes := array_append(v_missing_indexes, v_index_name);
        v_error_count := v_error_count + 1;
      END IF;
    END LOOP;

    FOREACH v_constraint_name IN ARRAY ARRAY[
      'fk_tenant_personal_user',
      'fk_user_role_personal',
      'fk_user_role_role',
      'fk_user_permission_personal',
      'fk_role_permission_role',
      'fk_role_permission_permission'
    ] LOOP
      IF NOT EXISTS (
        SELECT 1
        FROM information_schema.table_constraints
        WHERE table_schema = 'public'
          AND constraint_name = v_constraint_name
      ) THEN
        v_missing_constraints := array_append(v_missing_constraints, v_constraint_name);
        v_error_count := v_error_count + 1;
      END IF;
    END LOOP;

    IF NOT EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'trg_insert_audit_log') THEN
      v_validation_errors := array_append(v_validation_errors, 'Missing trigger function: trg_insert_audit_log');
      v_error_count := v_error_count + 1;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'trg_set_audit_user') THEN
      v_validation_errors := array_append(v_validation_errors, 'Missing trigger function: trg_set_audit_user');
      v_error_count := v_error_count + 1;
    END IF;

    IF NOT EXISTS (
      SELECT 1
      FROM information_schema.triggers
      WHERE event_object_schema = 'public'
        AND event_object_table = 'persons'
        AND trigger_name = 'trg_insert_audit_log'
    ) THEN
      v_validation_errors := array_append(v_validation_errors, 'Missing personal audit trigger attachment');
      v_error_count := v_error_count + 1;
    END IF;
  ELSE
    v_validation_errors := array_append(v_validation_errors, 'Unable to determine whether this is a central or tenant database');
    v_error_count := v_error_count + 1;
  END IF;

  IF v_error_count > 0 THEN
    RAISE EXCEPTION
      'Database structure validation failed. Missing tables: %. Missing columns: %. Missing indexes: %. Missing constraints: %. Other validation errors: %.',
      CASE
        WHEN COALESCE(array_length(v_missing_tables, 1), 0) > 0
          THEN array_to_string(v_missing_tables, ', ')
        ELSE 'none'
      END,
      CASE
        WHEN COALESCE(array_length(v_missing_columns, 1), 0) > 0
          THEN array_to_string(v_missing_columns, ', ')
        ELSE 'none'
      END,
      CASE
        WHEN COALESCE(array_length(v_missing_indexes, 1), 0) > 0
          THEN array_to_string(v_missing_indexes, ', ')
        ELSE 'none'
      END,
      CASE
        WHEN COALESCE(array_length(v_missing_constraints, 1), 0) > 0
          THEN array_to_string(v_missing_constraints, ', ')
        ELSE 'none'
      END,
      CASE
        WHEN COALESCE(array_length(v_validation_errors, 1), 0) > 0
          THEN array_to_string(v_validation_errors, ', ')
        ELSE 'none'
      END;
  END IF;
END;
$$;
