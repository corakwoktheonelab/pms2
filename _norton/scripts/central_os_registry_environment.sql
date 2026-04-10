-- Environment-enable os_service_registry on an existing central_db.
-- Safe to apply multiple times after the base central schema already exists.

ALTER TABLE os_service_registry
  ADD COLUMN IF NOT EXISTS environment_code TEXT NOT NULL DEFAULT 'shared';

UPDATE os_service_registry
SET environment_code = 'shared'
WHERE environment_code IS NULL OR btrim(environment_code) = '';

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.table_constraints
    WHERE table_name = 'os_service_registry'
      AND constraint_name = 'os_service_registry_app_id_key'
  ) THEN
    ALTER TABLE os_service_registry
      DROP CONSTRAINT os_service_registry_app_id_key;
  END IF;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS uq_os_service_registry_environment_app
  ON os_service_registry (environment_code, app_id);

CREATE INDEX IF NOT EXISTS idx_os_service_registry_active
  ON os_service_registry (environment_code, sort_order, app_id)
  WHERE is_deleted = FALSE AND deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_os_service_registry_service_key_active
  ON os_service_registry (environment_code, service_key)
  WHERE is_deleted = FALSE AND deleted_at IS NULL;
