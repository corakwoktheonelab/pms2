-- Reconcile provider-managed tenant DB routing in central_db.
-- Source of truth: tenant_registry rows.
-- Local Docker naming is derived from tenant_seq when available:
--   db_name = tenant_00001
--   db_host = tenant_00001_db
-- Safe to run multiple times.

BEGIN;

CREATE TEMP TABLE tmp_provider_tenant_registry_routing
ON COMMIT DROP
AS
SELECT
  tr.id AS tenant_id,
  tr.company_code,
  CASE
    WHEN tr.tenant_seq IS NOT NULL THEN 'tenant_' || LPAD(tr.tenant_seq::text, 5, '0')
    ELSE NULLIF(BTRIM(tr.db_name), '')
  END AS db_name,
  CASE
    WHEN tr.tenant_seq IS NOT NULL THEN 'tenant_' || LPAD(tr.tenant_seq::text, 5, '0') || '_db'
    ELSE NULLIF(BTRIM(tr.db_host), '')
  END AS db_host,
  NULLIF(BTRIM(tr.db_user), '') AS db_user,
  NULLIF(tr.db_password, '') AS db_password,
  COALESCE(tr.connection_verified_at, NOW()) AS connection_verified_at,
  (tr.status = 'active') AS is_active,
  CASE
    WHEN tr.status = 'active' THEN 'active'::tenant_db_endpoint_status_enum
    ELSE 'disabled'::tenant_db_endpoint_status_enum
  END AS endpoint_status,
  COALESCE(tr.created_by, 'system') AS created_by,
  COALESCE(tr.created_at, NOW()) AS created_at,
  COALESCE(tr.updated_by, tr.created_by, 'system') AS updated_by,
  COALESCE(tr.updated_at, NOW()) AS updated_at
FROM tenant_registry tr
WHERE tr.is_deleted = FALSE
  AND COALESCE(tr.db_ownership::text, 'provider') = 'provider'
  AND NULLIF(BTRIM(tr.company_code), '') IS NOT NULL
  AND (
    tr.tenant_seq IS NOT NULL
    OR NULLIF(BTRIM(tr.db_name), '') IS NOT NULL
    OR NULLIF(BTRIM(tr.db_host), '') IS NOT NULL
  );

UPDATE tenant_registry tr
SET
  db_name = src.db_name,
  db_host = src.db_host,
  updated_at = NOW()
FROM tmp_provider_tenant_registry_routing src
WHERE tr.id = src.tenant_id
  AND (
    tr.db_name IS DISTINCT FROM src.db_name
    OR tr.db_host IS DISTINCT FROM src.db_host
  );
/* tenant_db_connection is phased out 
  but we still want to backfill it for the admin tenant for historical consistency and to support any legacy code paths that may reference it.
* tenant_db_endpoint is the new source of truth for tenant database connection info, 
*/
/*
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
)
SELECT
  gen_nano_id('tenant_db_connection'),
  src.tenant_id,
  src.company_code,
  'primary',
  src.db_host,
  5432,
  src.db_name,
  src.db_user,
  src.db_password,
  'public',
  'disable'::db_ssl_mode_enum,
  'tlsv1_3'::tls_min_version_enum,
  FALSE,
  1,
  src.connection_verified_at,
  src.is_active,
  FALSE,
  src.created_by,
  src.created_at,
  src.updated_by,
  NOW()
FROM tmp_provider_tenant_registry_routing src
WHERE src.db_host IS NOT NULL
  AND src.db_name IS NOT NULL
  AND src.db_user IS NOT NULL
  AND src.db_password IS NOT NULL
ON CONFLICT (company_code, connection_name, is_deleted) DO UPDATE
SET
  tenant_id = EXCLUDED.tenant_id,
  db_host = EXCLUDED.db_host,
  db_port = EXCLUDED.db_port,
  db_name = EXCLUDED.db_name,
  db_user = EXCLUDED.db_user,
  db_password = EXCLUDED.db_password,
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
)
SELECT
  src.company_code,
  src.db_host,
  5432,
  src.db_name,
  src.db_user,
  src.db_password,
  'inline_encrypted',
  'disable'::db_ssl_mode_enum,
  'tlsv1_3'::tls_min_version_enum,
  FALSE,
  3000,
  1,
  20,
  src.endpoint_status,
  1,
  src.created_at,
  src.created_by,
  NOW(),
  src.updated_by,
  FALSE
FROM tmp_provider_tenant_registry_routing src
WHERE src.db_host IS NOT NULL
  AND src.db_name IS NOT NULL
  AND src.db_user IS NOT NULL
  AND src.db_password IS NOT NULL
ON CONFLICT (tenant_code) DO UPDATE
SET
  db_host = EXCLUDED.db_host,
  db_port = EXCLUDED.db_port,
  db_name = EXCLUDED.db_name,
  db_user = EXCLUDED.db_user,
  db_password = EXCLUDED.db_password,
  credential_ref = EXCLUDED.credential_ref,
  status = EXCLUDED.status,
  updated_by = EXCLUDED.updated_by,
  updated_at = NOW(),
  is_deleted = FALSE,
  deleted_at = NULL,
  version = CASE
    WHEN tenant_db_endpoint.db_host IS DISTINCT FROM EXCLUDED.db_host
      OR tenant_db_endpoint.db_port IS DISTINCT FROM EXCLUDED.db_port
      OR tenant_db_endpoint.db_name IS DISTINCT FROM EXCLUDED.db_name
      OR tenant_db_endpoint.db_user IS DISTINCT FROM EXCLUDED.db_user
      OR tenant_db_endpoint.db_password IS DISTINCT FROM EXCLUDED.db_password
      OR tenant_db_endpoint.credential_ref IS DISTINCT FROM EXCLUDED.credential_ref
      OR tenant_db_endpoint.status IS DISTINCT FROM EXCLUDED.status
      OR tenant_db_endpoint.is_deleted IS DISTINCT FROM FALSE
    THEN tenant_db_endpoint.version + 1
    ELSE tenant_db_endpoint.version
  END;

COMMIT;

-- Verification:
-- SELECT company_code, tenant_seq, db_name, db_host, db_user
-- FROM tenant_registry
-- WHERE is_deleted = FALSE
-- ORDER BY company_code;
--
-- SELECT company_code, db_host, db_port, db_name, db_user, is_active, version
-- FROM tenant_db_connection
-- WHERE is_deleted = FALSE
-- ORDER BY company_code;
--
-- SELECT tenant_code, db_host, db_port, db_name, db_user, status, version
-- FROM tenant_db_endpoint
-- WHERE is_deleted = FALSE
-- ORDER BY tenant_code;
