-- =====================================================================
-- 008_rename_central_tables_to_plural.sql
-- Align central physical table names with the naming policy.
-- =====================================================================

BEGIN;

DO $$
BEGIN
  IF to_regclass('public.id_sequence_tracker') IS NOT NULL
     AND to_regclass('public.id_sequence_trackers') IS NULL THEN
    EXECUTE 'ALTER TABLE public.id_sequence_tracker RENAME TO id_sequence_trackers';
  END IF;

  IF to_regclass('public.id_sequence_trackers') IS NULL THEN
    RETURN;
  END IF;

  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'id_sequence_trackers'
      AND column_name = 'company_code'
  ) THEN
    EXECUTE $sql$
      CREATE TEMP TABLE tmp_id_sequence_trackers AS
      SELECT MIN(id) AS id,
             table_name,
             MAX(current_seq) AS current_seq,
             MIN(created_at) AS created_at,
             MAX(updated_at) AS updated_at
      FROM id_sequence_trackers
      GROUP BY table_name
    $sql$;

    EXECUTE 'TRUNCATE TABLE id_sequence_trackers';
    EXECUTE $sql$
      INSERT INTO id_sequence_trackers (id, table_name, current_seq, created_at, updated_at)
      SELECT id, table_name, current_seq, created_at, updated_at
      FROM tmp_id_sequence_trackers
    $sql$;
    EXECUTE 'DROP TABLE tmp_id_sequence_trackers';
    EXECUTE 'ALTER TABLE id_sequence_trackers DROP COLUMN IF EXISTS company_code';
  END IF;

  EXECUTE 'ALTER TABLE id_sequence_trackers DROP CONSTRAINT IF EXISTS id_sequence_trackers_table_name_company_code_key';
  EXECUTE 'ALTER TABLE id_sequence_trackers DROP CONSTRAINT IF EXISTS id_sequence_tracker_table_name_company_code_key';
  EXECUTE 'CREATE UNIQUE INDEX IF NOT EXISTS uq_id_sequence_trackers_table_name ON id_sequence_trackers(table_name)';
  EXECUTE 'CREATE INDEX IF NOT EXISTS idx_idseqtracker_table ON id_sequence_trackers(table_name)';
END $$;

DO $$
DECLARE
  rename_pairs text[][] := ARRAY[
    ARRAY['login', 'logins'],
    ARRAY['central_login_history', 'central_login_histories'],
    ARRAY['mfa_token', 'mfa_tokens'],
    ARRAY['central_user', 'central_users'],
    ARRAY['tenant_registry', 'tenant_registries'],
    ARRAY['tenant_user_approval_request', 'tenant_user_approval_requests'],
    ARRAY['tenant_license', 'tenant_licenses'],
    ARRAY['tenant_schema_migration', 'tenant_schema_migrations'],
    ARRAY['tenant_db_provision', 'tenant_db_provisions'],
    ARRAY['tenant_db_connection', 'tenant_db_connections'],
    ARRAY['tenant_db_endpoint', 'tenant_db_endpoints'],
    ARRAY['tenant_db_change_log', 'tenant_db_change_logs']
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
    ARRAY['login', 'logins'],
    ARRAY['central_login_history', 'central_login_histories'],
    ARRAY['mfa_token', 'mfa_tokens'],
    ARRAY['central_user', 'central_users'],
    ARRAY['tenant_registry', 'tenant_registries'],
    ARRAY['tenant_user_approval_request', 'tenant_user_approval_requests'],
    ARRAY['tenant_license', 'tenant_licenses'],
    ARRAY['tenant_schema_migration', 'tenant_schema_migrations'],
    ARRAY['tenant_db_provision', 'tenant_db_provisions'],
    ARRAY['tenant_db_connection', 'tenant_db_connections'],
    ARRAY['tenant_db_endpoint', 'tenant_db_endpoints'],
    ARRAY['tenant_db_change_log', 'tenant_db_change_logs']
  ];
  pair text[];
BEGIN
  IF to_regclass('public.id_sequence_trackers') IS NULL THEN
    RETURN;
  END IF;

  FOREACH pair SLICE 1 IN ARRAY tracker_pairs LOOP
    UPDATE id_sequence_trackers
    SET table_name = pair[2],
        updated_at = now()
    WHERE table_name = pair[1];
  END LOOP;
END $$;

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
  SELECT current_seq, date_trunc('day', updated_at)::date
  INTO seq_val, last_reset_date
  FROM id_sequence_trackers
  WHERE table_name = tbl;

  IF NOT FOUND THEN
    seq_val := 1;

    INSERT INTO id_sequence_trackers (table_name, current_seq, updated_at)
    VALUES (tbl, seq_val, now());
  ELSE
    IF last_reset_date < CURRENT_DATE THEN
      seq_val := 1;
    ELSE
      seq_val := seq_val + 1;
    END IF;

    UPDATE id_sequence_trackers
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
    ARRAY['logins', 'logins'],
    ARRAY['central_login_histories', 'central_login_histories'],
    ARRAY['mfa_tokens', 'mfa_tokens'],
    ARRAY['central_users', 'central_users'],
    ARRAY['tenant_registries', 'tenant_registries'],
    ARRAY['tenant_user_approval_requests', 'tenant_user_approval_requests'],
    ARRAY['tenant_licenses', 'tenant_licenses'],
    ARRAY['tenant_schema_migrations', 'tenant_schema_migrations'],
    ARRAY['tenant_db_provisions', 'tenant_db_provisions']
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
