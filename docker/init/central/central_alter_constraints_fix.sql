-- =============================================================
-- central_alter_constraints_fix.sql
-- Purpose: Add missing foreign key constraints and fix duplicates
-- Version: 2025-11-06
-- Compatible: PostgreSQL 18 / central_v5.1 schema
-- =============================================================

DO $$
BEGIN
  RAISE NOTICE 'Applying central_alter_constraints_fix.sql...';
END $$;

-- -------------------------------------------------------------
-- 1. central_user (self-referencing audit FK)
-- -------------------------------------------------------------
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'fk_central_user_created_by'
  ) THEN
    ALTER TABLE central_user
      ADD CONSTRAINT fk_central_user_created_by
        FOREIGN KEY (created_by) REFERENCES central_user(id) ON DELETE SET NULL,
      ADD CONSTRAINT fk_central_user_updated_by
        FOREIGN KEY (updated_by) REFERENCES central_user(id) ON DELETE SET NULL,
      ADD CONSTRAINT fk_central_user_deleted_by
        FOREIGN KEY (deleted_by) REFERENCES central_user(id) ON DELETE SET NULL;
    RAISE NOTICE '✓ Added FKs for central_user (self references)';
  ELSE
    RAISE NOTICE '↺ central_user FKs already exist, skipping.';
  END IF;
END $$;


-- -------------------------------------------------------------
-- 2. company → central_user (audit columns)
-- -------------------------------------------------------------
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'fk_company_created_by'
  ) THEN
    ALTER TABLE company
      ADD CONSTRAINT fk_company_created_by
        FOREIGN KEY (created_by) REFERENCES central_user(id) ON DELETE SET NULL,
      ADD CONSTRAINT fk_company_updated_by
        FOREIGN KEY (updated_by) REFERENCES central_user(id) ON DELETE SET NULL,
      ADD CONSTRAINT fk_company_deleted_by
        FOREIGN KEY (deleted_by) REFERENCES central_user(id) ON DELETE SET NULL;
    RAISE NOTICE '✓ Added FKs for company (→ central_user)';
  ELSE
    RAISE NOTICE '↺ company FKs already exist, skipping.';
  END IF;
END $$;


-- -------------------------------------------------------------
-- 3. tenant_registry → central_user (audit columns)
-- -------------------------------------------------------------
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'fk_tenant_registry_created_by'
  ) THEN
    ALTER TABLE tenant_registry
      ADD CONSTRAINT fk_tenant_registry_created_by
        FOREIGN KEY (created_by) REFERENCES central_user(id) ON DELETE SET NULL,
      ADD CONSTRAINT fk_tenant_registry_updated_by
        FOREIGN KEY (updated_by) REFERENCES central_user(id) ON DELETE SET NULL,
      ADD CONSTRAINT fk_tenant_registry_deleted_by
        FOREIGN KEY (deleted_by) REFERENCES central_user(id) ON DELETE SET NULL;
    RAISE NOTICE '✓ Added FKs for tenant_registry (→ central_user)';
  ELSE
    RAISE NOTICE '↺ tenant_registry FKs already exist, skipping.';
  END IF;
END $$;


-- -------------------------------------------------------------
-- 4. tenant_license → central_user (audit) and tenant_registry (ownership)
-- -------------------------------------------------------------
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'fk_tenant_license_created_by'
  ) THEN
    ALTER TABLE tenant_license
      ADD CONSTRAINT fk_tenant_license_created_by
        FOREIGN KEY (created_by) REFERENCES central_user(id) ON DELETE SET NULL,
      ADD CONSTRAINT fk_tenant_license_updated_by
        FOREIGN KEY (updated_by) REFERENCES central_user(id) ON DELETE SET NULL,
      ADD CONSTRAINT fk_tenant_license_deleted_by
        FOREIGN KEY (deleted_by) REFERENCES central_user(id) ON DELETE SET NULL;
    RAISE NOTICE '✓ Added FKs for tenant_license audit (→ central_user)';
  ELSE
    RAISE NOTICE '↺ tenant_license audit FKs already exist, skipping.';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'fk_tenant_license_tenant_id'
  ) THEN
    ALTER TABLE tenant_license
      ADD CONSTRAINT fk_tenant_license_tenant_id
        FOREIGN KEY (tenant_id) REFERENCES tenant_registry(id) ON DELETE CASCADE;
    RAISE NOTICE '✓ Added FK tenant_license → tenant_registry';
  ELSE
    RAISE NOTICE '↺ tenant_license.tenant_id FK already exists, skipping.';
  END IF;
END $$;


-- -------------------------------------------------------------
-- 5. central_audit_log → tenant_registry, central_user
-- -------------------------------------------------------------
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'fk_central_audit_logs_tenant_id'
  ) THEN
    ALTER TABLE central_audit_log
      ADD CONSTRAINT fk_central_audit_logs_tenant_id
        FOREIGN KEY (tenant_id) REFERENCES tenant_registry(id) ON DELETE SET NULL,
      ADD CONSTRAINT fk_central_audit_logs_created_by
        FOREIGN KEY (created_by) REFERENCES central_user(id) ON DELETE SET NULL,
      ADD CONSTRAINT fk_central_audit_logs_updated_by
        FOREIGN KEY (updated_by) REFERENCES central_user(id) ON DELETE SET NULL,
      ADD CONSTRAINT fk_central_audit_logs_deleted_by
        FOREIGN KEY (deleted_by) REFERENCES central_user(id) ON DELETE SET NULL;
    RAISE NOTICE '✓ Added FKs for central_audit_logs (→ tenant_registry, central_user)';
  ELSE
    RAISE NOTICE '↺ central_audit_logs FKs already exist, skipping.';
  END IF;
END $$;


-- -------------------------------------------------------------
-- 6. tenant_schema_migration → central_user (audit)
-- -------------------------------------------------------------
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'fk_tenant_schema_migration_created_by'
  ) THEN
    ALTER TABLE tenant_schema_migration
      ADD CONSTRAINT fk_tenant_schema_migration_created_by
        FOREIGN KEY (created_by) REFERENCES central_user(id) ON DELETE SET NULL,
      ADD CONSTRAINT fk_tenant_schema_migration_updated_by
        FOREIGN KEY (updated_by) REFERENCES central_user(id) ON DELETE SET NULL,
      ADD CONSTRAINT fk_tenant_schema_migration_deleted_by
        FOREIGN KEY (deleted_by) REFERENCES central_user(id) ON DELETE SET NULL;
    RAISE NOTICE '✓ Added FKs for tenant_schema_migration (→ central_user)';
  ELSE
    RAISE NOTICE '↺ tenant_schema_migration FKs already exist, skipping.';
  END IF;
END $$;


-- -------------------------------------------------------------
-- Completion Message
-- -------------------------------------------------------------
DO $$
BEGIN
  RAISE NOTICE '✅ All foreign key constraints verified or created successfully.';
END $$;
