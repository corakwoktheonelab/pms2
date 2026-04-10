-- Repair tenant_db_endpoint mapping after duplicate tenant approval clicks.
-- Safe to run multiple times for the current affected tenants.
--
-- Affected tenants:
--   ONE -> tenant_registry_20260327_00002 -> tenant_00005 / tenant_00005_db
--   NHY -> tenant_registry_20260327_00003 -> tenant_00006 / tenant_00006_db
--
-- This script:
--   1. realigns tenant_db_endpoint db_name/db_host to tenant_registry.tenant_db_name
--   2. preserves existing credentials and status
--   3. marks stale running tenant_onboarding sagas as failed
--   4. prints verification output

BEGIN;

WITH expected_mapping AS (
  SELECT
    'tenant_registry_20260327_00002'::varchar(100) AS tenant_id,
    'ONE'::text AS company_code,
    'tenant_00005'::text AS expected_db_name,
    'tenant_00005_db'::text AS expected_db_host
  UNION ALL
  SELECT
    'tenant_registry_20260327_00003'::varchar(100),
    'NHY'::text,
    'tenant_00006'::text,
    'tenant_00006_db'::text
)
UPDATE tenant_db_endpoint AS tde
SET
  db_name = expected_mapping.expected_db_name,
  db_host = expected_mapping.expected_db_host,
  updated_at = NOW(),
  updated_by = COALESCE(NULLIF(tde.updated_by, ''), 'ops_mapping_fix'),
  deleted_at = NULL,
  deleted_by = NULL,
  is_deleted = FALSE,
  version = CASE
    WHEN tde.db_name IS DISTINCT FROM expected_mapping.expected_db_name
      OR tde.db_host IS DISTINCT FROM expected_mapping.expected_db_host
      OR tde.is_deleted IS DISTINCT FROM FALSE
    THEN COALESCE(tde.version, 1) + 1
    ELSE tde.version
  END
FROM expected_mapping
WHERE tde.tenant_id = expected_mapping.tenant_id;

UPDATE tenant_provision_saga
SET
  status = 'failed'::tenant_provision_saga_status_enum,
  failed_at = COALESCE(failed_at, NOW()),
  last_error_code = COALESCE(last_error_code, 'stale_running_saga'),
  last_error_message = COALESCE(
    NULLIF(last_error_message, ''),
    'Marked failed by ops mapping fix after duplicate approval clicks'
  ),
  updated_at = NOW(),
  updated_by = COALESCE(NULLIF(updated_by, ''), 'ops_mapping_fix')
WHERE status = 'running'::tenant_provision_saga_status_enum
  AND tenant_id IN (
    'tenant_registry_20260327_00002',
    'tenant_registry_20260327_00003'
  );

COMMIT;

-- Verification:
-- SELECT
--   tr.id,
--   tr.company_code,
--   tr.tenant_db_name,
--   tde.db_name,
--   tde.db_host,
--   tde.status,
--   tde.version
-- FROM tenant_registry tr
-- JOIN tenant_db_endpoint tde
--   ON tde.tenant_id = tr.id
-- WHERE tr.id IN (
--   'tenant_registry_20260327_00002',
--   'tenant_registry_20260327_00003'
-- )
-- ORDER BY tr.company_code;
--
-- SELECT
--   id,
--   tenant_id,
--   company_code,
--   status,
--   current_step,
--   started_at,
--   completed_at,
--   failed_at,
--   last_error_code
-- FROM tenant_provision_saga
-- WHERE tenant_id IN (
--   'tenant_registry_20260327_00002',
--   'tenant_registry_20260327_00003'
-- )
-- ORDER BY started_at;
