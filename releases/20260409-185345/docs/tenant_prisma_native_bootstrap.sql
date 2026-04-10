-- Minimal bootstrap for a Prisma-native tenant database.
-- This file only creates the objects that the composed Prisma tenant schema
-- expects but cannot express directly.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS id_sequence_tracker (
  id SERIAL PRIMARY KEY,
  table_name TEXT NOT NULL,
  current_seq BIGINT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (table_name)
);

CREATE INDEX IF NOT EXISTS idx_idseqtracker_table
  ON id_sequence_tracker(table_name);

CREATE OR REPLACE FUNCTION public.gen_nano_id(tbl text)
RETURNS text
LANGUAGE plpgsql
AS $function$
DECLARE
  seq_val BIGINT;
  last_reset DATE;
  ymd TEXT := to_char(now(), 'YYYYMMDD');
  padded TEXT;
BEGIN
  SELECT current_seq, date_trunc('day', updated_at)::date
  INTO seq_val, last_reset
  FROM id_sequence_tracker
  WHERE table_name = tbl;

  IF NOT FOUND THEN
    seq_val := 1;
    INSERT INTO id_sequence_tracker (table_name, current_seq)
    VALUES (tbl, seq_val);
  ELSE
    IF last_reset < CURRENT_DATE THEN
      seq_val := 1;
    ELSE
      seq_val := seq_val + 1;
    END IF;

    UPDATE id_sequence_tracker
    SET current_seq = seq_val, updated_at = now()
    WHERE table_name = tbl;
  END IF;

  padded := LPAD(seq_val::TEXT, 5, '0');
  RETURN tbl || '_' || ymd || '_' || padded;
END;
$function$;
