-- =============================================================
-- 081_seed_admin_tenant_mapping.sql (v2 - production safe)
-- Purpose: Seed ADMIN tenant (tenant_00001)
-- =============================================================

-- =============================================================
-- 081_seed_admin_tenant_mapping.sql (v3 - endpoint-only)
-- =============================================================

DO $$
DECLARE
  actor_id TEXT;
  admin_tenant_id TEXT;
BEGIN
  RAISE NOTICE '▶ Seeding ADMIN -> tenant_00001 (endpoint-only mode)';

  -- ===========================================================
  -- Resolve actor
  -- ===========================================================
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

  -- ===========================================================
  -- Find ADMIN tenant (STRICT)
  -- ===========================================================
  SELECT id INTO admin_tenant_id
  FROM tenant_registry
  WHERE is_deleted = FALSE
    AND UPPER(company_code) = 'ADMIN'
  LIMIT 1;

  -- ===========================================================
  -- INSERT / UPDATE tenant_registry (NO DB FIELDS)
  -- ===========================================================
  IF admin_tenant_id IS NULL THEN

    admin_tenant_id := gen_nano_id('tenant_registry');

    INSERT INTO tenant_registry (
      id,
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
      admin_tenant_id,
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
      'admin@hq.local',
      'http://localhost:40000',
      'enterprise'::tenant_plan_enum,
      100,
      1,
      100,
      '{}'::jsonb,
      'standard'::db_architecture_enum,
      'provider'::db_ownership_enum,
      '18',
      1,
      'active'::tenant_status_enum,
      NOW(),
      actor_id,
      actor_id
    );

  ELSE

    UPDATE tenant_registry
    SET
      company_legal_name = 'HQ Internal Admin Workspace',
      company_local_name = 'HQ Internal Admin Workspace',
      primary_domain = 'admin.local',
      country_region = 'TW',
      business_account_number = 'ADMIN-00001',
      registered_address = 'HQ',
      contact_person_name = 'HQ Admin',
      contact_position = 'Administrator',
      contact_phone_number = '+886000000000',
      contact_email = 'admin@hq.local',
      company_website = 'http://localhost:40000',
      plan = 'enterprise'::tenant_plan_enum,
      max_accounts = 100,
      subscription_years = 1,
      storage_quota_gb = 100,
      enabled_modules = '{}'::jsonb,
      db_architecture = 'standard'::db_architecture_enum,
      db_ownership = 'provider'::db_ownership_enum,
      pg_version = '18',
      status = 'active'::tenant_status_enum,
      provisioned_at = COALESCE(provisioned_at, NOW()),
      updated_by = actor_id,
      updated_at = NOW(),
      deleted_by = NULL,
      deleted_at = NULL,
      is_deleted = FALSE
    WHERE id = admin_tenant_id;

  END IF;

  -- ===========================================================
  -- Ensure tenant sequence
  -- ===========================================================
  INSERT INTO id_sequence_tracker (table_name, current_seq, updated_at)
  VALUES ('tenant', 1, NOW())
  ON CONFLICT (table_name) DO NOTHING;

  UPDATE id_sequence_tracker
  SET current_seq = GREATEST(current_seq, 1),
      updated_at = NOW()
  WHERE table_name = 'tenant';

  -- ===========================================================
  -- Seed tenant_db_endpoint (ONLY SOURCE)
  -- ===========================================================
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
  ) VALUES (
    admin_tenant_id,
    'tenant_00001_db',
    5432,
    'tenant_00001',
    'postgres',
    'postgres', -- ⚠ dev only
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

  RAISE NOTICE '✅ ADMIN tenant seeded (endpoint-only mode)';

END $$;
