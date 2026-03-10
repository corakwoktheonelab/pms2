-- =============================================================
-- ALLOW PENDING TENANT REGISTRATION WITHOUT tenant_registry ROW
-- Purpose:
--   1) Allow tenant registration form submissions to be saved as
--      pending requests in tenant_user_approval_request
--   2) Allow optional pre-license records in tenant_license
--      before a tenant_registry row exists
-- =============================================================

DO $$
BEGIN
  RAISE NOTICE '▶ Applying migration 002: allow pending registration without tenant row...';
END $$;

-- Drop strict FK constraints that force immediate tenant_registry creation
ALTER TABLE tenant_user_approval_requests DROP CONSTRAINT IF EXISTS tenant_user_approval_request_tenantId_fkey;
ALTER TABLE tenant_user_approval_requests DROP CONSTRAINT IF EXISTS fk_tenant_user_approval_request_tenant_id;
ALTER TABLE tenant_user_approval_requests DROP CONSTRAINT IF EXISTS tenant_user_approval_request_requestedBy_fkey;
ALTER TABLE tenant_user_approval_requests DROP CONSTRAINT IF EXISTS fk_tenant_user_approval_request_requested_by;

ALTER TABLE tenant_licenses DROP CONSTRAINT IF EXISTS tenant_license_tenant_id_fkey;
ALTER TABLE tenant_licenses DROP CONSTRAINT IF EXISTS fk_tenant_license_tenant_id;

DO $$
BEGIN
  -- tenant_user_approval_request tenant id column
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'tenant_user_approval_requests'
      AND column_name = 'tenant_id'
  ) THEN
    ALTER TABLE tenant_user_approval_requests ALTER COLUMN tenant_id DROP NOT NULL;
    RAISE NOTICE '✓ tenant_user_approval_request.tenant_id is now nullable';
  ELSIF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'tenant_user_approval_requests'
      AND column_name = 'tenantId'
  ) THEN
    EXECUTE 'ALTER TABLE tenant_user_approval_requests ALTER COLUMN "tenantId" DROP NOT NULL';
    RAISE NOTICE '✓ tenant_user_approval_request."tenantId" is now nullable';
  END IF;

  -- tenant_user_approval_request requested_by / requestedBy column
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'tenant_user_approval_requests'
      AND column_name = 'requested_by'
  ) THEN
    ALTER TABLE tenant_user_approval_requests ALTER COLUMN requested_by DROP NOT NULL;
    RAISE NOTICE '✓ tenant_user_approval_request.requested_by is now nullable';
  ELSIF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'tenant_user_approval_requests'
      AND column_name = 'requestedBy'
  ) THEN
    EXECUTE 'ALTER TABLE tenant_user_approval_requests ALTER COLUMN "requestedBy" DROP NOT NULL';
    RAISE NOTICE '✓ tenant_user_approval_request."requestedBy" is now nullable';
  END IF;

  -- tenant_license tenant id column
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'tenant_licenses'
      AND column_name = 'tenant_id'
  ) THEN
    ALTER TABLE tenant_licenses ALTER COLUMN tenant_id DROP NOT NULL;
    RAISE NOTICE '✓ tenant_license.tenant_id is now nullable';
  ELSIF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'tenant_licenses'
      AND column_name = 'tenantId'
  ) THEN
    EXECUTE 'ALTER TABLE tenant_licenses ALTER COLUMN "tenantId" DROP NOT NULL';
    RAISE NOTICE '✓ tenant_license."tenantId" is now nullable';
  END IF;
END $$;

DO $$
BEGIN
  RAISE NOTICE '✅ Migration 002 completed.';
END $$;
