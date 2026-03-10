-- Cleanup script for duplicate/orphan tenant licenses created by old onboarding flow
-- Safe behavior:
-- 1) Soft-delete orphan records (tenant_id IS NULL)
-- 2) Soft-delete duplicate active records per tenant_id, keeping newest row

BEGIN;

-- 1) Orphan rows (cannot be mapped to tenant registry)
UPDATE tenant_licenses
SET
  status = 'revoked'::tenant_license_status_enum,
  is_deleted = true,
  deleted_at = NOW(),
  updated_at = NOW()
WHERE tenant_id IS NULL
  AND COALESCE(is_deleted, false) = false;

-- 2) Keep latest license per tenant, soft-delete older duplicates
WITH ranked AS (
  SELECT
    id,
    tenant_id,
    ROW_NUMBER() OVER (
      PARTITION BY tenant_id
      ORDER BY COALESCE(updated_at, created_at, issued_at) DESC NULLS LAST, id DESC
    ) AS rn
  FROM tenant_licenses
  WHERE tenant_id IS NOT NULL
    AND COALESCE(is_deleted, false) = false
)
UPDATE tenant_licenses l
SET
  status = 'revoked'::tenant_license_status_enum,
  is_deleted = true,
  deleted_at = NOW(),
  updated_at = NOW()
FROM ranked r
WHERE l.id = r.id
  AND r.rn > 1;

COMMIT;

-- Verification query (run separately if needed):
-- SELECT tenant_id, COUNT(*) FROM tenant_licenses
-- WHERE COALESCE(is_deleted, false) = false
-- GROUP BY tenant_id
-- ORDER BY tenant_id;
