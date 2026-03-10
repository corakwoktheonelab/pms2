-- =====================================================================
-- 041_trigger_attach.sql
-- Attach triggers to tenant schema tables (public)
-- =====================================================================

DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN
    SELECT table_name
    FROM information_schema.tables
    WHERE table_schema = 'public'
      AND table_type = 'BASE TABLE'
  LOOP
    IF column_exists(r.table_name, 'created_at')
       OR column_exists(r.table_name, 'updated_at')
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

    IF column_exists(r.table_name, 'deleted_at')
       AND r.table_name NOT IN (
         'tenant_audit_logs',
         'id_sequence_trackers',
         'workflow_action_log',
         'tenant_schema_migrations'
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
