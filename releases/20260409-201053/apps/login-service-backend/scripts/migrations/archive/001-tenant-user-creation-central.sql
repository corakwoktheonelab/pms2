-- ARCHIVED: legacy migration for an older tenant-user-creation schema.
-- Do not run on the current central schema unless you are recovering a
-- pre-standardization environment that still expects these columns.
-- =============================================================
-- =============================================================
-- TENANT USER CREATION SYSTEM - CENTRAL DATABASE MIGRATION
-- Purpose: Add/update tables for multi-tier user creation system
-- Version: 1.0.0
-- Compatible: PostgreSQL 18 / central_v5.1 schema
-- =============================================================

DO $$
BEGIN
  RAISE NOTICE '▶ Applying tenant-user-creation central database migration...';
END $$;

-- ---------------------------------------------------------------
-- 1. UPDATE TENANT_REGISTRY TABLE
-- ---------------------------------------------------------------

-- Add new columns for enhanced tenant registration
DO $$
BEGIN
  -- Company information enhancements
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'tenant_registry' AND column_name = 'company_legal_name_en') THEN
    ALTER TABLE tenant_registry ADD COLUMN company_legal_name_en VARCHAR(100);
    UPDATE tenant_registry SET company_legal_name_en = company_legal_name WHERE company_legal_name_en IS NULL;
    ALTER TABLE tenant_registry ALTER COLUMN company_legal_name_en SET NOT NULL;
    RAISE NOTICE '✓ Added company_legal_name_en column to tenant_registry';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'tenant_registry' AND column_name = 'business_account_number') THEN
    ALTER TABLE tenant_registry ADD COLUMN business_account_number VARCHAR(50) UNIQUE;
    RAISE NOTICE '✓ Added business_account_number column to tenant_registry';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'tenant_registry' AND column_name = 'primary_domain_name') THEN
    ALTER TABLE tenant_registry ADD COLUMN primary_domain_name VARCHAR(255);
    UPDATE tenant_registry SET primary_domain_name = primary_domain WHERE primary_domain_name IS NULL;
    RAISE NOTICE '✓ Added primary_domain_name column to tenant_registry';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'tenant_registry' AND column_name = 'telephone_number') THEN
    ALTER TABLE tenant_registry ADD COLUMN telephone_number VARCHAR(20);
    UPDATE tenant_registry SET telephone_number = contact_phone_number WHERE telephone_number IS NULL;
    RAISE NOTICE '✓ Added telephone_number column to tenant_registry';
  END IF;

  -- Service configuration enhancements
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'tenant_registry' AND column_name = 'registration_plan') THEN
    ALTER TABLE tenant_registry ADD COLUMN registration_plan VARCHAR(20) DEFAULT 'Basic';
    UPDATE tenant_registry SET registration_plan = plan::text WHERE registration_plan = 'Basic';
    RAISE NOTICE '✓ Added registration_plan column to tenant_registry';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'tenant_registry' AND column_name = 'subscription_period') THEN
    ALTER TABLE tenant_registry ADD COLUMN subscription_period VARCHAR(50) DEFAULT '1 year';
    RAISE NOTICE '✓ Added subscription_period column to tenant_registry';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'tenant_registry' AND column_name = 'number_of_authorized_accounts') THEN
    ALTER TABLE tenant_registry ADD COLUMN number_of_authorized_accounts INTEGER DEFAULT 10;
    UPDATE tenant_registry SET number_of_authorized_accounts = max_accounts WHERE number_of_authorized_accounts = 10;
    RAISE NOTICE '✓ Added number_of_authorized_accounts column to tenant_registry';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'tenant_registry' AND column_name = 'core_services') THEN
    ALTER TABLE tenant_registry ADD COLUMN core_services JSONB DEFAULT '{"projectManagementSystem": true, "basicWorkflowManagementSystem": true}'::jsonb;
    RAISE NOTICE '✓ Added core_services column to tenant_registry';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'tenant_registry' AND column_name = 'additional_services') THEN
    ALTER TABLE tenant_registry ADD COLUMN additional_services JSONB DEFAULT '{"documentManagementSystem": false, "equipmentManagementSystem": false, "sampleManagementSystem": false, "testSuiteManagementSystem": false, "customizeWorkflowManagementSystem": false}'::jsonb;
    RAISE NOTICE '✓ Added additional_services column to tenant_registry';
  END IF;

  -- Technical configuration enhancements
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'tenant_registry' AND column_name = 'database_hosting_type') THEN
    ALTER TABLE tenant_registry ADD COLUMN database_hosting_type VARCHAR(20) DEFAULT 'service-provider';
    RAISE NOTICE '✓ Added database_hosting_type column to tenant_registry';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'tenant_registry' AND column_name = 'database_connection_details') THEN
    ALTER TABLE tenant_registry ADD COLUMN database_connection_details JSONB;
    RAISE NOTICE '✓ Added database_connection_details column to tenant_registry';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'tenant_registry' AND column_name = 'preferred_language') THEN
    ALTER TABLE tenant_registry ADD COLUMN preferred_language VARCHAR(10) DEFAULT 'en';
    RAISE NOTICE '✓ Added preferred_language column to tenant_registry';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'tenant_registry' AND column_name = 'notes') THEN
    ALTER TABLE tenant_registry ADD COLUMN notes TEXT;
    RAISE NOTICE '✓ Added notes column to tenant_registry';
  END IF;
END $$;

-- ---------------------------------------------------------------
-- 2. UPDATE CENTRAL_USER TABLE
-- ---------------------------------------------------------------

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'central_user' AND column_name = 'full_name') THEN
    ALTER TABLE central_user ADD COLUMN full_name VARCHAR(50);
    UPDATE central_user SET full_name = display_name WHERE full_name IS NULL;
    RAISE NOTICE '✓ Added full_name column to central_user';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'central_user' AND column_name = 'phone_number') THEN
    ALTER TABLE central_user ADD COLUMN phone_number VARCHAR(20);
    RAISE NOTICE '✓ Added phone_number column to central_user';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'central_user' AND column_name = 'tenant_id') THEN
    ALTER TABLE central_user ADD COLUMN tenant_id VARCHAR(100);
    RAISE NOTICE '✓ Added tenant_id column to central_user';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'central_user' AND column_name = 'administrative_privileges') THEN
    ALTER TABLE central_user ADD COLUMN administrative_privileges JSONB;
    RAISE NOTICE '✓ Added administrative_privileges column to central_user';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'central_user' AND column_name = 'notes') THEN
    ALTER TABLE central_user ADD COLUMN notes TEXT;
    RAISE NOTICE '✓ Added notes column to central_user';
  END IF;
END $$;

-- ---------------------------------------------------------------
-- 3. UPDATE TENANT_LICENSE TABLE
-- ---------------------------------------------------------------

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'tenant_license' AND column_name = 'license_type') THEN
    ALTER TABLE tenant_license ADD COLUMN license_type VARCHAR(50) DEFAULT 'Basic';
    RAISE NOTICE '✓ Added license_type column to tenant_license';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'tenant_license' AND column_name = 'quota_limit') THEN
    ALTER TABLE tenant_license ADD COLUMN quota_limit INTEGER DEFAULT 100;
    UPDATE tenant_license SET quota_limit = max_users WHERE quota_limit = 100;
    RAISE NOTICE '✓ Added quota_limit column to tenant_license';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'tenant_license' AND column_name = 'quota_used') THEN
    ALTER TABLE tenant_license ADD COLUMN quota_used INTEGER DEFAULT 0;
    RAISE NOTICE '✓ Added quota_used column to tenant_license';
  END IF;
END $$;

-- ---------------------------------------------------------------
-- 4. UPDATE TENANT_USER_APPROVAL_REQUEST TABLE
-- ---------------------------------------------------------------

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'tenant_user_approval_request' AND column_name = 'batch_id') THEN
    ALTER TABLE tenant_user_approval_request ADD COLUMN batch_id VARCHAR(50);
    CREATE INDEX IF NOT EXISTS idx_tenant_user_approval_batch_id ON tenant_user_approval_request(batch_id);
    RAISE NOTICE '✓ Added batch_id column to tenant_user_approval_request';
  END IF;
END $$;

-- ---------------------------------------------------------------
-- 5. UPDATE CENTRAL_AUDIT_LOGS TABLE
-- ---------------------------------------------------------------

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'central_audit_logs' AND column_name = 'user_id') THEN
    ALTER TABLE central_audit_logs ADD COLUMN user_id VARCHAR(100);
    RAISE NOTICE '✓ Added user_id column to central_audit_logs';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'central_audit_logs' AND column_name = 'entity_type') THEN
    ALTER TABLE central_audit_logs ADD COLUMN entity_type VARCHAR(50);
    UPDATE central_audit_logs SET entity_type = table_name WHERE entity_type IS NULL;
    RAISE NOTICE '✓ Added entity_type column to central_audit_logs';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'central_audit_logs' AND column_name = 'entity_id') THEN
    ALTER TABLE central_audit_logs ADD COLUMN entity_id VARCHAR(50);
    UPDATE central_audit_logs SET entity_id = record_id WHERE entity_id IS NULL;
    RAISE NOTICE '✓ Added entity_id column to central_audit_logs';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'central_audit_logs' AND column_name = 'workflow_type') THEN
    ALTER TABLE central_audit_logs ADD COLUMN workflow_type VARCHAR(30) DEFAULT 'system';
    RAISE NOTICE '✓ Added workflow_type column to central_audit_logs';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'central_audit_logs' AND column_name = 'details') THEN
    ALTER TABLE central_audit_logs ADD COLUMN details JSONB;
    RAISE NOTICE '✓ Added details column to central_audit_logs';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'central_audit_logs' AND column_name = 'compliance_flags') THEN
    ALTER TABLE central_audit_logs ADD COLUMN compliance_flags TEXT[];
    RAISE NOTICE '✓ Added compliance_flags column to central_audit_logs';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'central_audit_logs' AND column_name = 'session_id') THEN
    ALTER TABLE central_audit_logs ADD COLUMN session_id VARCHAR(255);
    RAISE NOTICE '✓ Added session_id column to central_audit_logs';
  END IF;
END $$;

-- ---------------------------------------------------------------
-- 6. CREATE INDEXES FOR PERFORMANCE
-- ---------------------------------------------------------------

CREATE INDEX IF NOT EXISTS idx_central_audit_user_id ON central_audit_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_central_audit_workflow_type ON central_audit_logs(workflow_type);
CREATE INDEX IF NOT EXISTS idx_central_audit_action ON central_audit_logs(action);
CREATE INDEX IF NOT EXISTS idx_central_user_tenant_id ON central_user(tenant_id);
CREATE INDEX IF NOT EXISTS idx_tenant_registry_hosting_type ON tenant_registry(database_hosting_type);

-- ---------------------------------------------------------------
-- 7. UPDATE CONSTRAINTS
-- ---------------------------------------------------------------

-- Add foreign key constraint for central_user.tenant_id
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'fk_central_user_tenant_id'
  ) THEN
    ALTER TABLE central_user
    ADD CONSTRAINT fk_central_user_tenant_id
    FOREIGN KEY (tenant_id)
    REFERENCES tenant_registry(id)
    ON DELETE SET NULL;
    RAISE NOTICE '✓ Added FK constraint for central_user.tenant_id';
  END IF;
END $$;

-- ---------------------------------------------------------------
-- Completion Message
-- ---------------------------------------------------------------

DO $$
BEGIN
  RAISE NOTICE '✅ Tenant user creation central database migration completed successfully.';
END $$;
