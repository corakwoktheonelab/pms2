-- =============================================================
-- 090_schema_patch.sql
-- Purpose:
--   to coreesponding the Update model of  TenantDBEndpoint:
--   add the audit fields (deleted_at, deleted_by) and fix the tenant_id with FK constraint
--   for better data integrity and auditability.
--   also, to remove plaintext db_password and use credential_ref for better security.
-- Design Principles:
--   - FK-safe
--   - gen_nano_id() only
--   - audit-compatible
--   - NO plaintext db_password
--   - ADMIN / ONE ready for development
--   - NHY reserved for Saga / full flow testing
-- =============================================================
DO $$
BEGIN
  RAISE NOTICE '▶ Starting 090_schema_patch.sql';
END $$;

DO $$
BEGIN

  -- deleted_at（你已經有，但保險）
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name='tenant_db_endpoint'
    AND column_name='deleted_at'
  ) THEN
    ALTER TABLE tenant_db_endpoint ADD COLUMN deleted_at TIMESTAMP;
  END IF;

  -- deleted_by（你現在缺）
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name='tenant_db_endpoint'
    AND column_name='deleted_by'
  ) THEN
    ALTER TABLE tenant_db_endpoint ADD COLUMN deleted_by TEXT;
  END IF;

END $$;

-- 修正錯 tenant_id（用 db_name 對應）
UPDATE tenant_db_endpoint tde
SET tenant_id = tr.id
FROM tenant_registry tr
WHERE tde.db_name = 'tenant_00001'
AND tr.company_code = 'ADMIN';

UPDATE tenant_db_endpoint tde
SET tenant_id = tr.id
FROM tenant_registry tr
WHERE tde.db_name = 'tenant_00002'
AND tr.company_code = 'ONE';

UPDATE tenant_db_endpoint tde
SET tenant_id = tr.id
FROM tenant_registry tr
WHERE tde.db_name = 'tenant_00003'
AND tr.company_code = 'NHY';

DO $$
BEGIN
  -- 先 drop（避免 duplicate）
  ALTER TABLE tenant_db_endpoint
  DROP CONSTRAINT IF EXISTS fk_tenant_db_endpoint;

  -- 再加 FK
  ALTER TABLE tenant_db_endpoint
  ADD CONSTRAINT fk_tenant_db_endpoint
  FOREIGN KEY (tenant_id)
  REFERENCES tenant_registry(id)
  ON DELETE CASCADE;

EXCEPTION
  WHEN others THEN
    RAISE NOTICE 'FK creation skipped or failed: %', SQLERRM;
END $$;

UPDATE tenant_db_endpoint
SET
  db_password = NULL,
  credential_ref = 'env:TENANT_DB_PASS'
WHERE credential_ref = 'inline_encrypted';

CREATE INDEX IF NOT EXISTS idx_tenant_db_endpoint_tenant_id
ON tenant_db_endpoint(tenant_id);

SELECT tr.company_code, tde.db_name
FROM tenant_db_endpoint tde
JOIN tenant_registry tr ON tr.id = tde.tenant_id;