-- =============================================================
-- CENTRAL DATABASE SCHEMA v5.1 (Standardized)
-- Compatible with PostgreSQL 18 / Docker
-- organization = "HQ"
-- account = admin@central.com
-- password = Admin123!
-- =============================================================
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS citext;

-- =====================================================================
-- FINAL ID SEQUENCE TRACKER (CENTRAL + TENANT SHARED STANDARD)
-- =====================================================================

DROP TABLE IF EXISTS id_sequence_trackers;

CREATE TABLE id_sequence_trackers (
  id SERIAL PRIMARY KEY,
  table_name TEXT NOT NULL,
  current_seq BIGINT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  -- Each table has its own daily sequence per company code
  UNIQUE (table_name)
);

CREATE INDEX idx_idseqtracker_table ON id_sequence_trackers(table_name);

INSERT INTO id_sequence_trackers (table_name, current_seq, updated_at)
VALUES ('tenant', 0, now())
ON CONFLICT (table_name) DO NOTHING;
