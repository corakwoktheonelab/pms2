-- ============================================================
-- 00_extensions.sql
-- Enable required PostgreSQL extensions for this tenant DB
-- ============================================================

CREATE EXTENSION IF NOT EXISTS citext;
-- No UUID extension needed since IDs use gen_nano_id()

-- =============================================================
-- 01a_core_table_sequence_tracker.sql
-- Create the sequence tracking table (required before gen_nano_id)
-- =============================================================

CREATE TABLE IF NOT EXISTS id_sequence_tracker (
  id SERIAL PRIMARY KEY,
  table_name TEXT NOT NULL,
  company_code TEXT,
  current_seq BIGINT NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (table_name, company_code)
);

CREATE INDEX IF NOT EXISTS idx_id_sequence_tracker_table
  ON id_sequence_tracker(table_name);