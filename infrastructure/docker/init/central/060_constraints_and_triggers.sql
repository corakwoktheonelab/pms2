-- =============================================================
-- 060_constraints_and_triggers_v2.sql
-- Purpose: Production-safe FK / index / trigger migration
-- Version: 2026-03-19
-- Compatible: PostgreSQL 18 / central schema
-- Notes:
--   1. Uses pg_constraint / pg_trigger / pg_class for safe existence checks
--   2. Separates index creation from FK creation
--   3. Does NOT force UNIQUE(tenant_id) on tenant_db_provision
-- =============================================================

DO $$
BEGIN
  RAISE NOTICE 'Applying 060_constraints_and_triggers_v2.sql ...';
END $$;

-- =============================================================
-- Helper notes
-- =============================================================
-- This script assumes these tables already exist:
--   login
--   central_user
--   tenant_registry
--   tenant_user_approval_request
--   tenant_license
--   tenant_schema_migration
--   tenant_db_provision
--   tenant_db_endpoint
--   tenant_db_change_log
--   central_audit_logs
--   central_login_history
--
-- And these functions already exist:
--   trg_set_audit_user()
--   trg_set_deleted_flags()
--   fn_write_central_audit_log()
--   central_trg_insert_audit_log()
-- =============================================================

-- =============================================================
-- 1. central_user
-- =============================================================
DO $$
BEGIN
  BEGIN
    ALTER TABLE central_user
      ALTER COLUMN login_id TYPE VARCHAR(100);
    RAISE NOTICE '✓ central_user.login_id type verified';
  EXCEPTION
    WHEN undefined_column THEN
      RAISE NOTICE '↺ central_user.login_id not found, skipping type change';
  END;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint c
    JOIN pg_class t ON t.oid = c.conrelid
    WHERE c.conname = 'fk_central_user_login'
      AND t.relname = 'central_user'
  ) THEN
    ALTER TABLE central_user
      ADD CONSTRAINT fk_central_user_login
        FOREIGN KEY (login_id)
        REFERENCES login(id)
        ON DELETE SET NULL;
    RAISE NOTICE '✓ Added fk_central_user_login';
  ELSE
    RAISE NOTICE '↺ fk_central_user_login already exists';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint c
    JOIN pg_class t ON t.oid = c.conrelid
    WHERE c.conname = 'fk_central_user_created_by'
      AND t.relname = 'central_user'
  ) THEN
    ALTER TABLE central_user
      ADD CONSTRAINT fk_central_user_created_by
        FOREIGN KEY (created_by)
        REFERENCES central_user(id)
        ON DELETE SET NULL;
    RAISE NOTICE '✓ Added fk_central_user_created_by';
  ELSE
    RAISE NOTICE '↺ fk_central_user_created_by already exists';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint c
    JOIN pg_class t ON t.oid = c.conrelid
    WHERE c.conname = 'fk_central_user_updated_by'
      AND t.relname = 'central_user'
  ) THEN
    ALTER TABLE central_user
      ADD CONSTRAINT fk_central_user_updated_by
        FOREIGN KEY (updated_by)
        REFERENCES central_user(id)
        ON DELETE SET NULL;
    RAISE NOTICE '✓ Added fk_central_user_updated_by';
  ELSE
    RAISE NOTICE '↺ fk_central_user_updated_by already exists';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint c
    JOIN pg_class t ON t.oid = c.conrelid
    WHERE c.conname = 'fk_central_user_deleted_by'
      AND t.relname = 'central_user'
  ) THEN
    ALTER TABLE central_user
      ADD CONSTRAINT fk_central_user_deleted_by
        FOREIGN KEY (deleted_by)
        REFERENCES central_user(id)
        ON DELETE SET NULL;
    RAISE NOTICE '✓ Added fk_central_user_deleted_by';
  ELSE
    RAISE NOTICE '↺ fk_central_user_deleted_by already exists';
  END IF;
END $$;

-- =============================================================
-- 2. tenant_registry
-- =============================================================
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_indexes
    WHERE schemaname = 'public'
      AND indexname = 'idx_tenant_registry_company_code_active'
  ) THEN
    CREATE UNIQUE INDEX idx_tenant_registry_company_code_active
      ON tenant_registry (company_code)
      WHERE deleted_at IS NULL;
    RAISE NOTICE '✓ Created idx_tenant_registry_company_code_active';
  ELSE
    RAISE NOTICE '↺ idx_tenant_registry_company_code_active already exists';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint c
    JOIN pg_class t ON t.oid = c.conrelid
    WHERE c.conname = 'fk_tenant_registry_created_by'
      AND t.relname = 'tenant_registry'
  ) THEN
    ALTER TABLE tenant_registry
      ADD CONSTRAINT fk_tenant_registry_created_by
        FOREIGN KEY (created_by) REFERENCES central_user(id) ON DELETE SET NULL;
    RAISE NOTICE '✓ Added fk_tenant_registry_created_by';
  ELSE
    RAISE NOTICE '↺ fk_tenant_registry_created_by already exists';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint c
    JOIN pg_class t ON t.oid = c.conrelid
    WHERE c.conname = 'fk_tenant_registry_updated_by'
      AND t.relname = 'tenant_registry'
  ) THEN
    ALTER TABLE tenant_registry
      ADD CONSTRAINT fk_tenant_registry_updated_by
        FOREIGN KEY (updated_by) REFERENCES central_user(id) ON DELETE SET NULL;
    RAISE NOTICE '✓ Added fk_tenant_registry_updated_by';
  ELSE
    RAISE NOTICE '↺ fk_tenant_registry_updated_by already exists';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint c
    JOIN pg_class t ON t.oid = c.conrelid
    WHERE c.conname = 'fk_tenant_registry_deleted_by'
      AND t.relname = 'tenant_registry'
  ) THEN
    ALTER TABLE tenant_registry
      ADD CONSTRAINT fk_tenant_registry_deleted_by
        FOREIGN KEY (deleted_by) REFERENCES central_user(id) ON DELETE SET NULL;
    RAISE NOTICE '✓ Added fk_tenant_registry_deleted_by';
  ELSE
    RAISE NOTICE '↺ fk_tenant_registry_deleted_by already exists';
  END IF;
END $$;

-- =============================================================
-- 3. tenant_user_approval_request
-- =============================================================
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint c
    JOIN pg_class t ON t.oid = c.conrelid
    WHERE c.conname = 'fk_approval_tenant'
      AND t.relname = 'tenant_user_approval_request'
  ) THEN
    ALTER TABLE tenant_user_approval_request
      ADD CONSTRAINT fk_approval_tenant
        FOREIGN KEY (tenant_id)
        REFERENCES tenant_registry(id)
        ON DELETE RESTRICT;
    RAISE NOTICE '✓ Added fk_approval_tenant';
  ELSE
    RAISE NOTICE '↺ fk_approval_tenant already exists';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint c
    JOIN pg_class t ON t.oid = c.conrelid
    WHERE c.conname = 'fk_approval_requested_by'
      AND t.relname = 'tenant_user_approval_request'
  ) THEN
    ALTER TABLE tenant_user_approval_request
      ADD CONSTRAINT fk_approval_requested_by
        FOREIGN KEY (requested_by)
        REFERENCES central_user(id)
        ON DELETE RESTRICT;
    RAISE NOTICE '✓ Added fk_approval_requested_by';
  ELSE
    RAISE NOTICE '↺ fk_approval_requested_by already exists';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint c
    JOIN pg_class t ON t.oid = c.conrelid
    WHERE c.conname = 'fk_approval_reviewed_by'
      AND t.relname = 'tenant_user_approval_request'
  ) THEN
    ALTER TABLE tenant_user_approval_request
      ADD CONSTRAINT fk_approval_reviewed_by
        FOREIGN KEY (reviewed_by)
        REFERENCES central_user(id)
        ON DELETE SET NULL;
    RAISE NOTICE '✓ Added fk_approval_reviewed_by';
  ELSE
    RAISE NOTICE '↺ fk_approval_reviewed_by already exists';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint c
    JOIN pg_class t ON t.oid = c.conrelid
    WHERE c.conname = 'fk_approval_created_by'
      AND t.relname = 'tenant_user_approval_request'
  ) THEN
    ALTER TABLE tenant_user_approval_request
      ADD CONSTRAINT fk_approval_created_by
        FOREIGN KEY (created_by)
        REFERENCES central_user(id)
        ON DELETE SET NULL;
    RAISE NOTICE '✓ Added fk_approval_created_by';
  ELSE
    RAISE NOTICE '↺ fk_approval_created_by already exists';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint c
    JOIN pg_class t ON t.oid = c.conrelid
    WHERE c.conname = 'fk_approval_updated_by'
      AND t.relname = 'tenant_user_approval_request'
  ) THEN
    ALTER TABLE tenant_user_approval_request
      ADD CONSTRAINT fk_approval_updated_by
        FOREIGN KEY (updated_by)
        REFERENCES central_user(id)
        ON DELETE SET NULL;
    RAISE NOTICE '✓ Added fk_approval_updated_by';
  ELSE
    RAISE NOTICE '↺ fk_approval_updated_by already exists';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint c
    JOIN pg_class t ON t.oid = c.conrelid
    WHERE c.conname = 'fk_approval_deleted_by'
      AND t.relname = 'tenant_user_approval_request'
  ) THEN
    ALTER TABLE tenant_user_approval_request
      ADD CONSTRAINT fk_approval_deleted_by
        FOREIGN KEY (deleted_by)
        REFERENCES central_user(id)
        ON DELETE SET NULL;
    RAISE NOTICE '✓ Added fk_approval_deleted_by';
  ELSE
    RAISE NOTICE '↺ fk_approval_deleted_by already exists';
  END IF;
END $$;

-- =============================================================
-- 4. tenant_license
-- =============================================================
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint c
    JOIN pg_class t ON t.oid = c.conrelid
    WHERE c.conname = 'fk_tenant_license_tenant_id'
      AND t.relname = 'tenant_license'
  ) THEN
    ALTER TABLE tenant_license
      ADD CONSTRAINT fk_tenant_license_tenant_id
        FOREIGN KEY (tenant_id)
        REFERENCES tenant_registry(id)
        ON DELETE CASCADE;
    RAISE NOTICE '✓ Added fk_tenant_license_tenant_id';
  ELSE
    RAISE NOTICE '↺ fk_tenant_license_tenant_id already exists';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint c
    JOIN pg_class t ON t.oid = c.conrelid
    WHERE c.conname = 'fk_tenant_license_created_by'
      AND t.relname = 'tenant_license'
  ) THEN
    ALTER TABLE tenant_license
      ADD CONSTRAINT fk_tenant_license_created_by
        FOREIGN KEY (created_by) REFERENCES central_user(id) ON DELETE SET NULL;
    RAISE NOTICE '✓ Added fk_tenant_license_created_by';
  ELSE
    RAISE NOTICE '↺ fk_tenant_license_created_by already exists';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint c
    JOIN pg_class t ON t.oid = c.conrelid
    WHERE c.conname = 'fk_tenant_license_updated_by'
      AND t.relname = 'tenant_license'
  ) THEN
    ALTER TABLE tenant_license
      ADD CONSTRAINT fk_tenant_license_updated_by
        FOREIGN KEY (updated_by) REFERENCES central_user(id) ON DELETE SET NULL;
    RAISE NOTICE '✓ Added fk_tenant_license_updated_by';
  ELSE
    RAISE NOTICE '↺ fk_tenant_license_updated_by already exists';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint c
    JOIN pg_class t ON t.oid = c.conrelid
    WHERE c.conname = 'fk_tenant_license_deleted_by'
      AND t.relname = 'tenant_license'
  ) THEN
    ALTER TABLE tenant_license
      ADD CONSTRAINT fk_tenant_license_deleted_by
        FOREIGN KEY (deleted_by) REFERENCES central_user(id) ON DELETE SET NULL;
    RAISE NOTICE '✓ Added fk_tenant_license_deleted_by';
  ELSE
    RAISE NOTICE '↺ fk_tenant_license_deleted_by already exists';
  END IF;
END $$;

-- =============================================================
-- 5. central_audit_logs
-- =============================================================
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint c
    JOIN pg_class t ON t.oid = c.conrelid
    WHERE c.conname = 'fk_central_audit_logs_tenant_id'
      AND t.relname = 'central_audit_logs'
  ) THEN
    ALTER TABLE central_audit_logs
      ADD CONSTRAINT fk_central_audit_logs_tenant_id
        FOREIGN KEY (tenant_id)
        REFERENCES tenant_registry(id)
        ON DELETE SET NULL;
    RAISE NOTICE '✓ Added fk_central_audit_logs_tenant_id';
  ELSE
    RAISE NOTICE '↺ fk_central_audit_logs_tenant_id already exists';
  END IF;
END $$;

-- =============================================================
-- 6. tenant_schema_migration
-- =============================================================
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint c
    JOIN pg_class t ON t.oid = c.conrelid
    WHERE c.conname = 'fk_tenant_schema_migration_tenant_id'
      AND t.relname = 'tenant_schema_migration'
  ) THEN
    ALTER TABLE tenant_schema_migration
      ADD CONSTRAINT fk_tenant_schema_migration_tenant_id
        FOREIGN KEY (tenant_id)
        REFERENCES tenant_registry(id)
        ON DELETE CASCADE;
    RAISE NOTICE '✓ Added fk_tenant_schema_migration_tenant_id';
  ELSE
    RAISE NOTICE '↺ fk_tenant_schema_migration_tenant_id already exists';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint c
    JOIN pg_class t ON t.oid = c.conrelid
    WHERE c.conname = 'fk_tenant_schema_migration_created_by'
      AND t.relname = 'tenant_schema_migration'
  ) THEN
    ALTER TABLE tenant_schema_migration
      ADD CONSTRAINT fk_tenant_schema_migration_created_by
        FOREIGN KEY (created_by) REFERENCES central_user(id) ON DELETE SET NULL;
    RAISE NOTICE '✓ Added fk_tenant_schema_migration_created_by';
  ELSE
    RAISE NOTICE '↺ fk_tenant_schema_migration_created_by already exists';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint c
    JOIN pg_class t ON t.oid = c.conrelid
    WHERE c.conname = 'fk_tenant_schema_migration_updated_by'
      AND t.relname = 'tenant_schema_migration'
  ) THEN
    ALTER TABLE tenant_schema_migration
      ADD CONSTRAINT fk_tenant_schema_migration_updated_by
        FOREIGN KEY (updated_by) REFERENCES central_user(id) ON DELETE SET NULL;
    RAISE NOTICE '✓ Added fk_tenant_schema_migration_updated_by';
  ELSE
    RAISE NOTICE '↺ fk_tenant_schema_migration_updated_by already exists';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint c
    JOIN pg_class t ON t.oid = c.conrelid
    WHERE c.conname = 'fk_tenant_schema_migration_deleted_by'
      AND t.relname = 'tenant_schema_migration'
  ) THEN
    ALTER TABLE tenant_schema_migration
      ADD CONSTRAINT fk_tenant_schema_migration_deleted_by
        FOREIGN KEY (deleted_by) REFERENCES central_user(id) ON DELETE SET NULL;
    RAISE NOTICE '✓ Added fk_tenant_schema_migration_deleted_by';
  ELSE
    RAISE NOTICE '↺ fk_tenant_schema_migration_deleted_by already exists';
  END IF;
END $$;

-- =============================================================
-- 7. tenant_db_provision
-- =============================================================
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint c
    JOIN pg_class t ON t.oid = c.conrelid
    WHERE c.conname = 'fk_tenant_db_provision_tenant'
      AND t.relname = 'tenant_db_provision'
  ) THEN
    ALTER TABLE tenant_db_provision
      ADD CONSTRAINT fk_tenant_db_provision_tenant
        FOREIGN KEY (tenant_id)
        REFERENCES tenant_registry(id)
        ON DELETE RESTRICT;
    RAISE NOTICE '✓ Added fk_tenant_db_provision_tenant';
  ELSE
    RAISE NOTICE '↺ fk_tenant_db_provision_tenant already exists';
  END IF;
END $$;

-- =============================================================
-- 8. tenant_db_endpoint / tenant_db_change_log
-- =============================================================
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
    INSERT INTO tenant_db_change_log (
      tenant_id,
      version,
      action,
      changed_by,
      before_data,
      after_data
    ) VALUES (
      NEW.tenant_id,
      NEW.version,
      'insert',
      COALESCE(NEW.updated_by, NEW.created_by, 'system'),
      NULL,
      to_jsonb(NEW)
    );
    RETURN NEW;
  ELSIF TG_OP = 'UPDATE' THEN
    INSERT INTO tenant_db_change_log (
      tenant_id,
      version,
      action,
      changed_by,
      before_data,
      after_data
    ) VALUES (
      NEW.tenant_id,
      NEW.version,
      'update',
      COALESCE(NEW.updated_by, OLD.updated_by, 'system'),
      to_jsonb(OLD),
      to_jsonb(NEW)
    );
    RETURN NEW;
  ELSE
    INSERT INTO tenant_db_change_log (
      tenant_id,
      version,
      action,
      changed_by,
      before_data,
      after_data
    ) VALUES (
      OLD.tenant_id,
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
    FROM pg_constraint c
    JOIN pg_class t ON t.oid = c.conrelid
    WHERE c.conname = 'fk_tenant_db_change_log_tenant_id'
      AND t.relname = 'tenant_db_change_log'
  ) THEN
    ALTER TABLE tenant_db_change_log
      ADD CONSTRAINT fk_tenant_db_change_log_tenant_id
        FOREIGN KEY (tenant_id)
        REFERENCES tenant_db_endpoint(tenant_id)
        ON DELETE CASCADE;
    RAISE NOTICE '✓ Added fk_tenant_db_change_log_tenant_id';
  ELSE
    RAISE NOTICE '↺ fk_tenant_db_change_log_tenant_id already exists';
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_trigger tg
    JOIN pg_class t ON t.oid = tg.tgrelid
    WHERE tg.tgname = 'trg_tenant_db_endpoint_touch'
      AND t.relname = 'tenant_db_endpoint'
  ) THEN
    CREATE TRIGGER trg_tenant_db_endpoint_touch
      BEFORE INSERT OR UPDATE ON tenant_db_endpoint
      FOR EACH ROW
      EXECUTE FUNCTION fn_tenant_db_endpoint_touch();
    RAISE NOTICE '✓ Created trg_tenant_db_endpoint_touch';
  ELSE
    RAISE NOTICE '↺ trg_tenant_db_endpoint_touch already exists';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_trigger tg
    JOIN pg_class t ON t.oid = tg.tgrelid
    WHERE tg.tgname = 'trg_tenant_db_endpoint_audit'
      AND t.relname = 'tenant_db_endpoint'
  ) THEN
    CREATE TRIGGER trg_tenant_db_endpoint_audit
      AFTER INSERT OR UPDATE OR DELETE ON tenant_db_endpoint
      FOR EACH ROW
      EXECUTE FUNCTION fn_tenant_db_endpoint_write_change_log();
    RAISE NOTICE '✓ Created trg_tenant_db_endpoint_audit';
  ELSE
    RAISE NOTICE '↺ trg_tenant_db_endpoint_audit already exists';
  END IF;
END $$;

-- =============================================================
-- 9. Generic audit / deleted triggers
-- =============================================================
DO $$
DECLARE
  tbl TEXT;
  trigger_name TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'central_user',
    'tenant_registry',
    'tenant_license',
    'tenant_schema_migration',
    'tenant_db_provision',
    'tenant_user_approval_request'
  ]
  LOOP
    trigger_name := format('trg_%s_audit', tbl);

    IF NOT EXISTS (
      SELECT 1
      FROM pg_trigger tg
      JOIN pg_class t ON t.oid = tg.tgrelid
      WHERE tg.tgname = trigger_name
        AND t.relname = tbl
    ) THEN
      EXECUTE format(
        'CREATE TRIGGER %I
         BEFORE INSERT OR UPDATE ON %I
         FOR EACH ROW
         EXECUTE FUNCTION trg_set_audit_user();',
        trigger_name, tbl
      );
      RAISE NOTICE '✓ Created trigger % on %', trigger_name, tbl;
    ELSE
      RAISE NOTICE '↺ Trigger % already exists on %', trigger_name, tbl;
    END IF;

    trigger_name := format('trg_%s_deleted', tbl);

    IF NOT EXISTS (
      SELECT 1
      FROM pg_trigger tg
      JOIN pg_class t ON t.oid = tg.tgrelid
      WHERE tg.tgname = trigger_name
        AND t.relname = tbl
    ) THEN
      EXECUTE format(
        'CREATE TRIGGER %I
         BEFORE UPDATE ON %I
         FOR EACH ROW
         WHEN (OLD.deleted_at IS NULL AND NEW.deleted_at IS NOT NULL)
         EXECUTE FUNCTION trg_set_deleted_flags();',
        trigger_name, tbl
      );
      RAISE NOTICE '✓ Created trigger % on %', trigger_name, tbl;
    ELSE
      RAISE NOTICE '↺ Trigger % already exists on %', trigger_name, tbl;
    END IF;
  END LOOP;
END $$;

-- =============================================================
-- 10. Central audit log triggers
-- =============================================================
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_trigger tg
    JOIN pg_class t ON t.oid = tg.tgrelid
    WHERE tg.tgname = 'trg_tenant_registry_audit_log'
      AND t.relname = 'tenant_registry'
  ) THEN
    DROP TRIGGER trg_tenant_registry_audit_log ON tenant_registry;
    RAISE NOTICE '↺ Dropped existing trg_tenant_registry_audit_log';
  END IF;

  CREATE TRIGGER trg_tenant_registry_audit_log
    AFTER UPDATE ON tenant_registry
    FOR EACH ROW
    EXECUTE FUNCTION fn_write_central_audit_log();

  RAISE NOTICE '✓ Created trg_tenant_registry_audit_log';
END $$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_trigger tg
    JOIN pg_class t ON t.oid = tg.tgrelid
    WHERE tg.tgname = 'trg_central_user_audit_log'
      AND t.relname = 'central_user'
  ) THEN
    DROP TRIGGER trg_central_user_audit_log ON central_user;
  END IF;

  CREATE TRIGGER trg_central_user_audit_log
    AFTER INSERT OR UPDATE OR DELETE
    ON central_user
    FOR EACH ROW
    EXECUTE FUNCTION central_trg_insert_audit_log();

  RAISE NOTICE '✓ Created trg_central_user_audit_log';
END $$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_trigger tg
    JOIN pg_class t ON t.oid = tg.tgrelid
    WHERE tg.tgname = 'trg_tenant_db_provision_audit_log'
      AND t.relname = 'tenant_db_provision'
  ) THEN
    DROP TRIGGER trg_tenant_db_provision_audit_log ON tenant_db_provision;
  END IF;

  CREATE TRIGGER trg_tenant_db_provision_audit_log
    AFTER INSERT OR UPDATE OR DELETE
    ON tenant_db_provision
    FOR EACH ROW
    EXECUTE FUNCTION central_trg_insert_audit_log();

  RAISE NOTICE '✓ Created trg_tenant_db_provision_audit_log';
END $$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_trigger tg
    JOIN pg_class t ON t.oid = tg.tgrelid
    WHERE tg.tgname = 'trg_tenant_license_audit_log'
      AND t.relname = 'tenant_license'
  ) THEN
    DROP TRIGGER trg_tenant_license_audit_log ON tenant_license;
  END IF;

  CREATE TRIGGER trg_tenant_license_audit_log
    AFTER INSERT OR UPDATE OR DELETE
    ON tenant_license
    FOR EACH ROW
    EXECUTE FUNCTION central_trg_insert_audit_log();

  RAISE NOTICE '✓ Created trg_tenant_license_audit_log';
END $$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_trigger tg
    JOIN pg_class t ON t.oid = tg.tgrelid
    WHERE tg.tgname = 'trg_tenant_user_approval_request_audit_log'
      AND t.relname = 'tenant_user_approval_request'
  ) THEN
    DROP TRIGGER trg_tenant_user_approval_request_audit_log ON tenant_user_approval_request;
  END IF;

  CREATE TRIGGER trg_tenant_user_approval_request_audit_log
    AFTER INSERT OR UPDATE OR DELETE
    ON tenant_user_approval_request
    FOR EACH ROW
    EXECUTE FUNCTION central_trg_insert_audit_log();

  RAISE NOTICE '✓ Created trg_tenant_user_approval_request_audit_log';
END $$;

-- =============================================================
-- 11. Soft delete columns
-- =============================================================
ALTER TABLE central_audit_logs
  ADD COLUMN IF NOT EXISTS is_deleted BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE tenant_schema_migration
  ADD COLUMN IF NOT EXISTS is_deleted BOOLEAN NOT NULL DEFAULT FALSE;

-- =============================================================
-- 12. central_login_history
-- =============================================================
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint c
    JOIN pg_class t ON t.oid = c.conrelid
    WHERE c.conname = 'fk_central_login_history_login'
      AND t.relname = 'central_login_history'
  ) THEN
    ALTER TABLE central_login_history
      ADD CONSTRAINT fk_central_login_history_login
        FOREIGN KEY (login_id)
        REFERENCES login(id)
        ON DELETE SET NULL;
    RAISE NOTICE '✓ Added fk_central_login_history_login';
  ELSE
    RAISE NOTICE '↺ fk_central_login_history_login already exists';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint c
    JOIN pg_class t ON t.oid = c.conrelid
    WHERE c.conname = 'fk_central_login_history_created_by'
      AND t.relname = 'central_login_history'
  ) THEN
    ALTER TABLE central_login_history
      ADD CONSTRAINT fk_central_login_history_created_by
        FOREIGN KEY (created_by)
        REFERENCES central_user(id)
        ON DELETE SET NULL;
    RAISE NOTICE '✓ Added fk_central_login_history_created_by';
  ELSE
    RAISE NOTICE '↺ fk_central_login_history_created_by already exists';
  END IF;
END $$;

-- =============================================================
-- Completion
-- =============================================================
DO $$
BEGIN
  RAISE NOTICE '✅ 060_constraints_and_triggers_v2.sql applied successfully.';
END $$;
