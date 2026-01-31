-- =====================================================================
-- 000 FUNCTIONS & ENUMS (FIXED VERSION)
-- Enterprise Multi-Tenant LIMS Template
-- =====================================================================

-- ===========================================================
-- REQUIRED EXTENSIONS
-- ===========================================================
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS citext;

-- ===========================================================
-- MULTI-TENANT SESSION CONTEXT (Bootstrap Defaults)
-- ===========================================================
DO $$
BEGIN
  PERFORM set_config('app.company_code', 'TENANT_TEMPLATE', true);
  PERFORM set_config('app.auth_account_id', 'system-bootstrap', true);
  PERFORM set_config('app.user_agent', 'bootstrap-init', true);
  PERFORM set_config('app.ip_address', '127.0.0.1', true);
END $$;

-- =====================================================================
-- ENUM DEFINITIONS (CLEANED)
-- =====================================================================

-- -------------------------
-- AUTH
-- -------------------------
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname='auth_account_status_enum') THEN
    CREATE TYPE auth_account_status_enum AS ENUM ('active','inactive','locked');
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname='mfa_method_enum') THEN
    CREATE TYPE mfa_method_enum AS ENUM ('email','sms','totp');
  END IF;
END $$;


-- -------------------------
-- PERSONAL / DEPARTMENT / HR
-- -------------------------
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname='personal_status_enum') THEN
    CREATE TYPE personal_status_enum AS ENUM ('active','inactive');
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname='department_status_enum') THEN
    CREATE TYPE department_status_enum AS ENUM ('active','inactive');
  END IF;
END $$;

-- -------------------------
-- ROLE & PERMISSION
-- -------------------------
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname='role_type_enum') THEN
    CREATE TYPE role_type_enum AS ENUM ('system','custom');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname='role_status_enum') THEN
    CREATE TYPE role_status_enum AS ENUM ('active','inactive','archived');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname='permission_category_enum') THEN
    CREATE TYPE permission_category_enum AS ENUM ('core','project','sample','document','equipment','admin');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname='permission_status_enum') THEN
    CREATE TYPE permission_status_enum AS ENUM ('active','inactive','deprecated');
  END IF;
END $$;

-- -------------------------
-- Project ENUMS
-- -------------------------
CREATE TYPE prf_status_enum AS ENUM (
  'draft',
  'submitted',
  'in_review',
  'approved',
  'rejected',
  'revoked',
  'project_generated'
);


-- ------------------------------------------------------------------
-- WORKFLOW ENUMS — FINAL VERSION
-- ------------------------------------------------------------------

-- Instance-level status
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_type WHERE typname = 'workflow_instance_status_enum'
  ) THEN
    CREATE TYPE workflow_instance_status_enum AS ENUM (
      'pending',
      'in_progress',
      'completed',
      'rejected',
      'cancelled'
    );
  
  END IF;
END $$;

-- Workflow Step
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_type WHERE typname = 'workflow_step_status_enum'
  ) THEN
    CREATE TYPE workflow_step_status_enum AS ENUM (
      'pending',
      'in_progress',
      'completed',
      'rejected',
      'skipped'
    );

  END IF;
END $$;

-- Task-level status
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_type WHERE typname = 'workflow_task_status_enum'
  ) THEN
    CREATE TYPE workflow_task_status_enum AS ENUM (
      'pending',
      'in_progress',
      'approved',
      'rejected',
      'skipped',
      'cancelled',
      'completed'
    );

  END IF;
END $$;
-- Approval mode
DO $$
BEGIN

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname='workflow_approval_mode_enum') THEN
    CREATE TYPE workflow_approval_mode_enum AS ENUM (
      'single','all','any','sequential','parallel');
  END IF;
END $$;


-- -------------------------
-- LEAVE MODULE
-- -------------------------
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname='delegation_status_enum') THEN
    CREATE TYPE delegation_status_enum AS ENUM ('active','revoked','expired');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname='leave_type_status_enum') THEN
    CREATE TYPE leave_type_status_enum AS ENUM ('active','inactive','archived');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname='leave_request_status_enum') THEN
    CREATE TYPE leave_request_status_enum AS ENUM ('pending','approved','rejected','cancelled');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname='personal_shift_status_enum') THEN
    CREATE TYPE personal_shift_status_enum AS ENUM ('active','inactive');
  END IF;
END $$;

-- -------------------------
-- SAMPLE / TEST
-- -------------------------


DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname='sample_status_enum') THEN
    CREATE TYPE sample_status_enum AS ENUM (
      'draft','received','processing','completed','cancelled'
    );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname='test_result_status_enum') THEN
    CREATE TYPE test_result_status_enum AS ENUM (
      'pending','processing','completed','invalid'
    );
  END IF;
END $$;

-- -------------------------
-- EQUIPMENT
-- -------------------------
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname='equipment_status_enum') THEN
    CREATE TYPE equipment_status_enum AS ENUM ('active','inactive','maintenance');
  END IF;
END $$;

-- -------------------------
-- DOCUMENTS
-- -------------------------
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname='document_status_enum') THEN
    CREATE TYPE document_status_enum AS ENUM ('draft','published','archived');
  END IF;
END $$;

-- -------------------------
-- AUDIT ACTIONS
-- -------------------------
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname='audit_log_action_enum') THEN
    CREATE TYPE audit_log_action_enum AS ENUM ('create','update','delete','system');
  END IF;
END $$;

-- =====================================================================
-- FINAL ID SEQUENCE TRACKER (CENTRAL + TENANT SHARED STANDARD)
-- =====================================================================

DROP TABLE IF EXISTS id_sequence_tracker;

CREATE TABLE id_sequence_tracker (
  id SERIAL PRIMARY KEY,
  table_name TEXT NOT NULL,
  company_code TEXT,
  current_seq BIGINT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  -- Each table has its own daily sequence per company code
  UNIQUE (table_name, company_code)
);

CREATE INDEX idx_idseqtracker_table ON id_sequence_tracker(table_name);


-- =====================================================================
-- gen_nano_id (FINAL VERSION)
-- =====================================================================
CREATE OR REPLACE FUNCTION gen_nano_id(tbl TEXT, company_code_param TEXT DEFAULT NULL)
RETURNS TEXT
LANGUAGE plpgsql
AS $$
DECLARE
  seq_val BIGINT;
  last_reset DATE;
  ymd TEXT := to_char(now(), 'YYYYMMDD');
  padded TEXT;
BEGIN
  SELECT current_seq, date_trunc('day', updated_at)::date
  INTO seq_val, last_reset
  FROM id_sequence_tracker
  WHERE table_name = tbl
    AND (company_code IS NOT DISTINCT FROM company_code_param);

  IF NOT FOUND THEN
    seq_val := 1;
    INSERT INTO id_sequence_tracker (table_name, company_code, current_seq)
    VALUES (tbl, company_code_param, seq_val);

  ELSE
    IF last_reset < CURRENT_DATE THEN
      seq_val := 1;
    ELSE
      seq_val := seq_val + 1;
    END IF;

    UPDATE id_sequence_tracker
      SET current_seq = seq_val, updated_at = now()
      WHERE table_name = tbl
        AND (company_code IS NOT DISTINCT FROM company_code_param);
  END IF;

  padded := LPAD(seq_val::TEXT, 5, '0');

  IF company_code_param IS NULL THEN
    RETURN tbl || '_' || ymd || '_' || padded;
  ELSE
    RETURN company_code_param || '_' || tbl || '_' || ymd || '_' || padded;
  END IF;
END $$;

-- =====================================================================
-- jsonb_deep_merge
-- =====================================================================
CREATE OR REPLACE FUNCTION jsonb_deep_merge(a jsonb, b jsonb)
RETURNS jsonb LANGUAGE sql AS $$
  SELECT jsonb_object_agg(
      COALESCE(k1, k2),
      CASE
        WHEN v1 IS NULL THEN v2
        WHEN v2 IS NULL THEN v1
        WHEN jsonb_typeof(v1)='object' AND jsonb_typeof(v2)='object'
          THEN jsonb_deep_merge(v1, v2)
        ELSE v2
      END
  )
  FROM jsonb_each(a) AS x(k1,v1)
  FULL JOIN jsonb_each(b) AS y(k2,v2)
    ON k1 = k2;
$$;



