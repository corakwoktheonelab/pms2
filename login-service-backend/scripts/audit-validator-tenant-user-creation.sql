-- =============================================================
-- TENANT USER CREATION SYSTEM - AUDIT VALIDATOR
-- Purpose: Validate database structure for tenant-user-creation system
-- Version: 1.0.0
-- Compatible: PostgreSQL 18
-- =============================================================

DO $
DECLARE
  v_missing_tables TEXT[] := '{}';
  v_missing_columns TEXT[] := '{}';
  v_missing_indexes TEXT[] := '{}';
  v_missing_constraints TEXT[] := '{}';
  v_validation_errors TEXT[] := '{}';
  v_table_name TEXT;
  v_column_name TEXT;
  v_index_name TEXT;
  v_constraint_name TEXT;
  v_error_count INTEGER := 0;
BEGIN
  RAISE NOTICE '▶ Starting tenant-user-creation database structure validation...';

  -- ---------------------------------------------------------------
  -- 1. VALIDATE CENTRAL DATABASE TABLES
  -- ---------------------------------------------------------------
  
  -- Check if we're in central database (has tenant_registry table)
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'tenant_registry') THEN
    RAISE NOTICE '📋 Validating CENTRAL database structure...';
    
    -- Required tables for central database
    FOREACH v_table_name IN ARRAY ARRAY[
      'tenant_registry',
      'central_user', 
      'tenant_license',
      'tenant_user_approval_request',
      'tenant_db_provision',
      'central_audit_logs'
    ] LOOP
      IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = v_table_name) THEN
        v_missing_tables := array_append(v_missing_tables, 'central.' || v_table_name);
        v_error_count := v_error_count + 1;
      END IF;
    END LOOP;

    -- Required columns for tenant_registry
    FOREACH v_column_name IN ARRAY ARRAY[
      'company_legal_name_en',
      'business_account_number',
      'primary_domain_name',
      'telephone_number',
      'registration_plan',
      'subscription_period',
      'number_of_authorized_accounts',
      'core_services',
      'additional_services',
      'database_hosting_type',
      'database_connection_details',
      'preferred_language',
      'notes'
    ] LOOP
      IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'tenant_registry' AND column_name = v_column_name) THEN
        v_missing_columns := array_append(v_missing_columns, 'tenant_registry.' || v_column_name);
        v_error_count := v_error_count + 1;
      END IF;
    END LOOP;

    -- Required columns for central_user
    FOREACH v_column_name IN ARRAY ARRAY[
      'full_name',
      'phone_number',
      'tenant_id',
      'administrative_privileges',
      'notes'
    ] LOOP
      IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'central_user' AND column_name = v_column_name) THEN
        v_missing_columns := array_append(v_missing_columns, 'central_user.' || v_column_name);
        v_error_count := v_error_count + 1;
      END IF;
    END LOOP;

    -- Required columns for tenant_license
    FOREACH v_column_name IN ARRAY ARRAY[
      'license_type',
      'quota_limit',
      'quota_used'
    ] LOOP
      IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'tenant_license' AND column_name = v_column_name) THEN
        v_missing_columns := array_append(v_missing_columns, 'tenant_license.' || v_column_name);
        v_error_count := v_error_count + 1;
      END IF;
    END LOOP;

    -- Required columns for tenant_user_approval_request
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'tenant_user_approval_request' AND column_name = 'batch_id') THEN
      v_missing_columns := array_append(v_missing_columns, 'tenant_user_approval_request.batch_id');
      v_error_count := v_error_count + 1;
    END IF;

    -- Required columns for central_audit_logs
    FOREACH v_column_name IN ARRAY ARRAY[
      'user_id',
      'entity_type',
      'entity_id',
      'workflow_type',
      'details',
      'compliance_flags',
      'session_id'
    ] LOOP
      IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'central_audit_logs' AND column_name = v_column_name) THEN
        v_missing_columns := array_append(v_missing_columns, 'central_audit_logs.' || v_column_name);
        v_error_count := v_error_count + 1;
      END IF;
    END LOOP;

    -- Required indexes for central database
    FOREACH v_index_name IN ARRAY ARRAY[
      'idx_central_audit_user_id',
      'idx_central_audit_workflow_type',
      'idx_central_audit_action',
      'idx_central_user_tenant_id',
      'idx_tenant_registry_hosting_type',
      'idx_tenant_user_approval_batch_id'
    ] LOOP
      IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = v_index_name) THEN
        v_missing_indexes := array_append(v_missing_indexes, v_index_name);
        v_error_count := v_error_count + 1;
      END IF;
    END LOOP;

    -- Required constraints for central database
    FOREACH v_constraint_name IN ARRAY ARRAY[
      'fk_central_user_tenant_id'
    ] LOOP
      IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = v_constraint_name) THEN
        v_missing_constraints := array_append(v_missing_constraints, v_constraint_name);
        v_error_count := v_error_count + 1;
      END IF;
    END LOOP;

  END IF;

  -- ---------------------------------------------------------------
  -- 2. VALIDATE TENANT DATABASE TABLES
  -- ---------------------------------------------------------------
  
  -- Check if we're in tenant database (has personal table but not tenant_registry)
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'personal') 
     AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'tenant_registry') THEN
    RAISE NOTICE '📋 Validating TENANT database structure...';
    
    -- Required tables for tenant database
    FOREACH v_table_name IN ARRAY ARRAY[
      'personal',
      'tenant_user',
      'user_role',
      'user_permission',
      'tenant_audit_logs'
    ] LOOP
      IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = v_table_name) THEN
        v_missing_tables := array_append(v_missing_tables, 'tenant.' || v_table_name);
        v_error_count := v_error_count + 1;
      END IF;
    END LOOP;

    -- Required columns for personal
    FOREACH v_column_name IN ARRAY ARRAY[
      'full_name',
      'contact_email',
      'phone_number'
    ] LOOP
      IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'personal' AND column_name = v_column_name) THEN
        v_missing_columns := array_append(v_missing_columns, 'personal.' || v_column_name);
        v_error_count := v_error_count + 1;
      END IF;
    END LOOP;

    -- Required columns for tenant_user
    FOREACH v_column_name IN ARRAY ARRAY[
      'personal_id',
      'username',
      'password_hash',
      'is_active',
      'first_login',
      'created_by',
      'updated_by',
      'updated_at'
    ] LOOP
      IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'tenant_user' AND column_name = v_column_name) THEN
        v_missing_columns := array_append(v_missing_columns, 'tenant_user.' || v_column_name);
        v_error_count := v_error_count + 1;
      END IF;
    END LOOP;

    -- Required columns for user_role
    FOREACH v_column_name IN ARRAY ARRAY[
      'role_name',
      'assigned_by',
      'assigned_at',
      'is_active'
    ] LOOP
      IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'user_role' AND column_name = v_column_name) THEN
        v_missing_columns := array_append(v_missing_columns, 'user_role.' || v_column_name);
        v_error_count := v_error_count + 1;
      END IF;
    END LOOP;

    -- Required columns for user_permission
    FOREACH v_column_name IN ARRAY ARRAY[
      'personal_id',
      'permission_name',
      'granted_by',
      'granted_at',
      'is_active'
    ] LOOP
      IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'user_permission' AND column_name = v_column_name) THEN
        v_missing_columns := array_append(v_missing_columns, 'user_permission.' || v_column_name);
        v_error_count := v_error_count + 1;
      END IF;
    END LOOP;

    -- Required columns for tenant_audit_logs
    FOREACH v_column_name IN ARRAY ARRAY[
      'user_id',
      'entity_type',
      'entity_id',
      'details',
      'ip_address',
      'user_agent',
      'session_id',
      'timestamp'
    ] LOOP
      IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'tenant_audit_logs' AND column_name = v_column_name) THEN
        v_missing_columns := array_append(v_missing_columns, 'tenant_audit_logs.' || v_column_name);
        v_error_count := v_error_count + 1;
      END IF;
    END LOOP;

    -- Required indexes for tenant database
    FOREACH v_index_name IN ARRAY ARRAY[
      'idx_personal_contact_email',
      'idx_personal_phone_number',
      'idx_tenant_user_personal_id',
      'idx_tenant_user_username',
      'idx_tenant_user_active',
      'idx_user_permission_personal_id',
      'idx_user_permission_name',
      'idx_user_permission_active',
      'idx_user_role_assigned_by',
      'idx_user_role_active',
      'idx_tenant_audit_entity_type',
      'idx_tenant_audit_session_id'
    ] LOOP
      IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = v_index_name) THEN
        v_missing_indexes := array_append(v_missing_indexes, v_index_name);
        v_error_count := v_error_count + 1;
      END IF;
    END LOOP;

    -- Required constraints for tenant database
    FOREACH v_constraint_name IN ARRAY ARRAY[
      'fk_tenant_user_personal_id'
    ] LOOP
      IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = v_constraint_name) THEN
        v_missing_constraints := array_append(v_missing_constraints, v_constraint_name);
        v_error_count := v_error_count + 1;
      END IF;
    END LOOP;

    -- Check if audit trigger function exists
    IF NOT EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'tenant_trg_insert_audit_log') THEN
      v_validation_errors := array_append(v_validation_errors, 'Missing audit trigger function: tenant_trg_insert_audit_log');
      v_error_count := v_error_count + 1;
    END IF;

  END IF;

  -- ---------------------------------------------------------------
  -- 3. REPORT VALIDATION RESULTS
  -- ---------------------------------------------------------------

  IF v_error_count = 0 THEN
    RAISE NOTICE '✅ Database structure validation PASSED - all required components found';
  ELSE
    RAISE NOTICE '❌ Database structure validation FAILED - %s errors found', v_error_count;
    
    IF array_length(v_missing_tables, 1) > 0 THEN
      RAISE NOTICE '📋 Missing tables: %s', array_to_string(v_missing_tables, ', ');
    END IF;
    
    IF array_length(v_missing_columns, 1) > 0 THEN
      RAISE NOTICE '📋 Missing columns: %s', array_to_string(v_missing_columns, ', ');
    END IF;
    
    IF array_length(v_missing_indexes, 1) > 0 THEN
      RAISE NOTICE '📋 Missing indexes: %s', array_to_string(v_missing_indexes, ', ');
    END IF;
    
    IF array_length(v_missing_constraints, 1) > 0 THEN
      RAISE NOTICE '📋 Missing constraints: %s', array_to_string(v_missing_constraints, ', ');
    END IF;
    
    IF array_length(v_validation_errors, 1) > 0 THEN
      RAISE NOTICE '📋 Other validation errors: %s', array_to_string(v_validation_errors, ', ');
    END IF;
    
    -- Raise exception to fail the validation
    RAISE EXCEPTION 'Database structure validation failed with % errors', v_error_count;
  END IF;

  -- ---------------------------------------------------------------
  -- 4. ADDITIONAL VALIDATION CHECKS
  -- ---------------------------------------------------------------

  -- Check data integrity constraints
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'tenant_registry') THEN
    -- Central database checks
    PERFORM 1 FROM tenant_registry WHERE company_legal_name_en IS NULL OR company_legal_name_en = '';
    IF FOUND THEN
      RAISE WARNING '⚠️  Found tenant_registry records with missing company_legal_name_en';
    END IF;
    
    PERFORM 1 FROM central_user WHERE email IS NULL OR email = '';
    IF FOUND THEN
      RAISE WARNING '⚠️  Found central_user records with missing email';
    END IF;
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'personal') 
     AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'tenant_registry') THEN
    -- Tenant database checks
    PERFORM 1 FROM personal WHERE contact_email IS NULL OR contact_email = '';
    IF FOUND THEN
      RAISE WARNING '⚠️  Found personal records with missing contact_email';
    END IF;
    
    PERFORM 1 FROM tenant_user WHERE is_active IS NULL;
    IF FOUND THEN
      RAISE WARNING '⚠️  Found tenant_user records with NULL is_active status';
    END IF;
  END IF;

  RAISE NOTICE '✅ Tenant-user-creation database structure validation completed successfully';

END;
$;