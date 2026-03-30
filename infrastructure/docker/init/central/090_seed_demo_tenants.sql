-- =============================================================
-- 090_seed_demo_tenants.sql
-- Purpose: Complete local demo dataset for tenant registry console
-- =============================================================

DO $$
DECLARE
  actor_id TEXT;
  admin_tenant_id TEXT;
  one_tenant_id TEXT;
  nhy_tenant_id TEXT;
BEGIN
  RAISE NOTICE '▶ Seeding demo tenants, licenses, and approval requests';

  SELECT id INTO actor_id
  FROM central_user
  WHERE email = 'admin@hq.local'
  ORDER BY created_at DESC
  LIMIT 1;

  IF actor_id IS NULL THEN
    SELECT id INTO actor_id
    FROM central_user
    WHERE email = 'root@hq.local'
    ORDER BY created_at DESC
    LIMIT 1;
  END IF;

  IF actor_id IS NULL THEN
    SELECT id INTO actor_id
    FROM central_user
    WHERE username = 'system'
    ORDER BY created_at DESC
    LIMIT 1;
  END IF;

  IF actor_id IS NULL THEN
    actor_id := 'system';
  END IF;

  INSERT INTO id_sequence_tracker (table_name, current_seq, updated_at)
  VALUES ('tenant', 3, NOW())
  ON CONFLICT (table_name) DO UPDATE
  SET current_seq = GREATEST(id_sequence_tracker.current_seq, EXCLUDED.current_seq),
      updated_at = NOW();

  INSERT INTO tenant_registry (
    company_code,
    company_legal_name,
    company_local_name,
    primary_domain,
    country_region,
    business_account_number,
    registered_address,
    contact_person_name,
    contact_position,
    contact_phone_number,
    office_phone,
    office_ext,
    mobile_phone,
    contact_email,
    company_website,
    plan,
    max_accounts,
    subscription_years,
    storage_quota_gb,
    enabled_modules,
    db_architecture,
    db_ownership,
    pg_version,
    tenant_seq,
    status,
    provisioned_at,
    created_by,
    updated_by
  ) VALUES (
    'ADMIN',
    'HQ Internal Admin Workspace',
    'HQ Internal Admin Workspace',
    'admin.local',
    'TW',
    'ADMIN-00001',
    'HQ',
    'HQ Admin',
    'Administrator',
    '+886000000000',
    '+886000000000',
    '100',
    '+886000000000',
    'admin@hq.local',
    'http://localhost:4000',
    'enterprise'::tenant_plan_enum,
    100,
    1,
    100,
    '{"projectManagementSystem":true,"basicWorkflowManagementSystem":true,"documentManagementSystem":true}'::jsonb,
    'standard'::db_architecture_enum,
    'provider'::db_ownership_enum,
    '18',
    1,
    'active'::tenant_status_enum,
    NOW(),
    actor_id,
    actor_id
  )
  ON CONFLICT (company_code) DO UPDATE
  SET
    company_legal_name = EXCLUDED.company_legal_name,
    company_local_name = EXCLUDED.company_local_name,
    primary_domain = EXCLUDED.primary_domain,
    country_region = EXCLUDED.country_region,
    business_account_number = EXCLUDED.business_account_number,
    registered_address = EXCLUDED.registered_address,
    contact_person_name = EXCLUDED.contact_person_name,
    contact_position = EXCLUDED.contact_position,
    contact_phone_number = EXCLUDED.contact_phone_number,
    office_phone = EXCLUDED.office_phone,
    office_ext = EXCLUDED.office_ext,
    mobile_phone = EXCLUDED.mobile_phone,
    contact_email = EXCLUDED.contact_email,
    company_website = EXCLUDED.company_website,
    plan = EXCLUDED.plan,
    max_accounts = EXCLUDED.max_accounts,
    subscription_years = EXCLUDED.subscription_years,
    storage_quota_gb = EXCLUDED.storage_quota_gb,
    enabled_modules = EXCLUDED.enabled_modules,
    db_architecture = EXCLUDED.db_architecture,
    db_ownership = EXCLUDED.db_ownership,
    pg_version = EXCLUDED.pg_version,
    tenant_seq = EXCLUDED.tenant_seq,
    status = EXCLUDED.status,
    provisioned_at = COALESCE(tenant_registry.provisioned_at, EXCLUDED.provisioned_at),
    updated_by = actor_id,
    updated_at = NOW(),
    deleted_by = NULL,
    deleted_at = NULL,
    is_deleted = FALSE
  RETURNING id INTO admin_tenant_id;

  INSERT INTO tenant_registry (
    company_code,
    company_legal_name,
    company_local_name,
    primary_domain,
    country_region,
    business_account_number,
    registered_address,
    contact_person_name,
    contact_position,
    contact_phone_number,
    office_phone,
    office_ext,
    mobile_phone,
    contact_email,
    company_website,
    plan,
    max_accounts,
    subscription_years,
    storage_quota_gb,
    enabled_modules,
    db_architecture,
    db_ownership,
    pg_version,
    tenant_seq,
    status,
    provisioned_at,
    created_by,
    updated_by
  ) VALUES (
    'ONE',
    'The One Lab Co., Ltd.',
    'THE ONE 實驗室股份有限公司',
    'theonelab.co',
    'TW',
    'ONE-00002',
    'Taipei, Taiwan',
    'Norton Yuen',
    'Director',
    '+886223456789',
    '+886223456789',
    '201',
    '+886912345678',
    'norton.yuen@theonelab.co',
    'http://localhost:4000',
    'enterprise'::tenant_plan_enum,
    120,
    2,
    250,
    '{"projectManagementSystem":true,"basicWorkflowManagementSystem":true,"documentManagementSystem":true,"sampleManagementSystem":true}'::jsonb,
    'standard'::db_architecture_enum,
    'provider'::db_ownership_enum,
    '18',
    2,
    'active'::tenant_status_enum,
    NOW(),
    actor_id,
    actor_id
  )
  ON CONFLICT (company_code) DO UPDATE
  SET
    company_legal_name = EXCLUDED.company_legal_name,
    company_local_name = EXCLUDED.company_local_name,
    primary_domain = EXCLUDED.primary_domain,
    country_region = EXCLUDED.country_region,
    business_account_number = EXCLUDED.business_account_number,
    registered_address = EXCLUDED.registered_address,
    contact_person_name = EXCLUDED.contact_person_name,
    contact_position = EXCLUDED.contact_position,
    contact_phone_number = EXCLUDED.contact_phone_number,
    office_phone = EXCLUDED.office_phone,
    office_ext = EXCLUDED.office_ext,
    mobile_phone = EXCLUDED.mobile_phone,
    contact_email = EXCLUDED.contact_email,
    company_website = EXCLUDED.company_website,
    plan = EXCLUDED.plan,
    max_accounts = EXCLUDED.max_accounts,
    subscription_years = EXCLUDED.subscription_years,
    storage_quota_gb = EXCLUDED.storage_quota_gb,
    enabled_modules = EXCLUDED.enabled_modules,
    db_architecture = EXCLUDED.db_architecture,
    db_ownership = EXCLUDED.db_ownership,
    pg_version = EXCLUDED.pg_version,
    tenant_seq = EXCLUDED.tenant_seq,
    status = EXCLUDED.status,
    provisioned_at = COALESCE(tenant_registry.provisioned_at, EXCLUDED.provisioned_at),
    updated_by = actor_id,
    updated_at = NOW(),
    deleted_by = NULL,
    deleted_at = NULL,
    is_deleted = FALSE
  RETURNING id INTO one_tenant_id;

  INSERT INTO tenant_registry (
    company_code,
    company_legal_name,
    company_local_name,
    primary_domain,
    country_region,
    business_account_number,
    registered_address,
    contact_person_name,
    contact_position,
    contact_phone_number,
    office_phone,
    office_ext,
    mobile_phone,
    contact_email,
    company_website,
    plan,
    max_accounts,
    subscription_years,
    storage_quota_gb,
    enabled_modules,
    db_architecture,
    db_ownership,
    pg_version,
    tenant_seq,
    status,
    provisioned_at,
    created_by,
    updated_by
  ) VALUES (
    'NHY',
    'NHY Demo Workspace Ltd.',
    'NHY 示範工作區',
    'nhy.local',
    'TW',
    'NHY-00003',
    'Taoyuan, Taiwan',
    'Norton Yuen',
    'Owner',
    '+886334567890',
    '+886334567890',
    '305',
    '+886987654321',
    'corakwok.ectest@gmail.com',
    'http://localhost:4000',
    'starter'::tenant_plan_enum,
    60,
    1,
    80,
    '{"projectManagementSystem":true,"basicWorkflowManagementSystem":true}'::jsonb,
    'standard'::db_architecture_enum,
    'provider'::db_ownership_enum,
    '18',
    3,
    'active'::tenant_status_enum,
    NOW(),
    actor_id,
    actor_id
  )
  ON CONFLICT (company_code) DO UPDATE
  SET
    company_legal_name = EXCLUDED.company_legal_name,
    company_local_name = EXCLUDED.company_local_name,
    primary_domain = EXCLUDED.primary_domain,
    country_region = EXCLUDED.country_region,
    business_account_number = EXCLUDED.business_account_number,
    registered_address = EXCLUDED.registered_address,
    contact_person_name = EXCLUDED.contact_person_name,
    contact_position = EXCLUDED.contact_position,
    contact_phone_number = EXCLUDED.contact_phone_number,
    office_phone = EXCLUDED.office_phone,
    office_ext = EXCLUDED.office_ext,
    mobile_phone = EXCLUDED.mobile_phone,
    contact_email = EXCLUDED.contact_email,
    company_website = EXCLUDED.company_website,
    plan = EXCLUDED.plan,
    max_accounts = EXCLUDED.max_accounts,
    subscription_years = EXCLUDED.subscription_years,
    storage_quota_gb = EXCLUDED.storage_quota_gb,
    enabled_modules = EXCLUDED.enabled_modules,
    db_architecture = EXCLUDED.db_architecture,
    db_ownership = EXCLUDED.db_ownership,
    pg_version = EXCLUDED.pg_version,
    tenant_seq = EXCLUDED.tenant_seq,
    status = EXCLUDED.status,
    provisioned_at = COALESCE(tenant_registry.provisioned_at, EXCLUDED.provisioned_at),
    updated_by = actor_id,
    updated_at = NOW(),
    deleted_by = NULL,
    deleted_at = NULL,
    is_deleted = FALSE
  RETURNING id INTO nhy_tenant_id;

  INSERT INTO tenant_db_endpoint (
    tenant_id,
    db_host,
    db_port,
    db_name,
    db_user,
    db_password,
    credential_ref,
    ssl_mode,
    tls_min_version,
    tls_verify_server_cert,
    connect_timeout_ms,
    pool_min,
    pool_max,
    status,
    version,
    created_at,
    created_by,
    updated_at,
    updated_by,
    is_deleted
  ) VALUES
    (
      admin_tenant_id,
      'tenant_00001_db',
      5432,
      'tenant_00001',
      'postgres',
      'postgres',
      'inline_encrypted',
      'disable'::db_ssl_mode_enum,
      'tlsv1_3'::tls_min_version_enum,
      FALSE,
      3000,
      1,
      20,
      'active'::tenant_db_endpoint_status_enum,
      1,
      NOW(),
      actor_id,
      NOW(),
      actor_id,
      FALSE
    ),
    (
      one_tenant_id,
      'tenant_00002_db',
      5432,
      'tenant_00002',
      'postgres',
      'postgres',
      'inline_encrypted',
      'disable'::db_ssl_mode_enum,
      'tlsv1_3'::tls_min_version_enum,
      FALSE,
      3000,
      1,
      20,
      'active'::tenant_db_endpoint_status_enum,
      1,
      NOW(),
      actor_id,
      NOW(),
      actor_id,
      FALSE
    ),
    (
      nhy_tenant_id,
      'tenant_00003_db',
      5432,
      'tenant_00003',
      'postgres',
      'postgres',
      'inline_encrypted',
      'disable'::db_ssl_mode_enum,
      'tlsv1_3'::tls_min_version_enum,
      FALSE,
      3000,
      1,
      20,
      'active'::tenant_db_endpoint_status_enum,
      1,
      NOW(),
      actor_id,
      NOW(),
      actor_id,
      FALSE
    )
  ON CONFLICT (tenant_id) DO UPDATE
  SET
    db_host = EXCLUDED.db_host,
    db_port = EXCLUDED.db_port,
    db_name = EXCLUDED.db_name,
    db_user = EXCLUDED.db_user,
    db_password = EXCLUDED.db_password,
    credential_ref = EXCLUDED.credential_ref,
    ssl_mode = EXCLUDED.ssl_mode,
    tls_min_version = EXCLUDED.tls_min_version,
    tls_verify_server_cert = EXCLUDED.tls_verify_server_cert,
    connect_timeout_ms = EXCLUDED.connect_timeout_ms,
    pool_min = EXCLUDED.pool_min,
    pool_max = EXCLUDED.pool_max,
    status = EXCLUDED.status,
    updated_by = EXCLUDED.updated_by,
    updated_at = NOW(),
    deleted_at = NULL,
    is_deleted = FALSE,
    version = CASE
      WHEN tenant_db_endpoint.db_host IS DISTINCT FROM EXCLUDED.db_host
        OR tenant_db_endpoint.db_port IS DISTINCT FROM EXCLUDED.db_port
        OR tenant_db_endpoint.db_name IS DISTINCT FROM EXCLUDED.db_name
        OR tenant_db_endpoint.db_user IS DISTINCT FROM EXCLUDED.db_user
        OR tenant_db_endpoint.db_password IS DISTINCT FROM EXCLUDED.db_password
        OR tenant_db_endpoint.status IS DISTINCT FROM EXCLUDED.status
        OR tenant_db_endpoint.is_deleted IS DISTINCT FROM FALSE
      THEN COALESCE(tenant_db_endpoint.version, 1) + 1
      ELSE tenant_db_endpoint.version
    END;

  UPDATE tenant_license
  SET
    max_users = 100,
    modules = '["projectManagementSystem","basicWorkflowManagementSystem","documentManagementSystem"]'::jsonb,
    expires_at = NOW() + INTERVAL '365 days',
    status = 'active'::tenant_license_status_enum,
    updated_at = NOW(),
    updated_by = actor_id,
    deleted_at = NULL,
    deleted_by = NULL,
    is_deleted = FALSE
  WHERE tenant_id = admin_tenant_id
    AND is_deleted = FALSE;

  IF NOT FOUND THEN
    INSERT INTO tenant_license (
      tenant_id,
      max_users,
      modules,
      expires_at,
      issued_at,
      status,
      created_by,
      updated_by,
      is_deleted
    ) VALUES (
      admin_tenant_id,
      100,
      '["projectManagementSystem","basicWorkflowManagementSystem","documentManagementSystem"]'::jsonb,
      NOW() + INTERVAL '365 days',
      NOW(),
      'active'::tenant_license_status_enum,
      actor_id,
      actor_id,
      FALSE
    );
  END IF;

  UPDATE tenant_license
  SET
    max_users = 120,
    modules = '["projectManagementSystem","basicWorkflowManagementSystem","documentManagementSystem","sampleManagementSystem"]'::jsonb,
    expires_at = NOW() + INTERVAL '365 days',
    status = 'active'::tenant_license_status_enum,
    updated_at = NOW(),
    updated_by = actor_id,
    deleted_at = NULL,
    deleted_by = NULL,
    is_deleted = FALSE
  WHERE tenant_id = one_tenant_id
    AND is_deleted = FALSE;

  IF NOT FOUND THEN
    INSERT INTO tenant_license (
      tenant_id,
      max_users,
      modules,
      expires_at,
      issued_at,
      status,
      created_by,
      updated_by,
      is_deleted
    ) VALUES (
      one_tenant_id,
      120,
      '["projectManagementSystem","basicWorkflowManagementSystem","documentManagementSystem","sampleManagementSystem"]'::jsonb,
      NOW() + INTERVAL '365 days',
      NOW(),
      'active'::tenant_license_status_enum,
      actor_id,
      actor_id,
      FALSE
    );
  END IF;

  UPDATE tenant_license
  SET
    max_users = 60,
    modules = '["projectManagementSystem","basicWorkflowManagementSystem"]'::jsonb,
    expires_at = NOW() + INTERVAL '365 days',
    status = 'active'::tenant_license_status_enum,
    updated_at = NOW(),
    updated_by = actor_id,
    deleted_at = NULL,
    deleted_by = NULL,
    is_deleted = FALSE
  WHERE tenant_id = nhy_tenant_id
    AND is_deleted = FALSE;

  IF NOT FOUND THEN
    INSERT INTO tenant_license (
      tenant_id,
      max_users,
      modules,
      expires_at,
      issued_at,
      status,
      created_by,
      updated_by,
      is_deleted
    ) VALUES (
      nhy_tenant_id,
      60,
      '["projectManagementSystem","basicWorkflowManagementSystem"]'::jsonb,
      NOW() + INTERVAL '365 days',
      NOW(),
      'active'::tenant_license_status_enum,
      actor_id,
      actor_id,
      FALSE
    );
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM tenant_user_approval_request
    WHERE tenant_id = one_tenant_id
      AND tenant_user_id = 'tenant_user_pending_one_001'
      AND is_deleted = FALSE
  ) THEN
    INSERT INTO tenant_user_approval_request (
      tenant_id,
      company_code,
      tenant_user_id,
      requested_by,
      payload,
      status,
      created_by,
      updated_by,
      is_deleted
    ) VALUES (
      one_tenant_id,
      'ONE',
      'tenant_user_pending_one_001',
      actor_id,
      jsonb_build_object(
        'fullName', 'Demo ONE Analyst',
        'contactEmail', 'demo.one.analyst@theonelab.co',
        'roleAssignment', 'tenant_user',
        'permissions', jsonb_build_array('project.read', 'sample.read')
      ),
      'pending'::tenant_user_approval_status_enum,
      actor_id,
      actor_id,
      FALSE
    );
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM tenant_user_approval_request
    WHERE tenant_id = nhy_tenant_id
      AND tenant_user_id = 'tenant_user_pending_nhy_001'
      AND is_deleted = FALSE
  ) THEN
    INSERT INTO tenant_user_approval_request (
      tenant_id,
      company_code,
      tenant_user_id,
      requested_by,
      payload,
      status,
      created_by,
      updated_by,
      is_deleted
    ) VALUES (
      nhy_tenant_id,
      'NHY',
      'tenant_user_pending_nhy_001',
      actor_id,
      jsonb_build_object(
        'fullName', 'Demo NHY Reviewer',
        'contactEmail', 'demo.nhy.reviewer@nhy.local',
        'roleAssignment', 'tenant_user',
        'permissions', jsonb_build_array('project.read')
      ),
      'pending'::tenant_user_approval_status_enum,
      actor_id,
      actor_id,
      FALSE
    );
  END IF;

  RAISE NOTICE '✅ Demo tenant dataset seeded successfully';
END $$;
