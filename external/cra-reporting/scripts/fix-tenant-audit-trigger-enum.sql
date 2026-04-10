\set ON_ERROR_STOP on

CREATE OR REPLACE FUNCTION public.trg_insert_audit_log()
RETURNS trigger
LANGUAGE plpgsql
AS $function$
DECLARE
  act public."AuditLogAction";
  rec_id TEXT;
BEGIN
  IF TG_OP = 'INSERT' THEN
    act := 'create';
  ELSIF TG_OP = 'UPDATE' THEN
    act := 'update';
  ELSIF TG_OP = 'DELETE' THEN
    act := 'delete';
  ELSE
    act := 'system';
  END IF;

  BEGIN
    rec_id := COALESCE(NEW.id, OLD.id);
  EXCEPTION WHEN undefined_column THEN
    RETURN NULL;
  END;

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
    current_setting('app.tenant_user_id', true),
    now()
  );

  RETURN NULL;
EXCEPTION WHEN others THEN
  -- Never block the main write path because of audit-log issues.
  RETURN NULL;
END;
$function$;
