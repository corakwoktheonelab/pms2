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
 ALTER TABLE central_users
  ALTER COLUMN login_id TYPE VARCHAR(100);

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'fk_central_user_login'
  ) THEN
    ALTER TABLE central_users
      ADD CONSTRAINT fk_central_user_login
        FOREIGN KEY (login_id)
        REFERENCES logins(id)
        ON DELETE SET NULL,
        ADD CONSTRAINT fk_central_user_created_by
        FOREIGN KEY (created_by)
        REFERENCES central_users(id)
        ON DELETE SET NULL,
        ADD CONSTRAINT fk_central_user_updated_by
        FOREIGN KEY (updated_by)
        REFERENCES central_users(id)
        ON DELETE SET NULL,
        ADD CONSTRAINT fk_central_user_deleted_by
        FOREIGN KEY (deleted_by)
        REFERENCES central_users(id)
        ON DELETE SET NULL;
    RAISE NOTICE '✓ Added FK central_user → login';
  ELSE
    RAISE NOTICE '↺ central_user.login_id FK already exists, skipping';
  END IF;
END $$;








-- -------------------------------------------------------------
-- 3. tenant_registry → central_user (audit columns)
-- -------------------------------------------------------------
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes
    WHERE indexname = 'idx_tenant_registry_company_code_active'
  ) THEN
      CREATE UNIQUE INDEX idx_tenant_registry_company_code_active
        ON tenant_registries (company_code)
        WHERE deleted_at IS NULL;

      ALTER TABLE tenant_registries
        ADD CONSTRAINT fk_tenant_registry_created_by
          FOREIGN KEY (created_by) REFERENCES central_users(id) ON DELETE SET NULL,

        ADD CONSTRAINT fk_tenant_registry_updated_by
          FOREIGN KEY (updated_by) REFERENCES central_users(id) ON DELETE SET NULL,

        ADD CONSTRAINT fk_tenant_registry_deleted_by
          FOREIGN KEY (deleted_by) REFERENCES central_users(id) ON DELETE SET NULL;

      RAISE NOTICE '✓ Added UNIQUE index on tenant_registry.company_code';
    ELSE
      RAISE NOTICE '↺ tenant_registry.company_code index already exists, skipping';
    END IF;

    IF NOT EXISTS (
      SELECT 1 FROM information_schema.table_constraints
      WHERE constraint_name = 'fk_tenant_user_approval_request_created_by'
    ) THEN
      ALTER TABLE tenant_user_approval_requests
      ADD  CONSTRAINT fk_approval_tenant
      FOREIGN KEY (tenant_id)
      REFERENCES tenant_registries(id)
      ON DELETE RESTRICT,

      ADD CONSTRAINT fk_approval_requested_by
      FOREIGN KEY (requested_by)
      REFERENCES central_users(id)
      ON DELETE RESTRICT,

      ADD CONSTRAINT fk_approval_reviewed_by
      FOREIGN KEY (reviewed_by)
      REFERENCES central_users(id)
      ON DELETE SET NULL,

      ADD CONSTRAINT fk_approval_created_by
      FOREIGN KEY (created_by)
      REFERENCES central_users(id)
      ON DELETE SET NULL,

      ADD CONSTRAINT fk_approval_updated_by
      FOREIGN KEY (updated_by)
      REFERENCES central_users(id)
      ON DELETE SET NULL,

      ADD CONSTRAINT fk_approval_deleted_by
      FOREIGN KEY (deleted_by)
      REFERENCES central_users(id)
      ON DELETE SET NULL;

      RAISE NOTICE '✓ Added FKs for tenant_user_approval_request (→ tenant_registry, central_user)';
    ELSE
      RAISE NOTICE '↺ tenant_user_approval_request FKs already exist, skipping.';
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
    ALTER TABLE tenant_licenses
      ADD CONSTRAINT fk_tenant_license_created_by
        FOREIGN KEY (created_by) REFERENCES central_users(id) ON DELETE SET NULL,
      ADD CONSTRAINT fk_tenant_license_updated_by
        FOREIGN KEY (updated_by) REFERENCES central_users(id) ON DELETE SET NULL,
      ADD CONSTRAINT fk_tenant_license_deleted_by
        FOREIGN KEY (deleted_by) REFERENCES central_users(id) ON DELETE SET NULL;
    RAISE NOTICE '✓ Added FKs for tenant_license audit (→ central_user)';
  ELSE
    RAISE NOTICE '↺ tenant_license audit FKs already exist, skipping.';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'fk_tenant_license_tenant_id'
  ) THEN
    ALTER TABLE tenant_licenses
      ADD CONSTRAINT fk_tenant_license_tenant_id
        FOREIGN KEY (tenant_id) REFERENCES tenant_registries(id) ON DELETE CASCADE;
    RAISE NOTICE '✓ Added FK tenant_license → tenant_registry';
  ELSE
    RAISE NOTICE '↺ tenant_license.tenant_id FK already exists, skipping.';
  END IF;
END $$;


-- -------------------------------------------------------------
-- 5. central_audit_logs → tenant_registry, central_user
-- -------------------------------------------------------------
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'fk_central_audit_logs_tenant_id'
  ) THEN
    ALTER TABLE central_audit_logs
      ADD CONSTRAINT fk_central_audit_logs_tenant_id
        FOREIGN KEY (tenant_id)
        REFERENCES tenant_registries(id)
        ON DELETE SET NULL;

    RAISE NOTICE '✓ Added FK for central_audit_logs.tenant_id';
  ELSE
    RAISE NOTICE '↺ central_audit_logs tenant FK already exists, skipping.';
  END IF;
END $$;

-- -------------------------------------------------------------
-- 6. schema_migration → central_user (audit)
-- -------------------------------------------------------------
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'fk_tenant_schema_migration_created_by'
  ) THEN
    ALTER TABLE tenant_schema_migrations
      ADD CONSTRAINT fk_tenant_schema_migration_tenant_id
        FOREIGN KEY (tenant_id) REFERENCES tenant_registries(id) ON DELETE CASCADE,
      ADD CONSTRAINT fk_tenant_schema_migration_created_by
        FOREIGN KEY (created_by) REFERENCES central_users(id) ON DELETE SET NULL,
      ADD CONSTRAINT fk_tenant_schema_migration_updated_by
        FOREIGN KEY (updated_by) REFERENCES central_users(id) ON DELETE SET NULL,
      ADD CONSTRAINT fk_tenant_schema_migration_deleted_by
        FOREIGN KEY (deleted_by) REFERENCES central_users(id) ON DELETE SET NULL;
    RAISE NOTICE '✓ Added audit FKs for tenant_schema_migration (→ central_user)';
  ELSE
    RAISE NOTICE '↺ tenant_schema_migration FKs already exist, skipping.';
  END IF;

 IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'fk_tenant_db_provision_tenant'
  ) THEN
    ALTER TABLE tenant_db_provisions
      ADD CONSTRAINT fk_tenant_db_provision_tenant
        FOREIGN KEY (tenant_id)
        REFERENCES tenant_registries(id)
        ON DELETE RESTRICT,

      ADD CONSTRAINT uq_tenant_db_provision_tenant
        UNIQUE (tenant_id);
  RAISE NOTICE '✓ Added FK and UNIQUE constraint for tenant_db_provision.tenant_id';
  ELSE
      RAISE NOTICE '↺ tenant_db_provision.tenant_id FK already exists, skipping.';
    END IF;

END $$;

-- -------------------------------------------------------------
-- 5. TRIGGERS
-- -------------------------------------------------------------
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'central_users',
    'tenant_registries',
    'tenant_db_connections',
    'tenant_licenses',
    'tenant_schema_migrations',
    'tenant_db_provisions',
    'tenant_user_approval_requests'
  ]
  LOOP
    IF NOT EXISTS (
      SELECT 1
      FROM pg_trigger
      WHERE tgname = format('trg_%s_audit', tbl)
    ) THEN
      EXECUTE format(
        'CREATE TRIGGER trg_%I_audit
         BEFORE INSERT OR UPDATE ON %I
         FOR EACH ROW
         EXECUTE FUNCTION trg_set_audit_user();',
        tbl, tbl
      );
    END IF;

    IF NOT EXISTS (
      SELECT 1
      FROM pg_trigger
      WHERE tgname = format('trg_%s_deleted', tbl)
    ) THEN
      EXECUTE format(
        'CREATE TRIGGER trg_%I_deleted
         BEFORE UPDATE ON %I
         FOR EACH ROW
         WHEN (old.deleted_at IS NULL AND new.deleted_at IS NOT NULL)
         EXECUTE FUNCTION trg_set_deleted_flags();',
        tbl, tbl
      );
    END IF;
  END LOOP;
END $$;

CREATE OR REPLACE FUNCTION fn_tenant_db_endpoint_touch()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at := now();

  IF TG_OP = 'INSERT' THEN
    IF NEW.version IS NULL OR NEW.version < 1 THEN
      NEW.version := 1;
    END IF;
  ELSIF TG_OP = 'UPDATE' THEN
    IF NEW.version IS NULL OR NEW.version <= OLD.version THEN
      NEW.version := OLD.version + 1;
    END IF;
  END IF;

  IF NEW.updated_by IS NULL OR btrim(NEW.updated_by) = '' THEN
    NEW.updated_by := COALESCE(current_setting('app.user_id', true), NEW.created_by, 'system');
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION fn_tenant_db_endpoint_write_change_log()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO tenant_db_change_logs (
      tenant_code,
      version,
      action,
      changed_by,
      before_data,
      after_data
    ) VALUES (
      NEW.tenant_code,
      NEW.version,
      'insert',
      COALESCE(NEW.updated_by, NEW.created_by, 'system'),
      NULL,
      to_jsonb(NEW)
    );

    RETURN NEW;
  ELSIF TG_OP = 'UPDATE' THEN
    INSERT INTO tenant_db_change_logs (
      tenant_code,
      version,
      action,
      changed_by,
      before_data,
      after_data
    ) VALUES (
      NEW.tenant_code,
      NEW.version,
      'update',
      COALESCE(NEW.updated_by, OLD.updated_by, 'system'),
      to_jsonb(OLD),
      to_jsonb(NEW)
    );

    RETURN NEW;
  ELSE
    INSERT INTO tenant_db_change_logs (
      tenant_code,
      version,
      action,
      changed_by,
      before_data,
      after_data
    ) VALUES (
      OLD.tenant_code,
      OLD.version,
      'delete',
      COALESCE(OLD.updated_by, OLD.created_by, 'system'),
      to_jsonb(OLD),
      NULL
    );

    RETURN OLD;
  END IF;
END;
$$ LANGUAGE plpgsql;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_trigger
    WHERE tgname = 'trg_tenant_db_endpoint_touch'
  ) THEN
    CREATE TRIGGER trg_tenant_db_endpoint_touch
      BEFORE INSERT OR UPDATE ON tenant_db_endpoints
      FOR EACH ROW
      EXECUTE FUNCTION fn_tenant_db_endpoint_touch();
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_trigger
    WHERE tgname = 'trg_tenant_db_endpoint_audit'
  ) THEN
    CREATE TRIGGER trg_tenant_db_endpoint_audit
      AFTER INSERT OR UPDATE OR DELETE ON tenant_db_endpoints
      FOR EACH ROW
      EXECUTE FUNCTION fn_tenant_db_endpoint_write_change_log();
  END IF;
END
$$;

-- =============================================================
-- Trigger: tenant_registry audit log
-- =============================================================

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_trigger
    WHERE tgname = 'trg_tenant_registry_audit_log'
  ) THEN
    DROP TRIGGER trg_tenant_registry_audit_log ON tenant_registries;
    RAISE NOTICE '↺ Dropped existing trigger trg_tenant_registry_audit_log';
  END IF;
END $$;

CREATE TRIGGER trg_tenant_registry_audit_log
AFTER UPDATE
ON tenant_registries
FOR EACH ROW
EXECUTE FUNCTION fn_write_central_audit_log();

DO $$
BEGIN
  RAISE NOTICE '✓ Trigger trg_tenant_registry_audit_log created';
END $$;

DROP TRIGGER IF EXISTS trg_central_user_audit_log ON central_users;
CREATE TRIGGER trg_central_user_audit_log
AFTER INSERT OR UPDATE OR DELETE
ON central_users
FOR EACH ROW
EXECUTE FUNCTION central_trg_insert_audit_log();

DROP TRIGGER IF EXISTS trg_tenant_db_provision_audit_log ON tenant_db_provisions;
CREATE TRIGGER trg_tenant_db_provision_audit_log
AFTER INSERT OR UPDATE OR DELETE
ON tenant_db_provisions
FOR EACH ROW
EXECUTE FUNCTION central_trg_insert_audit_log();

DROP TRIGGER IF EXISTS trg_tenant_license_audit_log ON tenant_licenses;
CREATE TRIGGER trg_tenant_license_audit_log
AFTER INSERT OR UPDATE OR DELETE
ON tenant_licenses
FOR EACH ROW
EXECUTE FUNCTION central_trg_insert_audit_log();

DROP TRIGGER IF EXISTS trg_tenant_user_approval_request_audit_log ON tenant_user_approval_requests;
CREATE TRIGGER trg_tenant_user_approval_request_audit_log
AFTER INSERT OR UPDATE OR DELETE
ON tenant_user_approval_requests
FOR EACH ROW
EXECUTE FUNCTION central_trg_insert_audit_log();




-- -------------------------------------------------------------
-- ALTER TABLE ADD COLUMN is_deleted , true -> soft deleted
-- -------------------------------------------------------------
-- CENTRAL



ALTER TABLE central_audit_logs ADD COLUMN IF NOT EXISTS is_deleted Boolean NOT NULL DEFAULT FALSE;
ALTER TABLE tenant_schema_migrations ADD COLUMN IF NOT EXISTS is_deleted Boolean NOT NULL DEFAULT FALSE;


-- ---------------------------------------------------
-- LOGIN HISTORY
-- ---------------------------------------------------
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'fk_central_login_history_login'
  ) THEN
    ALTER TABLE central_login_histories
      ADD CONSTRAINT fk_central_login_history_login
        FOREIGN KEY (login_id)
        REFERENCES logins(id)
        ON DELETE SET NULL,
        ADD CONSTRAINT fk_central_login_history_created_by
        FOREIGN KEY (created_by)
        REFERENCES central_users(id)
        ON DELETE SET NULL;
    RAISE NOTICE '✓ Added FK central_login_history → login';
  ELSE
    RAISE NOTICE '↺ central_login_history FK already exists, skipping';
  END IF;
END $$;


-- -------------------------------------------------------------
-- Completion Message
-- -------------------------------------------------------------
DO $$
BEGIN
  RAISE NOTICE '✅ All foreign key constraints verified or created successfully.';
END $$;
