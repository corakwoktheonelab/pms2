-- =====================================================================
-- 041_trigger_attach.sql
-- Attach triggers to tenant schema tables (public)
-- Depends on functions created in 040_triggers.sql:
--   - column_exists(tbl, col)
--   - trg_set_audit_user()
--   - trg_set_deleted_flags()
--   - trg_insert_audit_log()
-- =====================================================================

DO $$
DECLARE
  r RECORD;
BEGIN
  -- Iterate all base tables in public schema
  FOR r IN
    SELECT table_name
    FROM information_schema.tables
    WHERE table_schema = 'public'
      AND table_type = 'BASE TABLE'
  LOOP

    --------------------------------------------------------------------
    -- (A) Attach trg_set_audit_user
    -- Apply to tables that have created_at OR updated_at OR created_by OR updated_by
    --------------------------------------------------------------------
    IF column_exists(r.table_name, 'created_at')
       OR column_exists(r.table_name, 'updated_at')
       OR column_exists(r.table_name, 'created_by')
       OR column_exists(r.table_name, 'updated_by')
    THEN
      EXECUTE format('DROP TRIGGER IF EXISTS %I ON %I', 'trg_set_audit_user', r.table_name);
      EXECUTE format(
        'CREATE TRIGGER %I
         BEFORE INSERT OR UPDATE ON %I
         FOR EACH ROW
         EXECUTE FUNCTION trg_set_audit_user()',
        'trg_set_audit_user',
        r.table_name
      );
    END IF;

    --------------------------------------------------------------------
    -- (B) Attach trg_set_deleted_flags
    -- Apply to tables that have deleted_at (soft-delete capable)
    --------------------------------------------------------------------
    IF column_exists(r.table_name, 'deleted_at') THEN
      EXECUTE format('DROP TRIGGER IF EXISTS %I ON %I', 'trg_set_deleted_flags', r.table_name);
      EXECUTE format(
        'CREATE TRIGGER %I
         BEFORE UPDATE ON %I
         FOR EACH ROW
         EXECUTE FUNCTION trg_set_deleted_flags()',
        'trg_set_deleted_flags',
        r.table_name
      );
    END IF;

    --------------------------------------------------------------------
    -- (C) Attach trg_insert_audit_log
    -- Apply only to "Category 1 full-audit tables":
    --   - Must have deleted_at (soft delete enabled)
    --   - Exclude system/internal tables to avoid recursion & noise
    --------------------------------------------------------------------
    IF column_exists(r.table_name, 'deleted_at')
       AND r.table_name NOT IN (
         'audit_logs',
         'id_sequence_tracker',
         'workflow_action_log',
         'tenant_schema_migration'
       )
    THEN
      EXECUTE format('DROP TRIGGER IF EXISTS %I ON %I', 'trg_insert_audit_log', r.table_name);
      EXECUTE format(
        'CREATE TRIGGER %I
         AFTER INSERT OR UPDATE OR DELETE ON %I
         FOR EACH ROW
         EXECUTE FUNCTION trg_insert_audit_log()',
        'trg_insert_audit_log',
        r.table_name
      );
    END IF;

  END LOOP;
END
$$;

-- =====================================================================
-- END OF 041_trigger_attach.sql
-- =====================================================================
