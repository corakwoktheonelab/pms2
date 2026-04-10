-- =====================================================================
-- 040_triggers.sql  (SAFE, CATEGORY-AWARE)
-- PMS2.0 / LIMS2.0
-- =====================================================================
-- This file defines THREE triggers:
--   1. trg_set_audit_user      → for INSERT/UPDATE (all audit tables)
--   2. trg_set_deleted_flags   → for soft-delete tables ONLY
--   3. trg_insert_audit_log    → for full audit tables ONLY
--
-- Trigger attachment is done separately in 041_trigger_attach.sql
-- =====================================================================


-- =====================================================================
-- HELPER: check if table has a column
-- =====================================================================
CREATE OR REPLACE FUNCTION column_exists(tbl TEXT, col TEXT)
RETURNS BOOLEAN LANGUAGE plpgsql AS $$
DECLARE
  cnt INT;
BEGIN
  SELECT COUNT(*) INTO cnt
  FROM information_schema.columns
  WHERE table_name = tbl
    AND column_name = col;

  RETURN cnt > 0;
END $$;


-- =====================================================================
-- 1. SAFE AUDIT USER TRIGGER (Insert/Update)
-- Applies to: Category 1 + Category 2 audit tables
-- Not applied to: system tables
-- =====================================================================

CREATE OR REPLACE FUNCTION trg_set_audit_user()
RETURNS TRIGGER
LANGUAGE plpgsql AS $$
BEGIN
  ----------------------------------------------------------------------
  -- INSERT: created_by / created_at
  ----------------------------------------------------------------------
  IF TG_OP = 'INSERT' THEN

    IF column_exists(TG_TABLE_NAME, 'created_by') THEN
      IF NEW.created_by IS NULL THEN
        NEW.created_by := current_setting('app.auth_account_id', true);
      END IF;
    END IF;

    IF column_exists(TG_TABLE_NAME, 'created_at') THEN
      NEW.created_at := COALESCE(NEW.created_at, now());
    END IF;
  END IF;


  ----------------------------------------------------------------------
  -- UPDATE: updated_by / updated_at
  ----------------------------------------------------------------------
  IF TG_OP = 'UPDATE' THEN

    IF column_exists(TG_TABLE_NAME, 'updated_by') THEN
      NEW.updated_by := current_setting('app.auth_account_id', true);
    END IF;

    IF column_exists(TG_TABLE_NAME, 'updated_at') THEN
      NEW.updated_at := now();
    END IF;
  END IF;

  RETURN NEW;
END $$;



-- =====================================================================
-- 2. SAFE SOFT-DELETE TRIGGER (Category 1 only)
-- Applies ONLY if deleted_at exists
-- =====================================================================

CREATE OR REPLACE FUNCTION trg_set_deleted_flags()
RETURNS TRIGGER
LANGUAGE plpgsql AS $$
BEGIN
  -- If table does not support soft delete → do nothing
  IF NOT column_exists(TG_TABLE_NAME, 'deleted_at') THEN
    RETURN NEW;
  END IF;

  -- Soft delete
  IF OLD.deleted_at IS NULL AND NEW.deleted_at IS NOT NULL THEN

    IF column_exists(TG_TABLE_NAME, 'deleted_by') THEN
      NEW.deleted_by := current_setting('app.auth_account_id', true);
    END IF;

    IF column_exists(TG_TABLE_NAME, 'is_deleted') THEN
      NEW.is_deleted := TRUE;
    END IF;

  END IF;

  RETURN NEW;
END $$;



-- =====================================================================
-- 3. SAFE AUDIT LOG TRIGGER (Category 1 only)
-- This trigger writes into audit_logs AFTER INSERT/UPDATE/DELETE
-- =====================================================================

CREATE OR REPLACE FUNCTION trg_insert_audit_log()
RETURNS TRIGGER
LANGUAGE plpgsql AS $$
DECLARE
  act audit_log_action_enum;
  rec_id TEXT;
  actor TEXT;
BEGIN
  ----------------------------------------------------------------------
  -- Skip system tables
  ----------------------------------------------------------------------
  IF TG_TABLE_NAME IN (
      'id_sequence_tracker',
      'audit_logs',
      'workflow_action_log',
      'tenant_schema_migration'
  ) THEN
    RETURN NULL;
  END IF;

  ----------------------------------------------------------------------
  -- Only audit tables that support soft delete
  ----------------------------------------------------------------------
  IF NOT column_exists(TG_TABLE_NAME, 'deleted_at') THEN
    RETURN NULL;
  END IF;

  ----------------------------------------------------------------------
  -- Identify action
  ----------------------------------------------------------------------
  IF TG_OP = 'INSERT' THEN
    act := 'create';
  ELSIF TG_OP = 'UPDATE' THEN
    act := 'update';
  ELSIF TG_OP = 'DELETE' THEN
    act := 'delete';
  ELSE
    act := 'system';
  END IF;

  ----------------------------------------------------------------------
  -- Resolve actor (fallback to system)
  ----------------------------------------------------------------------
  actor := COALESCE(
    current_setting('app.auth_account_id', true),
    'system'
  );

  ----------------------------------------------------------------------
  -- Resolve record id
  ----------------------------------------------------------------------
  BEGIN
    rec_id := COALESCE(NEW.id, OLD.id);
  EXCEPTION WHEN undefined_column THEN
    RETURN NULL;
  END;

  ----------------------------------------------------------------------
  -- Insert audit log
  ----------------------------------------------------------------------
  INSERT INTO audit_logs (
    id,
    action,
    table_name,
    record_id,
    old_data,
    new_data,
    ip_address,
    user_agent,
    description,
    performed_by,
    performed_at,
    created_at,
    created_by
  )
  VALUES (
    gen_nano_id('audit_logs'),
    act,
    TG_TABLE_NAME,
    rec_id,
    to_jsonb(OLD),
    to_jsonb(NEW),
    current_setting('app.ip_address', true),
    current_setting('app.user_agent', true),
    'Audit event on table ' || TG_TABLE_NAME,
    actor,
    now(),
    now(),
    actor
  );

  RETURN NULL;
END $$;

