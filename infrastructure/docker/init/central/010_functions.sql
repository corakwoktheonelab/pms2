-- -------------------------------------------------------------
-- 1. FUNCTIONS
-- -------------------------------------------------------------
-- Standardized for CENTRAL & TENANT (with explicit LPAD)
-- =====================================================================
-- FINAL gen_nano_id() - companycode first for readability
-- =====================================================================

CREATE OR REPLACE FUNCTION gen_nano_id(
    tbl TEXT
) RETURNS TEXT
LANGUAGE plpgsql
AS $$
DECLARE
  seq_val BIGINT;
  last_reset_date DATE;
  today TEXT := to_char(now(), 'YYYYMMDD');
  padded_seq TEXT;
BEGIN
  -- Fetch tracker row
  SELECT current_seq, date_trunc('day', updated_at)::date
  INTO seq_val, last_reset_date
  FROM id_sequence_trackers
  WHERE table_name = tbl;

  IF NOT FOUND THEN
    seq_val := 1;

    INSERT INTO id_sequence_trackers (table_name,  current_seq, updated_at)
    VALUES (tbl,  seq_val, now());

  ELSE
    IF last_reset_date < CURRENT_DATE THEN
      seq_val := 1;
    ELSE
      seq_val := seq_val + 1;
    END IF;

    UPDATE id_sequence_trackers
       SET current_seq = seq_val, updated_at = now()
     WHERE table_name = tbl;
  END IF;

  padded_seq := LPAD(seq_val::TEXT, 5, '0');

 
  RETURN tbl || '_' || today || '_' || padded_seq;

END;
$$;


-- Audit trigger
CREATE FUNCTION fn_write_central_audit_log()
RETURNS trigger AS $$
DECLARE
  v_tenant_id TEXT;
BEGIN
  v_tenant_id := COALESCE(NEW.id, OLD.id);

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
    TG_OP || ' on ' || TG_TABLE_NAME,
    now(),
    jsonb_build_object(
      'table', TG_TABLE_NAME,
      'operation', TG_OP,
      'old', CASE WHEN TG_OP <> 'INSERT' THEN to_jsonb(OLD) ELSE NULL END,
      'new', CASE WHEN TG_OP <> 'DELETE' THEN to_jsonb(NEW) ELSE NULL END
    ),
    now(),
    current_setting('app.user_id', true),
    false
  );

  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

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








-- Soft delete trigger
CREATE OR REPLACE FUNCTION trg_set_deleted_flags()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF OLD.deleted_at IS NULL AND NEW.deleted_at IS NOT NULL THEN
    IF NEW.deleted_by IS NULL THEN
      NEW.deleted_by := current_setting('app.login_id', true);
    END IF;
    -- flip is_deleted if column exists
    BEGIN
      PERFORM 1
      FROM information_schema.columns
      WHERE table_schema = 'public'
        AND table_name = TG_TABLE_NAME
        AND column_name = 'is_deleted';

      IF FOUND THEN
        NEW.is_deleted := TRUE;
      END IF;
    EXCEPTION WHEN others THEN
      -- ignore if is_deleted does not exist or is not writable
    END;
  END IF;
  RETURN NEW;
END;
$$;

-- =============================================================
-- 1. AUDIT USER TRIGGER FUNCTION (MISSING)
-- =============================================================
-- Used by multiple BEFORE INSERT / UPDATE triggers
-- Safe: no FK, nullable, system-friendly
-- -------------------------------------------------------------

CREATE OR REPLACE FUNCTION trg_set_audit_user()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.created_by IS NULL THEN
      NEW.created_by := current_setting('app.login_id', true);
    END IF;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    NEW.updated_by := current_setting('app.login_id', true);
  END IF;

  RETURN NEW;
END;
$$;
