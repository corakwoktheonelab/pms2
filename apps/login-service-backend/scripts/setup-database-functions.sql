-- Setup required database functions and extensions
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS citext;

-- Create id_sequence_tracker table
CREATE TABLE IF NOT EXISTS id_sequence_trackers (
  id SERIAL PRIMARY KEY,
  table_name TEXT NOT NULL,
  company_code TEXT,
  current_seq BIGINT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (table_name, company_code)
);

CREATE INDEX IF NOT EXISTS idx_idseqtracker_table ON id_sequence_trackers(table_name);

-- Create gen_nano_id function
CREATE OR REPLACE FUNCTION gen_nano_id(
    tbl TEXT,
    company_code_param TEXT DEFAULT NULL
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
  WHERE table_name = tbl
    AND (company_code IS NOT DISTINCT FROM company_code_param);

  IF NOT FOUND THEN
    seq_val := 1;

    INSERT INTO id_sequence_trackers (table_name, company_code, current_seq, updated_at)
    VALUES (tbl, company_code_param, seq_val, now());

  ELSE
    IF last_reset_date < CURRENT_DATE THEN
      seq_val := 1;
    ELSE
      seq_val := seq_val + 1;
    END IF;

    UPDATE id_sequence_trackers
       SET current_seq = seq_val, updated_at = now()
     WHERE table_name = tbl
       AND (company_code IS NOT DISTINCT FROM company_code_param);
  END IF;

  padded_seq := LPAD(seq_val::TEXT, 5, '0');

  -- NEW FORMAT: company first
  IF company_code_param IS NOT NULL THEN
    RETURN company_code_param || '_' || tbl || '_' || today || '_' || padded_seq;
  ELSE
    RETURN tbl || '_' || today || '_' || padded_seq;
  END IF;
END;
$$;