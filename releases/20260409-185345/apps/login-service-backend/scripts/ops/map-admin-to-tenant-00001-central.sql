-- Map company_code ADMIN to tenant_00001 in central_db.
-- This is the backfill companion to infrastructure/docker/init/central/081_seed_admin_tenant_mapping.sql.
-- Safe to run multiple times against an existing central_db.

DO $$
DECLARE
  actor_id TEXT;
  admin_tenant_id TEXT;
BEGIN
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

  SELECT id INTO admin_tenant_id
  FROM tenant_registry
  WHERE is_deleted = FALSE
    AND (
      UPPER(company_code) = 'ADMIN'
      OR tenant_seq = 1
      OR db_name = 'tenant_00001'
      OR db_host = 'tenant_00001_db'
    )
  ORDER BY
    CASE WHEN UPPER(company_code) = 'ADMIN' THEN 0 ELSE 1 END,
    created_at ASC
  LIMIT 1;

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
      db_name,
      db_host,
      db_user,
      db_password,
      connection_verified_at,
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
      'tenant_00001',
      'tenant_00001_db',
      'postgres',
      'postgres',
      NOW(),
      'active'::tenant_status_enum,
      NOW(),
      actor_id,
      actor_id
    );
  ELSE
    UPDATE tenant_registry
    SET
      company_code = 'ADMIN',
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
      tenant_seq = 1,
      db_name = 'tenant_00001',
      db_host = 'tenant_00001_db',
      db_user = 'postgres',
      db_password = 'postgres',
      connection_verified_at = NOW(),
      status = 'active'::tenant_status_enum,
      provisioned_at = COALESCE(provisioned_at, NOW()),
      updated_by = actor_id,
      updated_at = NOW(),
      deleted_by = NULL,
      deleted_at = NULL,
      is_deleted = FALSE
    WHERE id = admin_tenant_id;
  END IF;

  INSERT INTO id_sequence_tracker (table_name, current_seq, updated_at)
  VALUES ('tenant', 1, NOW())
  ON CONFLICT (table_name) DO NOTHING;

  UPDATE id_sequence_tracker
  SET current_seq = GREATEST(current_seq, 1),
      updated_at = NOW()
  WHERE table_name = 'tenant';

/* tenant_db_connection is phased out 
  but we still want to backfill it for the admin tenant for historical consistency and to support any legacy code paths that may reference it.
*/
/* tenant_db_endpoint is the new source of truth for tenant database connection info, 
and we will backfill it in a later migration after we have updated the code to reference it instead of tenant_db_connection. 
  INSERT INTO tenant_db_connection (
    id,
    tenant_id,
    company_code,
    connection_name,
    db_host,
    db_port,
    db_name,
    db_user,
    db_password,
    db_schema,
    ssl_mode,
    tls_min_version,
    tls_verify_server_cert,
    version,
    connection_verified_at,
    is_active,
    is_deleted,
    created_by,
    created_at,
    updated_by,
    updated_at
  ) VALUES (
    gen_nano_id('tenant_db_connection'),
    admin_tenant_id,
    'ADMIN',
    'primary',
    'tenant_00001_db',
    5432,
    'tenant_00001',
    'postgres',
    'postgres',
    'public',
    'disable'::db_ssl_mode_enum,
    'tlsv1_3'::tls_min_version_enum,
    FALSE,
    1,
    NOW(),
    TRUE,
    FALSE,
    actor_id,
    NOW(),
    actor_id,
    NOW()
  )
  ON CONFLICT (company_code, connection_name, is_deleted) DO UPDATE
  SET
    tenant_id = EXCLUDED.tenant_id,
    db_host = EXCLUDED.db_host,
    db_port = EXCLUDED.db_port,
    db_name = EXCLUDED.db_name,
    db_user = EXCLUDED.db_user,
    db_password = EXCLUDED.db_password,
    db_schema = EXCLUDED.db_schema,
    ssl_mode = EXCLUDED.ssl_mode,
    tls_min_version = EXCLUDED.tls_min_version,
    tls_verify_server_cert = EXCLUDED.tls_verify_server_cert,
    connection_verified_at = EXCLUDED.connection_verified_at,
    is_active = EXCLUDED.is_active,
    updated_by = EXCLUDED.updated_by,
    updated_at = NOW(),
    version = CASE
      WHEN tenant_db_connection.tenant_id IS DISTINCT FROM EXCLUDED.tenant_id
        OR tenant_db_connection.db_host IS DISTINCT FROM EXCLUDED.db_host
        OR tenant_db_connection.db_port IS DISTINCT FROM EXCLUDED.db_port
        OR tenant_db_connection.db_name IS DISTINCT FROM EXCLUDED.db_name
        OR tenant_db_connection.db_user IS DISTINCT FROM EXCLUDED.db_user
        OR tenant_db_connection.db_password IS DISTINCT FROM EXCLUDED.db_password
        OR tenant_db_connection.db_schema IS DISTINCT FROM EXCLUDED.db_schema
        OR tenant_db_connection.ssl_mode IS DISTINCT FROM EXCLUDED.ssl_mode
        OR tenant_db_connection.tls_min_version IS DISTINCT FROM EXCLUDED.tls_min_version
        OR tenant_db_connection.tls_verify_server_cert IS DISTINCT FROM EXCLUDED.tls_verify_server_cert
        OR tenant_db_connection.connection_verified_at IS DISTINCT FROM EXCLUDED.connection_verified_at
        OR tenant_db_connection.is_active IS DISTINCT FROM EXCLUDED.is_active
      THEN tenant_db_connection.version + 1
      ELSE tenant_db_connection.version
    END;

*/
  INSERT INTO tenant_db_endpoint (
    tenant_code,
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
    'ADMIN',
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
    COALESCE(actor_id, 'system'),
    FALSE
  )
  ON CONFLICT (tenant_code) DO UPDATE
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
        OR tenant_db_endpoint.credential_ref IS DISTINCT FROM EXCLUDED.credential_ref
        OR tenant_db_endpoint.ssl_mode IS DISTINCT FROM EXCLUDED.ssl_mode
        OR tenant_db_endpoint.tls_min_version IS DISTINCT FROM EXCLUDED.tls_min_version
        OR tenant_db_endpoint.tls_verify_server_cert IS DISTINCT FROM EXCLUDED.tls_verify_server_cert
        OR tenant_db_endpoint.connect_timeout_ms IS DISTINCT FROM EXCLUDED.connect_timeout_ms
        OR tenant_db_endpoint.pool_min IS DISTINCT FROM EXCLUDED.pool_min
        OR tenant_db_endpoint.pool_max IS DISTINCT FROM EXCLUDED.pool_max
        OR tenant_db_endpoint.status IS DISTINCT FROM EXCLUDED.status
        OR tenant_db_endpoint.is_deleted IS DISTINCT FROM FALSE
      THEN tenant_db_endpoint.version + 1
      ELSE tenant_db_endpoint.version
    END;
END $$;
