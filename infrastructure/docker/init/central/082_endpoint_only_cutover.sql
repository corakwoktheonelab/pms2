-- =============================================================
-- 082_endpoint_only_cutover.sql
-- Purpose:
--   1. Backfill tenant_db_endpoint from tenant_db_connection
--   2. Mark tenant_db_connection as phased-out / read-only
--   3. Prepare central DB for endpoint-only routing
-- Compatible:
--   PostgreSQL 18
-- Notes:
--   - Safe to run multiple times
--   - Does NOT drop tenant_db_connection
--   - Does NOT drop legacy columns automatically
-- =============================================================

BEGIN;

DO $$
BEGIN
  RAISE NOTICE '▶ Starting 082_endpoint_only_cutover.sql';
END $$;

-- =============================================================
-- 1. Ensure tenant_db_endpoint exists
-- =============================================================
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.tables
    WHERE table_name = 'tenant_db_endpoint'
  ) THEN
    RAISE EXCEPTION 'tenant_db_endpoint does not exist. Run base schema migration first.';
  END IF;
END $$;

-- =============================================================
-- 2. Backfill tenant_db_endpoint from tenant_db_connection
--    Only for active primary connections
-- =============================================================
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
  tls_server_name,
  tls_ca_cert_pem,
  connect_timeout_ms,
  pool_min,
  pool_max,
  status,
  version,
  created_at,
  created_by,
  updated_at,
  updated_by,
  deleted_at,
  is_deleted
)
SELECT
  tdc.tenant_id,
  tdc.db_host,
  COALESCE(tdc.db_port, 5432) AS db_port,
  tdc.db_name,
  tdc.db_user,
  tdc.db_password,
  'inline_encrypted' AS credential_ref,
  COALESCE(tdc.ssl_mode, 'disable')::db_ssl_mode_enum AS ssl_mode,
  COALESCE(tdc.tls_min_version, 'tlsv1_3')::tls_min_version_enum AS tls_min_version,
  COALESCE(tdc.tls_verify_server_cert, FALSE) AS tls_verify_server_cert,
  tdc.tls_server_name,
  tdc.tls_ca_cert_pem,
  3000 AS connect_timeout_ms,
  1 AS pool_min,
  20 AS pool_max,
  'active'::tenant_db_endpoint_status_enum AS status,
  COALESCE(tdc.version, 1) AS version,
  COALESCE(tdc.created_at, NOW()) AS created_at,
  tdc.created_by,
  COALESCE(tdc.updated_at, NOW()) AS updated_at,
  COALESCE(tdc.updated_by, tdc.created_by, 'migration-082') AS updated_by,
  tdc.deleted_at,
  COALESCE(tdc.is_deleted, FALSE) AS is_deleted
FROM tenant_db_connection tdc
JOIN tenant_registry tr
  ON tr.id = tdc.tenant_id
WHERE tdc.connection_name = 'primary'
  AND tdc.is_active = TRUE
  AND COALESCE(tdc.is_deleted, FALSE) = FALSE
  AND COALESCE(tr.is_deleted, FALSE) = FALSE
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
  tls_server_name = EXCLUDED.tls_server_name,
  tls_ca_cert_pem = EXCLUDED.tls_ca_cert_pem,
  connect_timeout_ms = EXCLUDED.connect_timeout_ms,
  pool_min = EXCLUDED.pool_min,
  pool_max = EXCLUDED.pool_max,
  status = EXCLUDED.status,
  updated_at = NOW(),
  updated_by = 'migration-082',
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
      OR tenant_db_endpoint.tls_server_name IS DISTINCT FROM EXCLUDED.tls_server_name
      OR tenant_db_endpoint.tls_ca_cert_pem IS DISTINCT FROM EXCLUDED.tls_ca_cert_pem
      OR tenant_db_endpoint.connect_timeout_ms IS DISTINCT FROM EXCLUDED.connect_timeout_ms
      OR tenant_db_endpoint.pool_min IS DISTINCT FROM EXCLUDED.pool_min
      OR tenant_db_endpoint.pool_max IS DISTINCT FROM EXCLUDED.pool_max
      OR tenant_db_endpoint.status IS DISTINCT FROM EXCLUDED.status
      OR tenant_db_endpoint.is_deleted IS DISTINCT FROM FALSE
    THEN COALESCE(tenant_db_endpoint.version, 1) + 1
    ELSE tenant_db_endpoint.version
  END;

DO $$
DECLARE
  v_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO v_count
  FROM tenant_db_endpoint
  WHERE is_deleted = FALSE;

  RAISE NOTICE '✓ tenant_db_endpoint active row count = %', v_count;
END $$;

-- =============================================================
-- 3. Optional safety metadata on tenant_db_connection
--    Add comment to show table is phased out
-- =============================================================
COMMENT ON TABLE tenant_db_connection IS
'PHASED OUT: legacy tenant routing source. Read-only for migration compatibility. Use tenant_db_endpoint instead.';

COMMENT ON COLUMN tenant_db_connection.connection_name IS
'Legacy routing key. endpoint-only mode should not depend on this table.';

-- =============================================================
-- 4. Block INSERT / UPDATE / DELETE on tenant_db_connection
--    except when explicit bypass flag is enabled
-- =============================================================
CREATE OR REPLACE FUNCTION fn_block_tenant_db_connection_write()
RETURNS trigger AS $$
BEGIN
  IF current_setting('app.allow_legacy_tenant_db_connection_write', true) = 'true' THEN
    RETURN COALESCE(NEW, OLD);
  END IF;

  RAISE EXCEPTION
    'tenant_db_connection is phased out. Write operations are blocked. Use tenant_db_endpoint instead.';
END;
$$ LANGUAGE plpgsql;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_trigger
    WHERE tgname = 'trg_block_tenant_db_connection_write'
  ) THEN
    CREATE TRIGGER trg_block_tenant_db_connection_write
    BEFORE INSERT OR UPDATE OR DELETE
    ON tenant_db_connection
    FOR EACH ROW
    EXECUTE FUNCTION fn_block_tenant_db_connection_write();

    RAISE NOTICE '✓ Trigger trg_block_tenant_db_connection_write created';
  ELSE
    RAISE NOTICE '↺ Trigger trg_block_tenant_db_connection_write already exists';
  END IF;
END $$;

-- =============================================================
-- 5. Create compatibility view for audit / inspection
-- =============================================================
CREATE OR REPLACE VIEW vw_tenant_db_connection_legacy_status AS
SELECT
  tdc.id,
  tdc.tenant_id,
  tdc.company_code,
  tdc.connection_name,
  tdc.db_host AS legacy_db_host,
  tdc.db_port AS legacy_db_port,
  tdc.db_name AS legacy_db_name,
  tdc.db_user AS legacy_db_user,
  tdc.is_active,
  tdc.is_deleted,
  tdc.updated_at AS legacy_updated_at,
  tr.company_code AS tenant_code,
  tde.db_host AS endpoint_db_host,
  tde.db_port AS endpoint_db_port,
  tde.db_name AS endpoint_db_name,
  tde.db_user AS endpoint_db_user,
  tde.status AS endpoint_status,
  tde.version AS endpoint_version,
  tde.updated_at AS endpoint_updated_at,
  CASE
    WHEN tde.tenant_id IS NULL THEN 'missing_endpoint'
    WHEN tdc.db_host IS DISTINCT FROM tde.db_host
      OR COALESCE(tdc.db_port, 5432) IS DISTINCT FROM tde.db_port
      OR tdc.db_name IS DISTINCT FROM tde.db_name
      OR tdc.db_user IS DISTINCT FROM tde.db_user
    THEN 'drift'
    ELSE 'aligned'
  END AS compare_status
FROM tenant_db_connection tdc
LEFT JOIN tenant_db_endpoint tde
  ON tde.tenant_id = tdc.tenant_id
LEFT JOIN tenant_registry tr
  ON tr.id = tde.tenant_id;

COMMENT ON VIEW vw_tenant_db_connection_legacy_status IS
'Compatibility inspection view: compare legacy tenant_db_connection with tenant_db_endpoint.';

-- =============================================================
-- 6. Validation summary
-- =============================================================
DO $$
DECLARE
  v_missing_endpoint_count INTEGER;
  v_drift_count INTEGER;
BEGIN
  SELECT COUNT(*)
  INTO v_missing_endpoint_count
  FROM tenant_db_connection tdc
  LEFT JOIN tenant_db_endpoint tde
    ON tde.tenant_id = tdc.tenant_id
  WHERE tdc.connection_name = 'primary'
    AND tdc.is_active = TRUE
    AND COALESCE(tdc.is_deleted, FALSE) = FALSE
    AND tde.tenant_id IS NULL;

  SELECT COUNT(*)
  INTO v_drift_count
  FROM vw_tenant_db_connection_legacy_status
  WHERE compare_status = 'drift';

  RAISE NOTICE '✓ Missing endpoint rows = %', v_missing_endpoint_count;
  RAISE NOTICE '✓ Drift rows = %', v_drift_count;
END $$;

DO $$
BEGIN
  RAISE NOTICE '✅ 082_endpoint_only_cutover.sql completed successfully';
END $$;

COMMIT;
