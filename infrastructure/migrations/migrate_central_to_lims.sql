-- ============================================================================
-- migrate_central_to_lims.sql
-- Copy ALL data from central_db → lims_central_db on 10.14.1.17:10000
--
-- Run against: lims_central_db (same server, uses dblink to central_db)
-- Backup: /tmp/lims_central_backup_20260410.sql
-- ============================================================================
-- Usage:
--   docker exec -i -e PGPASSWORD=postgres os_auth_central_db \
--     psql -U postgres -h 10.14.1.17 -p 10000 -d lims_central_db \
--     -v ON_ERROR_STOP=1 < infrastructure/migrations/migrate_central_to_lims.sql
-- ============================================================================

BEGIN;

-- Safety check
DO $$
BEGIN
  IF current_database() <> 'lims_central_db' THEN
    RAISE EXCEPTION 'SAFETY: Expected lims_central_db, got %', current_database();
  END IF;
END $$;

-- -------------------------------------------------------------------
-- 0. dblink connection
-- -------------------------------------------------------------------
DO $$
BEGIN
  PERFORM dblink_connect('src', 'dbname=central_db');
  RAISE NOTICE '✓ Connected to source central_db via dblink';
END $$;

-- -------------------------------------------------------------------
-- 1. Disable FK constraints
-- -------------------------------------------------------------------
SET session_replication_role = 'replica';

-- -------------------------------------------------------------------
-- 2. Truncate all public tables (preserve mq schema)
-- -------------------------------------------------------------------
DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN
    SELECT tablename FROM pg_tables
    WHERE schemaname = 'public'
    ORDER BY tablename
  LOOP
    EXECUTE format('TRUNCATE TABLE public.%I CASCADE', r.tablename);
  END LOOP;
  RAISE NOTICE '✓ All public tables truncated';
END $$;

-- ===================================================================
-- 3. Copy tables with IDENTICAL schemas
-- ===================================================================

-- 3a. id_sequence_tracker
INSERT INTO id_sequence_tracker (id, table_name, current_seq, created_at, updated_at)
SELECT * FROM dblink('src',
  'SELECT id, table_name, current_seq, created_at, updated_at FROM id_sequence_tracker'
) AS t(id int, table_name text, current_seq bigint, created_at timestamptz, updated_at timestamptz);

-- 3b. login (enums: account_type_enum, login_status_enum, mfa_method_enum; citext)
INSERT INTO login (id, company_code, account_type, email, password_hash, status,
  mfa_skip, mfa_skip_reason, mfa_method, last_login_at, failed_attempts, locked_at,
  created_by, created_at)
SELECT id, company_code, account_type::account_type_enum, email::citext, password_hash,
  status::login_status_enum, mfa_skip, mfa_skip_reason, mfa_method::mfa_method_enum,
  last_login_at, failed_attempts, locked_at, created_by, created_at
FROM dblink('src',
  'SELECT id, company_code, account_type::text, email::text, password_hash, status::text,
    mfa_skip, mfa_skip_reason, mfa_method::text, last_login_at, failed_attempts, locked_at,
    created_by, created_at FROM login'
) AS t(id varchar, company_code text, account_type text, email text, password_hash text,
  status text, mfa_skip boolean, mfa_skip_reason text, mfa_method text,
  last_login_at timestamptz, failed_attempts int, locked_at timestamptz,
  created_by varchar, created_at timestamptz);

-- 3c. central_user (enums: central_user_role_enum, central_user_status_enum)
INSERT INTO central_user (id, login_id, username, email, display_name, role, status,
  created_at, updated_at, deleted_at, created_by, updated_by, deleted_by, is_deleted,
  company_code, full_name, phone_number, tenant_id, mfa_enabled,
  failed_attempts, locked_at, administrative_privileges, notes)
SELECT id, login_id, username, email, display_name, role::central_user_role_enum,
  status::central_user_status_enum, created_at, updated_at, deleted_at,
  created_by, updated_by, deleted_by, is_deleted, company_code, full_name, phone_number,
  tenant_id, mfa_enabled, failed_attempts, locked_at, administrative_privileges, notes
FROM dblink('src',
  'SELECT id, login_id, username, email, display_name, role::text, status::text,
    created_at, updated_at, deleted_at, created_by, updated_by, deleted_by, is_deleted,
    company_code, full_name, phone_number, tenant_id, mfa_enabled,
    failed_attempts, locked_at, administrative_privileges, notes FROM central_user'
) AS t(id varchar, login_id varchar, username text, email text, display_name text,
  role text, status text, created_at timestamptz, updated_at timestamptz,
  deleted_at timestamptz, created_by varchar, updated_by varchar, deleted_by varchar,
  is_deleted boolean, company_code text, full_name text, phone_number text,
  tenant_id varchar, mfa_enabled boolean, failed_attempts int, locked_at timestamptz,
  administrative_privileges jsonb, notes text);

-- 3d. mfa_token
INSERT INTO mfa_token (id, _id, token, used, expires_at, created_at, created_by)
SELECT * FROM dblink('src',
  'SELECT id, _id, token, used, expires_at, created_at, created_by FROM mfa_token'
) AS t(id text, _id text, token text, used boolean, expires_at timestamptz,
  created_at timestamptz, created_by text);

-- 3e. central_login_history (citext column)
INSERT INTO central_login_history (id, login_id, ip_address, central_user_id, user_agent,
  login_at, success, failure_reason, created_by, created_at,
  attempted_company_code, attempted_account)
SELECT id, login_id, ip_address, central_user_id, user_agent,
  login_at, success, failure_reason, created_by, created_at,
  attempted_company_code, attempted_account::citext
FROM dblink('src',
  'SELECT id, login_id, ip_address, central_user_id, user_agent,
    login_at, success, failure_reason, created_by, created_at,
    attempted_company_code, attempted_account::text FROM central_login_history'
) AS t(id varchar, login_id varchar, ip_address varchar, central_user_id varchar,
  user_agent text, login_at timestamptz, success boolean, failure_reason text,
  created_by varchar, created_at timestamptz, attempted_company_code text,
  attempted_account text);

-- 3f. central_audit_logs
INSERT INTO central_audit_logs (id, tenant_id, event_type, summary, event_time,
  metadata, created_at, created_by, is_deleted)
SELECT * FROM dblink('src',
  'SELECT id, tenant_id, event_type, summary, event_time,
    metadata, created_at, created_by, is_deleted FROM central_audit_logs'
) AS t(id varchar, tenant_id varchar, event_type text, summary text, event_time timestamptz,
  metadata jsonb, created_at timestamptz, created_by varchar, is_deleted boolean);

-- 3g. monitor tables
INSERT INTO monitor_alert_log
SELECT * FROM dblink('src',
  'SELECT id, profile_code, vm_id, vm_label, host, severity,
    event_type, message, available_percent, threshold_percent, created_at, created_by
  FROM monitor_alert_log'
) AS t(id bigint, profile_code text, vm_id text, vm_label text, host text, severity text,
  event_type text, message text, available_percent numeric, threshold_percent numeric,
  created_at timestamptz, created_by text);

INSERT INTO monitor_service_edge_profile
SELECT * FROM dblink('src',
  'SELECT profile_code, edge_id, source_node_id, target_node_id,
    is_active, sort_order, updated_at, updated_by FROM monitor_service_edge_profile'
) AS t(profile_code text, edge_id text, source_node_id text, target_node_id text,
  is_active boolean, sort_order int, updated_at timestamptz, updated_by text);

-- monitor_service_target_profile: lims has 3 extra cols → left NULL
INSERT INTO monitor_service_target_profile (profile_code, node_id, layer, group_name, label,
  check_type, endpoint_url, host, port, is_active, sort_order, updated_at, updated_by)
SELECT * FROM dblink('src',
  'SELECT profile_code, node_id, layer, group_name, label,
    check_type, endpoint_url, host, port, is_active, sort_order, updated_at, updated_by
  FROM monitor_service_target_profile'
) AS t(profile_code text, node_id text, layer varchar, group_name text, label text,
  check_type text, endpoint_url text, host text, port int, is_active boolean,
  sort_order int, updated_at timestamptz, updated_by text);

INSERT INTO monitor_vm_storage_state
SELECT * FROM dblink('src',
  'SELECT profile_code, vm_id, last_status, last_available_percent,
    last_checked_at, last_alert_at FROM monitor_vm_storage_state'
) AS t(profile_code text, vm_id text, last_status text,
  last_available_percent numeric, last_checked_at timestamptz, last_alert_at timestamptz);

INSERT INTO monitor_vm_storage_target_profile
SELECT * FROM dblink('src',
  'SELECT profile_code, vm_id, label, mode, host, path,
    ssh_user, ssh_port, is_active, sort_order, updated_at, updated_by
  FROM monitor_vm_storage_target_profile'
) AS t(profile_code text, vm_id text, label text, mode text, host text, path text,
  ssh_user text, ssh_port int, is_active boolean, sort_order int,
  updated_at timestamptz, updated_by text);

-- 3h. os_service_registry (includes environment_code)
INSERT INTO os_service_registry (id, service_key, app_id, kind, launch_url, icon_url,
  auth_mode, sort_order, requires_central_admin, allowed_account_types,
  allowed_display_role_keys, allowed_company_codes, allowed_tenant_role_names,
  search_keywords, is_enabled, environment_code,
  created_by, created_at, updated_by, updated_at, deleted_by, deleted_at, is_deleted)
SELECT * FROM dblink('src',
  'SELECT id, service_key, app_id, kind, launch_url, icon_url,
    auth_mode, sort_order, requires_central_admin, allowed_account_types,
    allowed_display_role_keys, allowed_company_codes, allowed_tenant_role_names,
    search_keywords, is_enabled, environment_code,
    created_by, created_at, updated_by, updated_at, deleted_by, deleted_at, is_deleted
  FROM os_service_registry'
) AS t(id varchar, service_key text, app_id text, kind text, launch_url text, icon_url text,
  auth_mode text, sort_order int, requires_central_admin boolean,
  allowed_account_types jsonb, allowed_display_role_keys jsonb,
  allowed_company_codes jsonb, allowed_tenant_role_names jsonb,
  search_keywords jsonb, is_enabled boolean, environment_code text,
  created_by varchar, created_at timestamptz, updated_by varchar, updated_at timestamptz,
  deleted_by varchar, deleted_at timestamptz, is_deleted boolean);

-- 3i. os_service_i18n (identical)
INSERT INTO os_service_i18n
SELECT * FROM dblink('src',
  'SELECT id, service_id, locale, title, badge, description,
    search_keywords, created_by, created_at, updated_by, updated_at,
    deleted_by, deleted_at, is_deleted FROM os_service_i18n'
) AS t(id varchar, service_id varchar, locale text, title text, badge text, description text,
  search_keywords jsonb, created_by varchar, created_at timestamptz,
  updated_by varchar, updated_at timestamptz,
  deleted_by varchar, deleted_at timestamptz, is_deleted boolean);

-- 3j. service tables (identical schemas)
INSERT INTO service_catalog_release
SELECT * FROM dblink('src', 'SELECT * FROM service_catalog_release')
AS t(id varchar, source_provider text, repo_owner text, repo_name text, repo_full_name text,
  release_external_id text, release_tag text, release_name text, release_body text,
  release_page_url text, release_api_url text, tarball_url text, zipball_url text,
  manifest_path text, manifest_status text, manifest_error text, manifest_json jsonb,
  service_slug text, service_key text, display_name_zh text, display_name_en text,
  icon_url text, auth_mode text, kind text, route_mode text, route_slug text,
  frontend_image text, frontend_internal_port int, backend_image text, backend_internal_port int,
  is_prerelease boolean, is_draft boolean, published_at timestamptz, synced_at timestamptz,
  created_by varchar, created_at timestamptz, updated_by varchar, updated_at timestamptz,
  deleted_by varchar, deleted_at timestamptz, is_deleted boolean);

INSERT INTO service_installation
SELECT * FROM dblink('src', 'SELECT * FROM service_installation')
AS t(id varchar, environment_code text, service_slug text, app_id text, service_key text,
  catalog_release_id varchar, desired_state text, install_status text, planned_launch_url text,
  install_values jsonb, notes text, last_error text,
  created_by varchar, created_at timestamptz, updated_by varchar, updated_at timestamptz,
  deleted_by varchar, deleted_at timestamptz, is_deleted boolean);

INSERT INTO service_install_operation
SELECT * FROM dblink('src', 'SELECT * FROM service_install_operation')
AS t(id varchar, installation_id varchar, operation_type text, status text,
  progress_percent int, current_step text, started_at timestamptz, finished_at timestamptz,
  error_code text, error_message text, recovery_hint text, rollback_status text,
  rollback_plan jsonb, rollback_completed_at timestamptz, metadata jsonb,
  created_by varchar, created_at timestamptz, updated_by varchar, updated_at timestamptz,
  deleted_by varchar, deleted_at timestamptz, is_deleted boolean);

INSERT INTO service_install_operation_log
SELECT * FROM dblink('src', 'SELECT * FROM service_install_operation_log')
AS t(id varchar, operation_id varchar, log_order int, level text, phase text,
  message text, details jsonb, occurred_at timestamptz,
  created_by varchar, created_at timestamptz, updated_by varchar, updated_at timestamptz,
  deleted_by varchar, deleted_at timestamptz, is_deleted boolean);

INSERT INTO service_route_binding
SELECT * FROM dblink('src', 'SELECT * FROM service_route_binding')
AS t(id varchar, installation_id varchar, route_mode text, route_host text, route_path text,
  public_url text, ingress_provider text, binding_metadata jsonb, is_active boolean,
  created_by varchar, created_at timestamptz, updated_by varchar, updated_at timestamptz,
  deleted_by varchar, deleted_at timestamptz, is_deleted boolean);

INSERT INTO service_runtime_allocation
SELECT * FROM dblink('src', 'SELECT * FROM service_runtime_allocation')
AS t(id varchar, installation_id varchar, component text, runtime_name text,
  container_name text, internal_port int, host_port int, health_url text, health_status text,
  runtime_metadata jsonb,
  created_by varchar, created_at timestamptz, updated_by varchar, updated_at timestamptz,
  deleted_by varchar, deleted_at timestamptz, is_deleted boolean);

-- 3k. tenant_db_connection (enums: db_ssl_mode_enum, tls_min_version_enum)
INSERT INTO tenant_db_connection (id, tenant_id, company_code, connection_name,
  db_host, db_port, db_name, db_user, db_password, db_schema,
  ssl_mode, tls_min_version, tls_verify_server_cert, tls_server_name, tls_ca_cert_pem,
  version, connection_verified_at, is_active, is_deleted,
  created_by, created_at, updated_by, updated_at, deleted_by, deleted_at)
SELECT id, tenant_id, company_code, connection_name,
  db_host, db_port, db_name, db_user, db_password, db_schema,
  ssl_mode::db_ssl_mode_enum, tls_min_version::tls_min_version_enum,
  tls_verify_server_cert, tls_server_name, tls_ca_cert_pem,
  version, connection_verified_at, is_active, is_deleted,
  created_by, created_at, updated_by, updated_at, deleted_by, deleted_at
FROM dblink('src',
  'SELECT id, tenant_id, company_code, connection_name,
    db_host, db_port, db_name, db_user, db_password, db_schema,
    ssl_mode::text, tls_min_version::text, tls_verify_server_cert,
    tls_server_name, tls_ca_cert_pem,
    version, connection_verified_at, is_active, is_deleted,
    created_by, created_at, updated_by, updated_at, deleted_by, deleted_at
  FROM tenant_db_connection'
) AS t(id varchar, tenant_id varchar, company_code text, connection_name text,
  db_host text, db_port int, db_name text, db_user text, db_password text, db_schema text,
  ssl_mode text, tls_min_version text, tls_verify_server_cert boolean,
  tls_server_name text, tls_ca_cert_pem text,
  version bigint, connection_verified_at timestamptz, is_active boolean, is_deleted boolean,
  created_by varchar, created_at timestamptz, updated_by varchar, updated_at timestamptz,
  deleted_by varchar, deleted_at timestamptz);

-- 3k-bis. tenant_db_connection_legacy (same source: central_db.tenant_db_connection)
INSERT INTO tenant_db_connection_legacy (id, tenant_id, company_code, connection_name,
  db_host, db_port, db_name, db_user, db_password, db_schema,
  ssl_mode, tls_min_version, tls_verify_server_cert, tls_server_name, tls_ca_cert_pem,
  version, connection_verified_at, is_active, is_deleted,
  created_by, created_at, updated_by, updated_at, deleted_by, deleted_at)
SELECT id, tenant_id, company_code, connection_name,
  db_host, db_port, db_name, db_user, db_password, db_schema,
  ssl_mode::db_ssl_mode_enum, tls_min_version::tls_min_version_enum,
  tls_verify_server_cert, tls_server_name, tls_ca_cert_pem,
  version, connection_verified_at, is_active, is_deleted,
  created_by, created_at, updated_by, updated_at, deleted_by, deleted_at
FROM dblink('src',
  'SELECT id, tenant_id, company_code, connection_name,
    db_host, db_port, db_name, db_user, db_password, db_schema,
    ssl_mode::text, tls_min_version::text, tls_verify_server_cert,
    tls_server_name, tls_ca_cert_pem,
    version, connection_verified_at, is_active, is_deleted,
    created_by, created_at, updated_by, updated_at, deleted_by, deleted_at
  FROM tenant_db_connection'
) AS t(id varchar, tenant_id varchar, company_code text, connection_name text,
  db_host text, db_port int, db_name text, db_user text, db_password text, db_schema text,
  ssl_mode text, tls_min_version text, tls_verify_server_cert boolean,
  tls_server_name text, tls_ca_cert_pem text,
  version bigint, connection_verified_at timestamptz, is_active boolean, is_deleted boolean,
  created_by varchar, created_at timestamptz, updated_by varchar, updated_at timestamptz,
  deleted_by varchar, deleted_at timestamptz);

-- 3l. tenant_db_provision (enums: provision_method_enum, tenant_provision_status_enum)
INSERT INTO tenant_db_provision (id, tenant_id, company_code, db_name, db_host,
  provision_method, status, init_sql_version, init_sql_checksum,
  started_at, completed_at, failed_at, failure_reason, executed_by,
  created_at, updated_at, deleted_at, created_by, updated_by, deleted_by, is_deleted)
SELECT id, tenant_id, company_code, db_name, db_host,
  provision_method::provision_method_enum, status::tenant_provision_status_enum,
  init_sql_version, init_sql_checksum,
  started_at, completed_at, failed_at, failure_reason, executed_by,
  created_at, updated_at, deleted_at, created_by, updated_by, deleted_by, is_deleted
FROM dblink('src',
  'SELECT id, tenant_id, company_code, db_name, db_host,
    provision_method::text, status::text, init_sql_version, init_sql_checksum,
    started_at, completed_at, failed_at, failure_reason, executed_by,
    created_at, updated_at, deleted_at, created_by, updated_by, deleted_by, is_deleted
  FROM tenant_db_provision'
) AS t(id varchar, tenant_id varchar, company_code text, db_name text, db_host text,
  provision_method text, status text, init_sql_version text, init_sql_checksum text,
  started_at timestamptz, completed_at timestamptz, failed_at timestamptz,
  failure_reason text, executed_by text,
  created_at timestamptz, updated_at timestamptz, deleted_at timestamptz,
  created_by varchar, updated_by varchar, deleted_by varchar, is_deleted boolean);

-- ===================================================================
-- 4. DIFFERENT-SCHEMA tables
-- ===================================================================

-- 4a. tenant_registry (lims extra: tenant_seq, office_phone, office_ext, mobile_phone)
INSERT INTO tenant_registry (
  id, company_code, company_legal_name, company_local_name,
  primary_domain, country_region, business_account_number, registered_address,
  contact_person_name, contact_position, contact_phone_number, contact_email,
  company_website, plan, max_accounts, subscription_years, storage_quota_gb,
  enabled_modules, db_architecture, db_ownership, pg_version,
  db_name, db_host, db_user, db_password,
  connection_verified_at, status, provisioned_at, last_health_check, last_notified_at,
  created_by, created_at, updated_by, updated_at, deleted_by, deleted_at, is_deleted)
SELECT id, company_code, company_legal_name, company_local_name,
  primary_domain, country_region, business_account_number, registered_address,
  contact_person_name, contact_position, contact_phone_number, contact_email,
  company_website, plan::tenant_plan_enum, max_accounts, subscription_years, storage_quota_gb,
  enabled_modules, db_architecture::db_architecture_enum, db_ownership::db_ownership_enum,
  pg_version, db_name, db_host, db_user, db_password,
  connection_verified_at, status::tenant_status_enum, provisioned_at, last_health_check,
  last_notified_at, created_by, created_at, updated_by, updated_at, deleted_by, deleted_at,
  is_deleted
FROM dblink('src',
  'SELECT id, company_code, company_legal_name, company_local_name,
    primary_domain, country_region, business_account_number, registered_address,
    contact_person_name, contact_position, contact_phone_number, contact_email,
    company_website, plan::text, max_accounts, subscription_years, storage_quota_gb,
    enabled_modules, db_architecture::text, db_ownership::text, pg_version,
    db_name, db_host, db_user, db_password,
    connection_verified_at, status::text, provisioned_at, last_health_check, last_notified_at,
    created_by, created_at, updated_by, updated_at, deleted_by, deleted_at, is_deleted
  FROM tenant_registry'
) AS t(id varchar, company_code text, company_legal_name text, company_local_name text,
  primary_domain text, country_region text, business_account_number text,
  registered_address text, contact_person_name text, contact_position text,
  contact_phone_number text, contact_email text, company_website text,
  plan text, max_accounts int, subscription_years int, storage_quota_gb int,
  enabled_modules jsonb, db_architecture text, db_ownership text, pg_version text,
  db_name text, db_host text, db_user text, db_password text,
  connection_verified_at timestamptz, status text, provisioned_at timestamptz,
  last_health_check timestamptz, last_notified_at timestamptz,
  created_by varchar, created_at timestamptz, updated_by varchar, updated_at timestamptz,
  deleted_by varchar, deleted_at timestamptz, is_deleted boolean);

-- 4b. tenant_db_endpoint (central_db: tenant_code PK; lims: tenant_id + site_code)
INSERT INTO tenant_db_endpoint (
  db_host, db_port, db_name, db_user, db_password,
  credential_ref, ssl_mode, tls_min_version, tls_verify_server_cert,
  tls_server_name, ca_cert_ref, tls_ca_cert_pem,
  connect_timeout_ms, pool_min, pool_max,
  status, version, created_at, created_by, updated_at, updated_by,
  deleted_at, is_deleted, tenant_id, site_code)
SELECT
  src.db_host, src.db_port, src.db_name, src.db_user, src.db_password,
  src.credential_ref, src.ssl_mode::db_ssl_mode_enum,
  src.tls_min_version::tls_min_version_enum,
  src.tls_verify_server_cert, src.tls_server_name, src.ca_cert_ref, src.tls_ca_cert_pem,
  src.connect_timeout_ms, src.pool_min, src.pool_max,
  src.status::tenant_db_endpoint_status_enum, src.version,
  src.created_at, src.created_by, src.updated_at, src.updated_by,
  src.deleted_at, src.is_deleted,
  tr.id,        -- map tenant_code → tenant_registry.id
  'UAT'::varchar
FROM dblink('src',
  'SELECT tenant_code, db_host, db_port, db_name, db_user, db_password,
    credential_ref, ssl_mode::text, tls_min_version::text, tls_verify_server_cert,
    tls_server_name, ca_cert_ref, tls_ca_cert_pem,
    connect_timeout_ms, pool_min, pool_max,
    status::text, version, created_at, created_by, updated_at, updated_by,
    deleted_at, is_deleted FROM tenant_db_endpoint'
) AS src(tenant_code varchar, db_host text, db_port int, db_name text, db_user text,
  db_password text, credential_ref text, ssl_mode text, tls_min_version text,
  tls_verify_server_cert boolean, tls_server_name text, ca_cert_ref text, tls_ca_cert_pem text,
  connect_timeout_ms int, pool_min int, pool_max int,
  status text, version bigint, created_at timestamptz, created_by text,
  updated_at timestamptz, updated_by text, deleted_at timestamptz, is_deleted boolean)
LEFT JOIN tenant_registry tr ON tr.company_code = src.tenant_code;

-- 4c. tenant_db_change_log (lims extra: tenant_id → left NULL)
INSERT INTO tenant_db_change_log (id, tenant_code, version, action, changed_by, changed_at,
  before_data, after_data)
SELECT * FROM dblink('src',
  'SELECT id, tenant_code, version, action, changed_by, changed_at,
    before_data, after_data FROM tenant_db_change_log'
) AS t(id varchar, tenant_code varchar, version bigint, action text, changed_by text,
  changed_at timestamptz, before_data jsonb, after_data jsonb);

-- 4d. tenant_license (enum: tenant_license_status_enum)
INSERT INTO tenant_license (id, tenant_id, max_users, modules, expires_at, issued_at,
  status, created_at, updated_at, deleted_at, created_by, updated_by, deleted_by, is_deleted)
SELECT id, tenant_id, max_users, modules, expires_at, issued_at,
  status::tenant_license_status_enum, created_at, updated_at, deleted_at,
  created_by, updated_by, deleted_by, is_deleted
FROM dblink('src',
  'SELECT id, tenant_id, max_users, modules, expires_at, issued_at,
    status::text, created_at, updated_at, deleted_at,
    created_by, updated_by, deleted_by, is_deleted FROM tenant_license'
) AS t(id varchar, tenant_id varchar, max_users int, modules jsonb,
  expires_at timestamptz, issued_at timestamptz, status text,
  created_at timestamptz, updated_at timestamptz, deleted_at timestamptz,
  created_by varchar, updated_by varchar, deleted_by varchar, is_deleted boolean);

-- 4e. tenant_schema_migration (enum: tenant_schema_migration_status_enum)
INSERT INTO tenant_schema_migration (id, tenant_id, company_code, migration_name,
  migration_file, status, applied_at, notes, applied_by,
  created_at, updated_at, deleted_at, created_by, updated_by, deleted_by, is_deleted)
SELECT id, tenant_id, company_code, migration_name, migration_file,
  status::tenant_schema_migration_status_enum, applied_at, notes, applied_by,
  created_at, updated_at, deleted_at, created_by, updated_by, deleted_by, is_deleted
FROM dblink('src',
  'SELECT id, tenant_id, company_code, migration_name, migration_file,
    status::text, applied_at, notes, applied_by,
    created_at, updated_at, deleted_at, created_by, updated_by, deleted_by, is_deleted
  FROM tenant_schema_migration'
) AS t(id varchar, tenant_id varchar, company_code text, migration_name text,
  migration_file text, status text, applied_at timestamptz, notes text, applied_by varchar,
  created_at timestamptz, updated_at timestamptz, deleted_at timestamptz,
  created_by varchar, updated_by varchar, deleted_by varchar, is_deleted boolean);

-- 4f. tenant_user_approval_request (enum: tenant_user_approval_status_enum)
INSERT INTO tenant_user_approval_request (id, tenant_id, company_code, tenant_user_id,
  requested_by, reviewed_by, payload, status, reviewed_at, review_comment,
  created_by, created_at, updated_by, updated_at, deleted_by, deleted_at, is_deleted)
SELECT id, tenant_id, company_code, tenant_user_id,
  requested_by, reviewed_by, payload, status::tenant_user_approval_status_enum,
  reviewed_at, review_comment,
  created_by, created_at, updated_by, updated_at, deleted_by, deleted_at, is_deleted
FROM dblink('src',
  'SELECT id, tenant_id, company_code, tenant_user_id,
    requested_by, reviewed_by, payload, status::text, reviewed_at, review_comment,
    created_by, created_at, updated_by, updated_at, deleted_by, deleted_at, is_deleted
  FROM tenant_user_approval_request'
) AS t(id varchar, tenant_id varchar, company_code text, tenant_user_id text,
  requested_by varchar, reviewed_by varchar, payload jsonb, status text,
  reviewed_at timestamptz, review_comment text,
  created_by varchar, created_at timestamptz, updated_by varchar, updated_at timestamptz,
  deleted_by varchar, deleted_at timestamptz, is_deleted boolean);

-- ===================================================================
-- 5. Re-enable FK constraints
-- ===================================================================
SET session_replication_role = 'origin';

-- ===================================================================
-- 6. Disconnect dblink
-- ===================================================================
SELECT dblink_disconnect('src');

-- ===================================================================
-- 7. Final summary
-- ===================================================================
DO $$
DECLARE
  r RECORD;
  cnt bigint;
BEGIN
  RAISE NOTICE '========= Migration Summary =========';
  FOR r IN
    SELECT schemaname, tablename FROM pg_tables
    WHERE schemaname NOT IN ('pg_catalog','information_schema')
    ORDER BY schemaname, tablename
  LOOP
    EXECUTE format('SELECT count(*) FROM %I.%I', r.schemaname, r.tablename) INTO cnt;
    RAISE NOTICE '  %-45s %s rows', r.schemaname || '.' || r.tablename, cnt;
  END LOOP;
  RAISE NOTICE '=====================================';
  RAISE NOTICE '✓ central_db → lims_central_db migration complete';
END $$;

COMMIT;
