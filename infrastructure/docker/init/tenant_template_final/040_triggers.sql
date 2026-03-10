-- =====================================================================
-- 040_triggers.sql (TENANT A ALIGNED)
-- =====================================================================

-- =====================================================================
-- HELPER: check if table has a column
-- =====================================================================
CREATE OR REPLACE FUNCTION column_exists(tbl TEXT, col TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
AS $$
DECLARE
  cnt INT;
BEGIN
  SELECT COUNT(*) INTO cnt
  FROM information_schema.columns
  WHERE table_name = tbl
    AND column_name = col;

  RETURN cnt > 0;
END;
$$;

-- =====================================================================
-- 1. SAFE AUDIT USER TRIGGER (Insert/Update)
-- =====================================================================
CREATE OR REPLACE FUNCTION trg_set_audit_user()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF column_exists(TG_TABLE_NAME, 'created_by') THEN
      IF NEW.created_by IS NULL THEN
        NEW.created_by := current_setting('app.tenant_user_id', true);
      END IF;
    END IF;

    IF column_exists(TG_TABLE_NAME, 'created_at') THEN
      NEW.created_at := COALESCE(NEW.created_at, now());
    END IF;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    IF column_exists(TG_TABLE_NAME, 'updated_by') THEN
      NEW.updated_by := current_setting('app.tenant_user_id', true);
    END IF;

    IF column_exists(TG_TABLE_NAME, 'updated_at') THEN
      NEW.updated_at := now();
    END IF;
  END IF;

  RETURN NEW;
END $$;

-- =====================================================================
-- 2. SAFE SOFT-DELETE TRIGGER
-- =====================================================================
CREATE OR REPLACE FUNCTION trg_set_deleted_flags()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF NOT column_exists(TG_TABLE_NAME, 'deleted_at') THEN
    RETURN NEW;
  END IF;

  IF OLD.deleted_at IS NULL AND NEW.deleted_at IS NOT NULL THEN
    IF column_exists(TG_TABLE_NAME, 'deleted_by') THEN
      NEW.deleted_by := current_setting('app.tenant_user_id', true);
    END IF;

    IF column_exists(TG_TABLE_NAME, 'is_deleted') THEN
      NEW.is_deleted := TRUE;
    END IF;
  END IF;

  RETURN NEW;
END $$;

-- =====================================================================
-- 3. SAFE AUDIT LOG TRIGGER
-- =====================================================================
CREATE OR REPLACE FUNCTION trg_insert_audit_log()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  act audit_log_action_enum;
  rec_id TEXT;
  actor TEXT;
BEGIN
  IF TG_TABLE_NAME IN (
      'id_sequence_trackers',
      'tenant_audit_logs',
      'workflow_action_log',
      'tenant_schema_migrations'
  ) THEN
    RETURN NULL;
  END IF;

  IF NOT column_exists(TG_TABLE_NAME, 'deleted_at') THEN
    RETURN NULL;
  END IF;

  IF TG_OP = 'INSERT' THEN
    act := 'create';
  ELSIF TG_OP = 'UPDATE' THEN
    act := 'update';
  ELSIF TG_OP = 'DELETE' THEN
    act := 'delete';
  ELSE
    act := 'system';
  END IF;

  actor := COALESCE(current_setting('app.tenant_user_id', true), 'system');

  BEGIN
    rec_id := COALESCE(NEW.id, OLD.id);
  EXCEPTION WHEN undefined_column THEN
    RETURN NULL;
  END;

  BEGIN
    INSERT INTO tenant_audit_logs (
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
      performed_at
    )
    VALUES (
      gen_nano_id('tenant_audit_logs'),
      act,
      TG_TABLE_NAME,
      rec_id,
      to_jsonb(OLD),
      to_jsonb(NEW),
      current_setting('app.ip_address', true),
      current_setting('app.user_agent', true),
      'Audit event on table ' || TG_TABLE_NAME,
      actor,
      now()
    );
  EXCEPTION WHEN others THEN
    RETURN NULL;
  END;

  RETURN NULL;
END $$;
