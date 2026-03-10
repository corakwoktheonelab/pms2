BEGIN;

CREATE OR REPLACE FUNCTION central_trg_insert_audit_log()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  v_payload jsonb;
  v_record_id text;
  v_tenant_id text;
  v_actor text;
BEGIN
  v_payload := CASE
    WHEN TG_OP = 'DELETE' THEN to_jsonb(OLD)
    ELSE to_jsonb(NEW)
  END;
  v_record_id := COALESCE(v_payload ->> 'id', '');
  v_tenant_id := NULLIF(v_payload ->> 'tenant_id', '');
  v_actor := COALESCE(
    NULLIF(current_setting('app.login_id', true), ''),
    NULLIF(current_setting('app.user_id', true), ''),
    NULLIF(v_payload ->> 'updated_by', ''),
    NULLIF(v_payload ->> 'created_by', ''),
    'system'
  );

  INSERT INTO central_audit_logs (
    tenant_id,
    event_type,
    summary,
    event_time,
    metadata,
    created_at,
    created_by,
    is_deleted
  )
  VALUES (
    v_tenant_id,
    TG_OP,
    format('%s on %s%s', TG_OP, TG_TABLE_NAME, CASE WHEN v_record_id <> '' THEN format(' (id=%s)', v_record_id) ELSE '' END),
    now(),
    jsonb_build_object(
      'table', TG_TABLE_NAME,
      'operation', TG_OP,
      'recordId', NULLIF(v_record_id, ''),
      'old', CASE WHEN TG_OP IN ('UPDATE', 'DELETE') THEN to_jsonb(OLD) ELSE NULL END,
      'new', CASE WHEN TG_OP IN ('INSERT', 'UPDATE') THEN to_jsonb(NEW) ELSE NULL END
    ),
    now(),
    v_actor,
    false
  );

  RETURN NULL;
END;
$$;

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

COMMIT;
