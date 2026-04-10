-- =============================================================
-- 083_final_cleanup.sql
-- Purpose:
--   Finalize endpoint-only architecture
--   Remove legacy tenant_db_connection safely
-- =============================================================

BEGIN;

DO $$
BEGIN
  RAISE NOTICE '▶ Starting 083_final_cleanup.sql';
END $$;

-- =============================================================
-- 1. Safety check (VERY IMPORTANT)
-- =============================================================
DO $$
DECLARE
  v_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO v_count
  FROM tenant_db_connection
  WHERE is_active = TRUE
    AND COALESCE(is_deleted, FALSE) = FALSE;

  IF v_count > 0 THEN
    RAISE WARNING '⚠ tenant_db_connection still has active rows: %', v_count;
    RAISE WARNING '⚠ Ensure system is fully migrated before DROP';
  ELSE
    RAISE NOTICE '✓ No active tenant_db_connection rows';
  END IF;
END $$;

-- =============================================================
-- 2. Final backup (safety)
-- =============================================================
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_tables WHERE tablename = 'tenant_db_connection_backup'
  ) THEN
    EXECUTE '
      CREATE TABLE tenant_db_connection_backup AS
      SELECT * FROM tenant_db_connection
    ';
    RAISE NOTICE '✓ Backup created: tenant_db_connection_backup';
  ELSE
    RAISE NOTICE '↺ Backup already exists';
  END IF;
END $$;

-- =============================================================
-- 3. Drop triggers on tenant_db_connection
-- =============================================================
DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN
    SELECT tgname
    FROM pg_trigger tg
    JOIN pg_class t ON t.oid = tg.tgrelid
    WHERE t.relname = 'tenant_db_connection'
      AND NOT tg.tgisinternal
  LOOP
    EXECUTE format(
      'DROP TRIGGER IF EXISTS %I ON tenant_db_connection',
      r.tgname
    );
    RAISE NOTICE '✓ Dropped trigger: %', r.tgname;
  END LOOP;
END $$;

-- =============================================================
-- 4. Drop function blocker (optional cleanup)
-- =============================================================
DROP FUNCTION IF EXISTS fn_block_tenant_db_connection_write CASCADE;

-- =============================================================
-- 5. Drop indexes (optional)
-- =============================================================
DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN
    SELECT indexname
    FROM pg_indexes
    WHERE tablename = 'tenant_db_connection'
  LOOP
    EXECUTE format('DROP INDEX IF EXISTS %I', r.indexname);
    RAISE NOTICE '✓ Dropped index: %', r.indexname;
  END LOOP;
END $$;

-- =============================================================
-- 6. Drop table (FINAL STEP)
-- =============================================================
DROP TABLE IF EXISTS tenant_db_connection CASCADE;

RAISE NOTICE '🔥 tenant_db_connection DROPPED';

-- =============================================================
-- 7. Enforce endpoint integrity (IMPORTANT)
-- =============================================================

-- Ensure tenant_id FK is enforced
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'fk_endpoint_tenant_id'
  ) THEN
    ALTER TABLE tenant_db_endpoint
      ADD CONSTRAINT fk_endpoint_tenant_id
      FOREIGN KEY (tenant_id)
      REFERENCES tenant_registry(id)
      ON DELETE CASCADE;
    RAISE NOTICE '✓ FK tenant_db_endpoint → tenant_registry(id)';
  ELSE
    RAISE NOTICE '↺ FK already exists';
  END IF;
END $$;

-- =============================================================
-- 8. Add NOT NULL enforcement (stronger integrity)
-- =============================================================
ALTER TABLE tenant_db_endpoint
  ALTER COLUMN tenant_id SET NOT NULL,
  ALTER COLUMN db_host SET NOT NULL,
  ALTER COLUMN db_name SET NOT NULL,
  ALTER COLUMN db_user SET NOT NULL;

-- =============================================================
-- 9. Optional: prevent soft delete misuse
-- =============================================================
-- (optional but recommended)
ALTER TABLE tenant_db_endpoint
  ALTER COLUMN is_deleted SET DEFAULT FALSE;

-- =============================================================
-- 10. Final validation
-- =============================================================
DO $$
DECLARE
  v_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO v_count
  FROM tenant_db_endpoint
  WHERE is_deleted = FALSE;

  RAISE NOTICE '✓ Active tenant_db_endpoint rows = %', v_count;
END $$;

DO $$
BEGIN
  RAISE NOTICE '✅ 083_final_cleanup.sql completed successfully';
END $$;

COMMIT;
