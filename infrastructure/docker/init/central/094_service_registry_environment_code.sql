-- =============================================================
-- 094_service_registry_environment_code.sql
-- Purpose:
--   Add environment_code column to os_service_registry, and
--   replace the single-column unique on app_id with a composite
--   unique on (environment_code, app_id).
-- Notes:
--   - Safe to run on existing DBs with data
--   - Backfills existing rows with 'shared'
--   - Idempotent: all DDL guarded by IF NOT EXISTS / IF EXISTS
-- =============================================================

DO $$
BEGIN
  RAISE NOTICE '▶ Starting 094_service_registry_environment_code.sql';
END $$;

BEGIN;

-- 1. Add the column if missing
ALTER TABLE public.os_service_registry
  ADD COLUMN IF NOT EXISTS environment_code TEXT NOT NULL DEFAULT 'shared';

-- 2. Drop the old single-column unique on app_id (if it exists)
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE table_schema = 'public'
      AND table_name   = 'os_service_registry'
      AND constraint_name = 'os_service_registry_app_id_key'
  ) THEN
    ALTER TABLE public.os_service_registry
      DROP CONSTRAINT os_service_registry_app_id_key;
    RAISE NOTICE '  ↳ Dropped old unique constraint os_service_registry_app_id_key';
  END IF;
END $$;

-- 3. Create composite unique (environment_code, app_id)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE table_schema = 'public'
      AND table_name   = 'os_service_registry'
      AND constraint_name = 'uq_os_service_registry_environment_app'
  ) THEN
    ALTER TABLE public.os_service_registry
      ADD CONSTRAINT uq_os_service_registry_environment_app
        UNIQUE (environment_code, app_id);
    RAISE NOTICE '  ↳ Created composite unique (environment_code, app_id)';
  END IF;
END $$;

-- 4. Add supporting indexes
CREATE INDEX IF NOT EXISTS idx_os_service_registry_env_service_key
  ON public.os_service_registry(environment_code, service_key);

CREATE INDEX IF NOT EXISTS idx_os_service_registry_env_enabled_sort
  ON public.os_service_registry(environment_code, is_enabled, is_deleted, sort_order);

COMMIT;

DO $$
BEGIN
  RAISE NOTICE '✓ Completed 094_service_registry_environment_code.sql';
END $$;
