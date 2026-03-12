-- =====================================================================
-- 012-rollback-central-table-names-to-singular.sql
-- Roll back any pluralized central physical table names to singular.
-- Safe to run on databases that are already singular.
-- =====================================================================

BEGIN;

DO $$
BEGIN
  IF to_regclass('public.id_sequence_trackers') IS NOT NULL
     AND to_regclass('public.id_sequence_tracker') IS NULL THEN
    EXECUTE 'ALTER TABLE public.id_sequence_trackers RENAME TO id_sequence_tracker';
  END IF;

  IF to_regclass('public.id_sequence_tracker') IS NOT NULL THEN
    EXECUTE 'ALTER TABLE id_sequence_tracker DROP CONSTRAINT IF EXISTS id_sequence_trackers_table_name_company_code_key';
    EXECUTE 'ALTER TABLE id_sequence_tracker DROP CONSTRAINT IF EXISTS id_sequence_tracker_table_name_company_code_key';
    EXECUTE 'CREATE UNIQUE INDEX IF NOT EXISTS uq_id_sequence_tracker_table_name ON id_sequence_tracker(table_name)';
    EXECUTE 'CREATE INDEX IF NOT EXISTS idx_idseqtracker_table ON id_sequence_tracker(table_name)';
  END IF;
END $$;

DO $$
DECLARE
  rename_pairs text[][] := ARRAY[
    ARRAY['logins', 'login'],
    ARRAY['central_login_histories', 'central_login_history'],
    ARRAY['mfa_tokens', 'mfa_token'],
    ARRAY['central_users', 'central_user'],
    ARRAY['tenant_registries', 'tenant_registry'],
    ARRAY['tenant_user_approval_requests', 'tenant_user_approval_request'],
    ARRAY['tenant_licenses', 'tenant_license'],
    ARRAY['tenant_schema_migrations', 'tenant_schema_migration'],
    ARRAY['tenant_db_provisions', 'tenant_db_provision'],
    ARRAY['tenant_db_connections', 'tenant_db_connection'],
    ARRAY['tenant_db_endpoints', 'tenant_db_endpoint'],
    ARRAY['tenant_db_change_logs', 'tenant_db_change_log']
  ];
  pair text[];
BEGIN
  FOREACH pair SLICE 1 IN ARRAY rename_pairs LOOP
    IF to_regclass(format('public.%I', pair[1])) IS NOT NULL
       AND to_regclass(format('public.%I', pair[2])) IS NULL THEN
      EXECUTE format('ALTER TABLE public.%I RENAME TO %I', pair[1], pair[2]);
    END IF;
  END LOOP;
END $$;

DO $$
DECLARE
  tracker_pairs text[][] := ARRAY[
    ARRAY['logins', 'login'],
    ARRAY['central_login_histories', 'central_login_history'],
    ARRAY['mfa_tokens', 'mfa_token'],
    ARRAY['central_users', 'central_user'],
    ARRAY['tenant_registries', 'tenant_registry'],
    ARRAY['tenant_user_approval_requests', 'tenant_user_approval_request'],
    ARRAY['tenant_licenses', 'tenant_license'],
    ARRAY['tenant_schema_migrations', 'tenant_schema_migration'],
    ARRAY['tenant_db_provisions', 'tenant_db_provision'],
    ARRAY['tenant_db_connections', 'tenant_db_connection'],
    ARRAY['tenant_db_endpoints', 'tenant_db_endpoint'],
    ARRAY['tenant_db_change_logs', 'tenant_db_change_log']
  ];
  pair text[];
BEGIN
  IF to_regclass('public.id_sequence_tracker') IS NULL THEN
    RETURN;
  END IF;

  FOREACH pair SLICE 1 IN ARRAY tracker_pairs LOOP
    UPDATE id_sequence_tracker
    SET table_name = pair[2],
        updated_at = now()
    WHERE table_name = pair[1];
  END LOOP;
END $$;

CREATE OR REPLACE FUNCTION gen_nano_id(tbl TEXT)
RETURNS TEXT
LANGUAGE plpgsql
AS $$
DECLARE
  seq_val BIGINT;
  last_reset_date DATE;
  today TEXT := to_char(now(), 'YYYYMMDD');
  padded_seq TEXT;
BEGIN
  SELECT current_seq, date_trunc('day', updated_at)::date
  INTO seq_val, last_reset_date
  FROM id_sequence_tracker
  WHERE table_name = tbl;

  IF NOT FOUND THEN
    seq_val := 1;

    INSERT INTO id_sequence_tracker (table_name, current_seq, updated_at)
    VALUES (tbl, seq_val, now());
  ELSE
    IF last_reset_date < CURRENT_DATE THEN
      seq_val := 1;
    ELSE
      seq_val := seq_val + 1;
    END IF;

    UPDATE id_sequence_tracker
       SET current_seq = seq_val,
           updated_at = now()
     WHERE table_name = tbl;
  END IF;

  padded_seq := LPAD(seq_val::TEXT, 5, '0');
  RETURN tbl || '_' || today || '_' || padded_seq;
END;
$$;

DO $$
DECLARE
  default_pairs text[][] := ARRAY[
    ARRAY['login', 'login'],
    ARRAY['central_login_history', 'central_login_history'],
    ARRAY['mfa_token', 'mfa_token'],
    ARRAY['central_user', 'central_user'],
    ARRAY['tenant_registry', 'tenant_registry'],
    ARRAY['tenant_user_approval_request', 'tenant_user_approval_request'],
    ARRAY['tenant_license', 'tenant_license'],
    ARRAY['tenant_schema_migration', 'tenant_schema_migration'],
    ARRAY['tenant_db_provision', 'tenant_db_provision'],
    ARRAY['tenant_db_connection', 'tenant_db_connection'],
    ARRAY['tenant_db_change_log', 'tenant_db_change_log']
  ];
  pair text[];
BEGIN
  FOREACH pair SLICE 1 IN ARRAY default_pairs LOOP
    IF to_regclass(format('public.%I', pair[1])) IS NOT NULL
       AND EXISTS (
         SELECT 1
         FROM information_schema.columns
         WHERE table_schema = 'public'
           AND table_name = pair[1]
           AND column_name = 'id'
       ) THEN
      EXECUTE format(
        'ALTER TABLE public.%I ALTER COLUMN id SET DEFAULT gen_nano_id(%L)',
        pair[1],
        pair[2]
      );
    END IF;
  END LOOP;
END $$;

COMMIT;
