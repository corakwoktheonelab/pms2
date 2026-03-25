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
-- fail fast
DO $$
BEGIN
  IF EXISTS (
    SELECT company_code
    FROM tenant_db_connection
    WHERE connection_name = 'primary'
    GROUP BY company_code
    HAVING COUNT(*) > 1
  ) THEN
    RAISE EXCEPTION 'Duplicate primary connection detected';
  END IF;
END $$;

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
  tdc.tenant_id,   -- ✅ 正確（不是 tdc.id）
  tdc.db_host,
  COALESCE(tdc.db_port, 5432),
  tdc.db_name,
  tdc.db_user,
  tdc.db_password,
  'inline_encrypted',
  COALESCE(tdc.ssl_mode, 'disable')::db_ssl_mode_enum,
  COALESCE(tdc.tls_min_version, 'tlsv1_3')::tls_min_version_enum,
  COALESCE(tdc.tls_verify_server_cert, FALSE),
  tdc.tls_server_name,
  tdc.tls_ca_cert_pem,
  3000,
  1,
  20,
  'active'::tenant_db_endpoint_status_enum,
  COALESCE(tdc.version, 1),
  COALESCE(tdc.created_at, NOW()),
  tdc.created_by,
  COALESCE(tdc.updated_at, NOW()),
  COALESCE(tdc.updated_by, tdc.created_by, 'migration-082'),
  tdc.deleted_at,
  COALESCE(tdc.is_deleted, FALSE)
FROM tenant_db_connection tdc
JOIN tenant_registry tr
  ON tr.id = tdc.tenant_id   -- ✅ 正確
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
  is_deleted = FALSE;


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
  tdc.tenant_id AS connection_tenant_id,
  tdc.company_code,
  tdc.connection_name,
  tdc.db_host AS legacy_db_host,
  tdc.db_port AS legacy_db_port,
  tdc.db_name AS legacy_db_name,
  tdc.db_user AS legacy_db_user,
  tdc.is_active,
  tdc.is_deleted,
  tdc.updated_at AS legacy_updated_at,
  tde.tenant_id AS endpoint_tenant_id,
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
  ON tde.tenant_id = tdc.tenant_id;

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
    ON tde.tenant_id = tdc.company_code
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