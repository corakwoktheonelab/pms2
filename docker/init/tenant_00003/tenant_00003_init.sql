-- Generated for tenant_00003 from docker/init/tenant_template_final
-- Generated at 2026-03-06T09:40:14.822Z
-- Company Code: NHY
-- Tenant Admin Email: corakwok.ectest@gmail.com
-- Central User ID: central_user_20260306_00001
-- This file is intended for full rebuild/debug runs.
DROP SCHEMA IF EXISTS public CASCADE;
CREATE SCHEMA public;
GRANT ALL ON SCHEMA public TO postgres;
GRANT ALL ON SCHEMA public TO public;

-- ===== BEGIN 000_functions_and_enums.sql =====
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
  PERFORM set_config('app.company_code', 'NHY', true);
  PERFORM set_config('app.tenant_user_id', 'system-bootstrap', true);
  PERFORM set_config('app.user_agent', 'bootstrap-init', true);
  PERFORM set_config('app.ip_address', '127.0.0.1', true);
END $$;

-- =====================================================================
-- ENUM DEFINITIONS (CLEANED)
-- =====================================================================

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
-- WORKFLOW
-- -------------------------
--------------------------------------------------------------------
-- WORKFLOW ENUMS - FINAL VERSION
--------------------------------------------------------------------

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

-- Step-level status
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
      'single','all','any','sequential','parallel'
    );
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
  current_seq BIGINT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  UNIQUE (table_name)
);

CREATE INDEX idx_idseqtracker_table ON id_sequence_tracker(table_name);

-- =====================================================================
-- gen_nano_id (FINAL VERSION)
-- =====================================================================
CREATE OR REPLACE FUNCTION gen_nano_id(tbl TEXT)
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
END $$;

-- =====================================================================
-- jsonb_deep_merge
-- =====================================================================
CREATE OR REPLACE FUNCTION jsonb_deep_merge(a jsonb, b jsonb)
RETURNS jsonb
LANGUAGE sql
AS $$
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
-- ===== END 000_functions_and_enums.sql =====

-- ===== BEGIN 010_base_schema.sql =====
-- =====================================================================
-- 010 BASE SCHEMA (TENANT A ALIGNED)
-- =====================================================================

-- =====================================================================
-- AUDIT LOG TABLE (immutable)
-- =====================================================================
DROP TABLE IF EXISTS tenant_audit_logs;

CREATE TABLE tenant_audit_logs (
  id              VARCHAR(100) PRIMARY KEY,
  action          audit_log_action_enum NOT NULL,
  table_name      TEXT NOT NULL,
  record_id       TEXT,
  old_data        JSONB,
  new_data        JSONB,
  ip_address      TEXT,
  user_agent      TEXT,
  description     TEXT,
  performed_by    VARCHAR(100) DEFAULT 'system',
  performed_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by      VARCHAR(100) DEFAULT 'system'
);

CREATE INDEX IF NOT EXISTS idx_tenant_audit_logs_table
  ON tenant_audit_logs(table_name);

CREATE INDEX IF NOT EXISTS idx_tenant_audit_logs_record
  ON tenant_audit_logs(record_id);

CREATE INDEX IF NOT EXISTS idx_tenant_audit_logs_performed_time
  ON tenant_audit_logs(performed_at);

-- =====================================================================
-- TENANT SETTINGS (hard delete)
-- =====================================================================
DROP TABLE IF EXISTS tenant_settings;

CREATE TABLE tenant_settings (
  id                        VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('tenant_settings'),
  company_code              TEXT NOT NULL,
  max_account_no            INTEGER DEFAULT 50,
  default_timezone          TEXT NOT NULL DEFAULT 'Asia/Taipei',
  default_locale            TEXT DEFAULT 'zh-TW',
  project_numbering_rule    TEXT DEFAULT 'PT-YYYY-#####',
  sample_numbering_rule     TEXT DEFAULT 'SAMPLE-YYYYMM-#####',
  equipment_numbering_rule  TEXT DEFAULT 'EQUIP-YYYY-#####',
  report_numbering_rule     TEXT DEFAULT 'REPORT-YYYYMM-#####',
  enabled_modules           JSONB NOT NULL DEFAULT '[]'::jsonb,

  created_at                TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by                VARCHAR(100)
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_tenant_settings_company
  ON tenant_settings(company_code);

-- =====================================================================
-- STANDARD
-- =====================================================================
DROP TABLE IF EXISTS standard;

CREATE TABLE standard (
  id                  VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('standard'),
  standard_code       TEXT NOT NULL,
  standard_name       TEXT NOT NULL,

  standard_version    TEXT,
  standard_year       TEXT,
  country             TEXT,
  country_code        TEXT,
  country_region      TEXT,
  category            TEXT,
  field               TEXT,

  remark              TEXT,
  link                TEXT,
  status              TEXT,

  created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by          VARCHAR(100)
);

CREATE UNIQUE INDEX idx_standard_code ON standard(standard_code);
CREATE INDEX idx_country_code ON standard(country_code);
CREATE INDEX idx_country_region ON standard(country_region);

-- =====================================================================
-- DOCUMENT TYPE
-- =====================================================================
DROP TABLE IF EXISTS document_type;

CREATE TABLE document_type (
  id              VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('document_type'),
  type_code       TEXT NOT NULL,
  type_name       TEXT NOT NULL,

  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by      VARCHAR(100),

  UNIQUE(type_code)
);

-- =====================================================================
-- REQUIRED DOCUMENT FOR STANDARD
-- =====================================================================
DROP TABLE IF EXISTS required_document_for_standard;

CREATE TABLE required_document_for_standard (
  id                  VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('req_doc_for_standard'),
  standard_id         VARCHAR(100) NOT NULL,
  document_type_id    VARCHAR(100) NOT NULL,

  created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by          VARCHAR(100)
);

CREATE INDEX IF NOT EXISTS idx_reqdoc_standard
  ON required_document_for_standard(standard_id);

CREATE INDEX IF NOT EXISTS idx_reqdoc_document
  ON required_document_for_standard(document_type_id);

-- =====================================================================
-- UPLOADED DOCUMENT (hard delete)
-- =====================================================================
DROP TABLE IF EXISTS uploaded_document;

CREATE TABLE uploaded_document (
  id              VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('uploaded_doc'),
  file_name       TEXT NOT NULL,
  file_type       TEXT,
  file_size       BIGINT,
  storage_path    TEXT NOT NULL,
  sha256_hash     TEXT,

  uploaded_by     VARCHAR(100),
  uploaded_at     TIMESTAMPTZ DEFAULT now(),

  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by      VARCHAR(100)
);

-- =====================================================================
-- BUSINESS OBJECT REGISTRY
-- =====================================================================
DROP TABLE IF EXISTS business_object;

CREATE TABLE business_object (
  id              VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('business_object'),
  object_type     TEXT NOT NULL,
  table_name      TEXT NOT NULL,
  record_id       VARCHAR(100) NOT NULL,

  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by      VARCHAR(100)
);

CREATE INDEX IF NOT EXISTS idx_business_object_type
  ON business_object(object_type);

CREATE INDEX IF NOT EXISTS idx_business_object_record
  ON business_object(record_id);

-- =====================================================================
-- SYSTEM IDENTITY
-- =====================================================================
DROP TABLE IF EXISTS system_identity;

CREATE TABLE system_identity (
  id TEXT PRIMARY KEY,
  db_role TEXT NOT NULL,
  issued_at TIMESTAMPTZ DEFAULT now()
);
-- ===== END 010_base_schema.sql =====

-- ===== BEGIN 020_core_tables.sql =====
-- =====================================================================
-- 020 CORE PMS TABLES (TENANT A ALIGNED)
-- =====================================================================

-----------------------------------------------------
-- TENANT USER
-----------------------------------------------------
DROP TABLE IF EXISTS tenant_user;

CREATE TABLE tenant_user (
  id                  VARCHAR(50) PRIMARY KEY DEFAULT gen_nano_id('tenant_user'),
  central_user_id     VARCHAR(50) UNIQUE,
  central_user_email  CITEXT,
  role                VARCHAR(50) NOT NULL,
  status              VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',

  created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

-----------------------------------------------------
-- PERSONAL
-----------------------------------------------------
DROP TABLE IF EXISTS personal;

CREATE TABLE personal (
  id                VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('personal'),
  first_name        TEXT NOT NULL,
  last_name         TEXT,
  display_name      TEXT,
  status            personal_status_enum NOT NULL DEFAULT 'active',
  tenant_user_id    VARCHAR(100) UNIQUE NOT NULL,
  created_by        VARCHAR(100),
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by        VARCHAR(100),
  updated_at        TIMESTAMPTZ,
  deleted_by        VARCHAR(100),
  deleted_at        TIMESTAMPTZ,
  is_deleted        BOOLEAN DEFAULT FALSE
);

-----------------------------------------------------
-- DEPARTMENT
-----------------------------------------------------
DROP TABLE IF EXISTS department;

CREATE TABLE department (
  id                VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('department'),
  department_name   TEXT NOT NULL,
  parent_id         VARCHAR(100),
  status            department_status_enum NOT NULL DEFAULT 'active',

  created_by        VARCHAR(100),
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by        VARCHAR(100),
  updated_at        TIMESTAMPTZ,
  deleted_by        VARCHAR(100),
  deleted_at        TIMESTAMPTZ,
  is_deleted        BOOLEAN DEFAULT FALSE
);

-----------------------------------------------------
-- PERSONAL ↔ DEPARTMENT (hard delete)
-----------------------------------------------------
DROP TABLE IF EXISTS personal_department;

CREATE TABLE personal_department (
  personal_id       VARCHAR(100) NOT NULL,
  department_id     VARCHAR(100) NOT NULL,

  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by        VARCHAR(100),

  PRIMARY KEY(personal_id, department_id)
);

-----------------------------------------------------
-- ROLE
-----------------------------------------------------
DROP TABLE IF EXISTS role;

CREATE TABLE role (
  id                VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('role'),
  role_name         TEXT NOT NULL,
  role_type         role_type_enum NOT NULL DEFAULT 'custom',
  status            role_status_enum NOT NULL DEFAULT 'active',

  created_by        VARCHAR(100),
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by        VARCHAR(100),
  updated_at        TIMESTAMPTZ,
  deleted_by        VARCHAR(100),
  deleted_at        TIMESTAMPTZ,
  is_deleted        BOOLEAN DEFAULT FALSE
);

-----------------------------------------------------
-- PERMISSION
-----------------------------------------------------
DROP TABLE IF EXISTS permission;

CREATE TABLE permission (
  id                VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('permission'),
  permission_code   TEXT UNIQUE NOT NULL,
  permission_name   TEXT NOT NULL,
  category          permission_category_enum NOT NULL DEFAULT 'core',
  status            permission_status_enum NOT NULL DEFAULT 'active',

  created_by        VARCHAR(100),
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by        VARCHAR(100),
  updated_at        TIMESTAMPTZ,
  deleted_by        VARCHAR(100),
  deleted_at        TIMESTAMPTZ,
  is_deleted        BOOLEAN DEFAULT FALSE
);

-----------------------------------------------------
-- ROLE ↔ PERMISSION (hard delete)
-----------------------------------------------------
DROP TABLE IF EXISTS role_permission;

CREATE TABLE role_permission (
  id                VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('role_permission'),
  role_id           VARCHAR(100) NOT NULL,
  permission_id     VARCHAR(100) NOT NULL,

  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by        VARCHAR(100),

  UNIQUE(role_id, permission_id)
);

-----------------------------------------------------
-- USER ↔ ROLE (hard delete)
-----------------------------------------------------
DROP TABLE IF EXISTS user_role;

CREATE TABLE user_role (
  id                VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('user_role'),
  personal_id       VARCHAR(100) NOT NULL,
  role_id           VARCHAR(100) NOT NULL,

  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by        VARCHAR(100),

  UNIQUE(personal_id, role_id)
);

-----------------------------------------------------
-- USER ↔ PERMISSION
-----------------------------------------------------
DROP TABLE IF EXISTS user_permission;

CREATE TABLE user_permission (
  id                VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('user_permission'),
  personal_id       VARCHAR(100) NOT NULL,
  permission_name   VARCHAR(100) NOT NULL,
  granted_by        VARCHAR(100) NOT NULL DEFAULT 'system',
  granted_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  is_active         BOOLEAN NOT NULL DEFAULT TRUE,

  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by        VARCHAR(100),

  UNIQUE(personal_id, permission_name)
);

CREATE INDEX idx_user_permission_personal_id ON user_permission(personal_id);
CREATE INDEX idx_user_permission_name ON user_permission(permission_name);
CREATE INDEX idx_user_permission_active ON user_permission(is_active);

-----------------------------------------------------
-- WORKFLOW DEF
-----------------------------------------------------
DROP TABLE IF EXISTS workflow_def;

CREATE TABLE workflow_def (
  id                VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('workflow_def'),
  workflow_name     TEXT NOT NULL,
  description       TEXT,

  created_by        VARCHAR(100),
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by        VARCHAR(100),
  updated_at        TIMESTAMPTZ,
  deleted_by        VARCHAR(100),
  deleted_at        TIMESTAMPTZ,
  is_deleted        BOOLEAN DEFAULT FALSE
);

-----------------------------------------------------
-- WORKFLOW STEP DEF
-----------------------------------------------------
DROP TABLE IF EXISTS workflow_step_def;

CREATE TABLE workflow_step_def (
  id                VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('workflow_step_def'),
  workflow_def_id   VARCHAR(100) NOT NULL,
  step_name         TEXT NOT NULL,
  approval_mode     workflow_approval_mode_enum DEFAULT 'single',
  step_order        INTEGER NOT NULL,

  created_by        VARCHAR(100),
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by        VARCHAR(100),
  updated_at        TIMESTAMPTZ,
  deleted_by        VARCHAR(100),
  deleted_at        TIMESTAMPTZ,
  is_deleted        BOOLEAN DEFAULT FALSE
);

DROP TABLE IF EXISTS workflow_instance;

CREATE TABLE workflow_instance (
  id                    VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('workflow_instance'),
  workflow_def_id       VARCHAR(100) NOT NULL,
  business_object_id    VARCHAR(100),
  owner_personal_id     VARCHAR(100),
  instance_code         TEXT UNIQUE NOT NULL,
  instance_name         TEXT NOT NULL,
  initiator_account_id  VARCHAR(100),
  current_step_id       VARCHAR(100),
  status                workflow_instance_status_enum NOT NULL DEFAULT 'in_progress',
  started_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at          TIMESTAMPTZ,
  metadata              JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_by            VARCHAR(100),
  created_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by            VARCHAR(100),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
  is_deleted            BOOLEAN NOT NULL DEFAULT FALSE,
  deleted_at            TIMESTAMPTZ,
  deleted_by            VARCHAR(100)
);

DROP TABLE IF EXISTS workflow_step_instance;

CREATE TABLE workflow_step_instance (
  id                    VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('workflow_step_instance'),
  workflow_instance_id  VARCHAR(100) NOT NULL,
  workflow_step_def_id  VARCHAR(100) NOT NULL,
  status                workflow_step_status_enum NOT NULL DEFAULT 'pending',
  started_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at          TIMESTAMPTZ,
  metadata              JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_by            VARCHAR(100),
  created_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by            VARCHAR(100),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
  is_deleted            BOOLEAN NOT NULL DEFAULT FALSE,
  deleted_at            TIMESTAMPTZ,
  deleted_by            VARCHAR(100)
);

-----------------------------------------------------
-- WORKFLOW TASK
-----------------------------------------------------
DROP TABLE IF EXISTS workflow_task;

CREATE TABLE workflow_task (
  id                         VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('workflow_task'),
  workflow_step_instance_id  VARCHAR(100) NOT NULL,
  workflow_task_def_id       VARCHAR(100),
  task_name                  TEXT,
  assignee_account_id        VARCHAR(100),
  assignee_personal_id       VARCHAR(100),
  status                     workflow_task_status_enum NOT NULL DEFAULT 'pending',
  started_at                 TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at               TIMESTAMPTZ,
  decision                   TEXT,
  decision_at                TIMESTAMPTZ,
  comments                   TEXT,
  metadata                   JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_by                 VARCHAR(100),
  created_at                 TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by                 VARCHAR(100),
  updated_at                 TIMESTAMPTZ NOT NULL DEFAULT now(),
  is_deleted                 BOOLEAN NOT NULL DEFAULT FALSE,
  deleted_at                 TIMESTAMPTZ,
  deleted_by                 VARCHAR(100)
);

-----------------------------------------------------
-- WORKFLOW TASK DEFINITION (CONFIGURABLE TASKS)
-----------------------------------------------------
DROP TABLE IF EXISTS workflow_task_def;

CREATE TABLE workflow_task_def (
  id                   VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('workflow_task_def'),
  workflow_step_def_id VARCHAR(100) NOT NULL,
  task_name            TEXT NOT NULL,
  assignee_role        TEXT,
  assignee_type        TEXT,
  is_mandatory         BOOLEAN NOT NULL DEFAULT TRUE,
  on_approve_step_id   VARCHAR(100),
  on_reject_step_id    VARCHAR(100),
  metadata             JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_by           VARCHAR(100),
  created_at           TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by           VARCHAR(100),
  updated_at           TIMESTAMPTZ NOT NULL DEFAULT now(),
  is_deleted           BOOLEAN NOT NULL DEFAULT FALSE
);

-----------------------------------------------------
-- DELEGATION
-----------------------------------------------------
DROP TABLE IF EXISTS delegation;

CREATE TABLE delegation (
  id                VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('delegation'),
  delegator_id      VARCHAR(100) NOT NULL,
  delegatee_id      VARCHAR(100) NOT NULL,
  status            delegation_status_enum DEFAULT 'active',
  start_date        DATE NOT NULL,
  end_date          DATE NOT NULL,

  created_by        VARCHAR(100),
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by        VARCHAR(100),
  updated_at        TIMESTAMPTZ,
  deleted_by        VARCHAR(100),
  deleted_at        TIMESTAMPTZ,
  is_deleted        BOOLEAN DEFAULT FALSE
);

-----------------------------------------------------
-- SHIFT
-----------------------------------------------------
DROP TABLE IF EXISTS shift;

CREATE TABLE shift (
  id              VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('shift'),
  shift_code      TEXT UNIQUE NOT NULL,
  name            TEXT NOT NULL,
  start_time      TIME NOT NULL,
  end_time        TIME NOT NULL,
  timezone        TEXT NOT NULL DEFAULT 'Asia/Taipei',
  is_default      BOOLEAN NOT NULL DEFAULT FALSE,

  created_by      VARCHAR(100),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by      VARCHAR(100),
  updated_at      TIMESTAMPTZ,
  deleted_by      VARCHAR(100),
  deleted_at      TIMESTAMPTZ,
  is_deleted      BOOLEAN NOT NULL DEFAULT FALSE
);

-----------------------------------------------------
-- PERSONAL SHIFT (hard delete)
-----------------------------------------------------
DROP TABLE IF EXISTS personal_shift;

CREATE TABLE personal_shift (
  id              VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('personal_shift'),
  personal_id     VARCHAR(100) NOT NULL,
  shift_id        VARCHAR(100) NOT NULL,
  effective_from  DATE NOT NULL,
  effective_to    DATE,
  status          personal_shift_status_enum NOT NULL DEFAULT 'active',
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by      VARCHAR(100),

  CHECK (effective_to IS NULL OR effective_to >= effective_from),
  UNIQUE (personal_id, shift_id, effective_from)
);

-----------------------------------------------------
-- CALENDAR EXCEPTION (hard delete)
-----------------------------------------------------
DROP TABLE IF EXISTS calendar_exception;

CREATE TABLE calendar_exception (
  id                VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('calendar_exception'),
  date              DATE NOT NULL,
  description       TEXT,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by        VARCHAR(100)
);

-----------------------------------------------------
-- LEAVE TYPE
-----------------------------------------------------
DROP TABLE IF EXISTS leave_type;

CREATE TABLE leave_type (
  id                VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('leave_type'),
  leave_type_name   TEXT NOT NULL,
  status            leave_type_status_enum DEFAULT 'active',

  created_by        VARCHAR(100),
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by        VARCHAR(100),
  updated_at        TIMESTAMPTZ,
  deleted_by        VARCHAR(100),
  deleted_at        TIMESTAMPTZ,
  is_deleted        BOOLEAN DEFAULT FALSE
);

-----------------------------------------------------
-- LEAVE REQUEST
-----------------------------------------------------
DROP TABLE IF EXISTS leave_request;

CREATE TABLE leave_request (
  id                VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('leave_request'),
  personal_id       VARCHAR(100) NOT NULL,
  leave_type_id     VARCHAR(100) NOT NULL,
  status            leave_request_status_enum DEFAULT 'pending',
  start_date        DATE NOT NULL,
  end_date          DATE NOT NULL,
  reason            TEXT,

  created_by        VARCHAR(100),
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by        VARCHAR(100),
  updated_at        TIMESTAMPTZ,
  deleted_by        VARCHAR(100),
  deleted_at        TIMESTAMPTZ,
  is_deleted        BOOLEAN DEFAULT FALSE
);
-- ===== END 020_core_tables.sql =====

-- ===== BEGIN 021_core_constraints.sql =====
-- =====================================================================
-- 021 CORE + BASE CONSTRAINTS (TENANT A ALIGNED)
-- This file must run AFTER:
--   - 010_base_schema.sql
--   - 020_core_tables.sql
-- =====================================================================

-- ###########################################################
-- REQUIRED DOCUMENT FOR STANDARD
-- ###########################################################
ALTER TABLE required_document_for_standard
  ADD CONSTRAINT fk_reqdoc_standard
    FOREIGN KEY (standard_id)
    REFERENCES standard(id)
    ON DELETE CASCADE;

ALTER TABLE required_document_for_standard
  ADD CONSTRAINT fk_reqdoc_doc_type
    FOREIGN KEY (document_type_id)
    REFERENCES document_type(id)
    ON DELETE CASCADE;

-- =====================================================================
-- 021 CORE PMS CONSTRAINTS (CORRECTED)
-- =====================================================================

ALTER TABLE personal
  ADD CONSTRAINT fk_tenant_personal_user
    FOREIGN KEY (tenant_user_id)
    REFERENCES tenant_user(id)
    ON DELETE CASCADE;

-- ---------------------------------------------------
-- DEPARTMENT
-- ---------------------------------------------------
ALTER TABLE department
  ADD CONSTRAINT fk_department_parent
    FOREIGN KEY (parent_id)
    REFERENCES department(id)
    ON DELETE SET NULL;

-- ---------------------------------------------------
-- PERSONAL ↔ DEPARTMENT
-- ---------------------------------------------------
ALTER TABLE personal_department
  ADD CONSTRAINT fk_personal_department_personal
    FOREIGN KEY (personal_id)
    REFERENCES personal(id)
    ON DELETE CASCADE;

ALTER TABLE personal_department
  ADD CONSTRAINT fk_personal_department_department
    FOREIGN KEY (department_id)
    REFERENCES department(id)
    ON DELETE CASCADE;

-- ---------------------------------------------------
-- ROLE ↔ PERMISSION
-- ---------------------------------------------------
ALTER TABLE role_permission
  ADD CONSTRAINT fk_role_permission_role
    FOREIGN KEY (role_id)
    REFERENCES role(id)
    ON DELETE CASCADE;

ALTER TABLE role_permission
  ADD CONSTRAINT fk_role_permission_permission
    FOREIGN KEY (permission_id)
    REFERENCES permission(id)
    ON DELETE CASCADE;

-- ---------------------------------------------------
-- USER ROLE
-- ---------------------------------------------------
ALTER TABLE user_role
  ADD CONSTRAINT fk_user_role_personal
    FOREIGN KEY (personal_id)
    REFERENCES personal(id)
    ON DELETE CASCADE;

ALTER TABLE user_role
  ADD CONSTRAINT fk_user_role_role
    FOREIGN KEY (role_id)
    REFERENCES role(id)
    ON DELETE CASCADE;

-- ---------------------------------------------------
-- USER PERMISSION
-- ---------------------------------------------------
ALTER TABLE user_permission
  ADD CONSTRAINT fk_user_permission_personal
    FOREIGN KEY (personal_id)
    REFERENCES personal(id)
    ON DELETE CASCADE;

-- ---------------------------------------------------
-- WORKFLOW STEP DEF
-- ---------------------------------------------------
ALTER TABLE workflow_step_def
  ADD CONSTRAINT fk_step_def_workflow_def
    FOREIGN KEY (workflow_def_id)
    REFERENCES workflow_def(id)
    ON DELETE CASCADE;

-- ---------------------------------------------------
-- WORKFLOW INSTANCE
-- ---------------------------------------------------
ALTER TABLE workflow_instance
  ADD CONSTRAINT fk_workflow_instance_workflow_def
    FOREIGN KEY (workflow_def_id) REFERENCES workflow_def(id)
    ON DELETE CASCADE,
  ADD CONSTRAINT fk_workflow_instance_business_object
    FOREIGN KEY (business_object_id) REFERENCES business_object(id)
    ON DELETE SET NULL,
  ADD CONSTRAINT fk_workflow_instance_initiator
    FOREIGN KEY (initiator_account_id) REFERENCES tenant_user(id)
    ON DELETE SET NULL,
  ADD CONSTRAINT fk_workflow_instance_current_step
    FOREIGN KEY (current_step_id) REFERENCES workflow_step_def(id)
    ON DELETE SET NULL;

-- ---------------------------------------------------
-- WORKFLOW TASK
-- ---------------------------------------------------
ALTER TABLE workflow_task
  ADD CONSTRAINT fk_workflow_task_step_instance
    FOREIGN KEY (workflow_step_instance_id)
    REFERENCES workflow_step_instance(id)
    ON DELETE CASCADE;

ALTER TABLE workflow_task
  ADD CONSTRAINT fk_workflow_task_step_def
    FOREIGN KEY (workflow_task_def_id)
    REFERENCES workflow_step_def(id)
    ON DELETE SET NULL;

-- ---------------------------------------------------
-- DELEGATION
-- ---------------------------------------------------
ALTER TABLE delegation
  ADD CONSTRAINT fk_delegation_delegator
    FOREIGN KEY (delegator_id)
    REFERENCES personal(id)
    ON DELETE CASCADE,
  ADD CONSTRAINT fk_delegation_delegatee
    FOREIGN KEY (delegatee_id)
    REFERENCES personal(id)
    ON DELETE CASCADE;

-- ---------------------------------------------------
-- PERSONAL SHIFT
-- ---------------------------------------------------
ALTER TABLE personal_shift
  ADD CONSTRAINT fk_personal_shift_person
    FOREIGN KEY (personal_id)
    REFERENCES personal(id)
    ON DELETE CASCADE,
  ADD CONSTRAINT fk_personal_shift_shift
    FOREIGN KEY (shift_id)
    REFERENCES shift(id)
    ON DELETE CASCADE;

-- ---------------------------------------------------
-- LEAVE REQUEST
-- ---------------------------------------------------
ALTER TABLE leave_request
  ADD CONSTRAINT fk_leave_request_personal
    FOREIGN KEY (personal_id)
    REFERENCES personal(id)
    ON DELETE CASCADE;

ALTER TABLE leave_request
  ADD CONSTRAINT fk_leave_request_type
    FOREIGN KEY (leave_type_id)
    REFERENCES leave_type(id)
    ON DELETE SET NULL;
-- ===== END 021_core_constraints.sql =====

-- ===== BEGIN 030_lims_project_tables.sql =====
-- =====================================================================
-- 030 LIMS PROJECT TABLES (TENANT A ALIGNED)
-- =====================================================================

-- ###########################################################
-- PROJECT REQUEST FORM (PRF)
-- ###########################################################
DROP TABLE IF EXISTS project_request_form;

CREATE TABLE project_request_form (
  id VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('prf'),
  prf_code TEXT,

  client_company_name TEXT,
  client_company_address TEXT,
  client_contact_name TEXT,
  client_contact_email TEXT,
  client_contact_phone TEXT,

  manufacturer_name TEXT,
  factory_name TEXT,
  product_name TEXT,
  model_name TEXT,
  project_type TEXT,

  client_info JSONB,
  applicant_info JSONB,
  manufacturer_info JSONB,
  factory_info JSONB,
  product_info JSONB,
  environment_info JSONB,
  power_info JSONB,
  io_features JSONB,
  wireless_features JSONB,
  safety_features JSONB,
  antenna_features JSONB,
  band_features JSONB,
  chipset_info JSONB,
  test_accessories JSONB,

  service_items JSONB,

  status_id VARCHAR(100),
  is_converted_to_project BOOLEAN,
  project_id VARCHAR(100),
  remarks TEXT,

  sales_id VARCHAR(100),
  template BOOLEAN DEFAULT FALSE,
  is_gma BOOLEAN DEFAULT FALSE,
  prf_documents JSONB DEFAULT '[]'::jsonb,

  created_by VARCHAR(100),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by VARCHAR(100),
  updated_at TIMESTAMPTZ,

  isDeleted BOOLEAN DEFAULT FALSE,
  deleted_at TIMESTAMPTZ,
  deleted_by VARCHAR(100),

  UNIQUE(prf_code)
);

CREATE INDEX idx_prf_code ON project_request_form(prf_code);

-- ###########################################################
-- PROJECT
-- ###########################################################
DROP TABLE IF EXISTS project;

CREATE TABLE project (
  id VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('project'),
  project_code TEXT,
  project_title TEXT,
  client_name TEXT,

  status_id VARCHAR(100),
  start_date DATE DEFAULT CURRENT_DATE,
  end_date DATE,
  target_completion_date DATE,

  remarks TEXT,

  project_manager_id VARCHAR(100),
  project_coordinator_id VARCHAR(100),

  status_report_mail BOOLEAN DEFAULT FALSE,
  status_report_mail_date TIMESTAMPTZ,

  prf_id VARCHAR(100),

  product_info JSONB,
  wireless_features JSONB,
  antenna_features JSONB,
  band_features JSONB,
  safety_features JSONB,

  created_by VARCHAR(100),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by VARCHAR(100),
  updated_at TIMESTAMPTZ,

  isDeleted BOOLEAN DEFAULT FALSE,
  deleted_at TIMESTAMPTZ,
  deleted_by VARCHAR(100),

  UNIQUE(project_code)
);

CREATE INDEX idx_project_code ON project(project_code);

-- ###########################################################
-- PRF STATUS
-- ###########################################################
DROP TABLE IF EXISTS prf_status;

CREATE TABLE prf_status (
  id VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('prf_status'),
  status_code TEXT NOT NULL,
  status_name TEXT NOT NULL,
  description TEXT,

  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  is_default BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order INTEGER DEFAULT 0,

  created_by VARCHAR(100),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by VARCHAR(100),
  updated_at TIMESTAMPTZ
);

CREATE UNIQUE INDEX uq_prf_status_code ON prf_status(status_code);

-- ###########################################################
-- PROJECT STATUS
-- ###########################################################
DROP TABLE IF EXISTS project_status;

CREATE TABLE project_status (
  id VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('project_status'),
  status_code TEXT NOT NULL,
  status_name TEXT NOT NULL,
  description TEXT,

  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  is_default BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order INTEGER DEFAULT 0,

  created_by VARCHAR(100),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by VARCHAR(100),
  updated_at TIMESTAMPTZ
);

CREATE UNIQUE INDEX uq_project_status_code ON project_status(status_code);

-- ###########################################################
-- SUB-PROJECT STATUS
-- ###########################################################
DROP TABLE IF EXISTS sub_project_status;

CREATE TABLE sub_project_status (
  id VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('sub_project_status'),
  status_code TEXT NOT NULL,
  status_name TEXT NOT NULL,
  description TEXT,

  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  is_default BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order INTEGER DEFAULT 0,

  created_by VARCHAR(100),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by VARCHAR(100),
  updated_at TIMESTAMPTZ
);

CREATE UNIQUE INDEX uq_sub_project_status_code ON sub_project_status(status_code);

-- ###########################################################
-- PROJECT STATUS HISTORY
-- ###########################################################
DROP TABLE IF EXISTS status_history;

CREATE TABLE status_history (
  id VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('status_history'),
  project_id VARCHAR(100) NOT NULL,
  old_status_id VARCHAR(100),
  new_status_id VARCHAR(100),
  changed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  changed_by VARCHAR(100),
  created_by VARCHAR(100),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by VARCHAR(100),
  updated_at TIMESTAMPTZ,
  deleted_by VARCHAR(100),
  deleted_at TIMESTAMPTZ
);

CREATE INDEX idx_status_history_project ON status_history(project_id);

-- ###########################################################
-- SUB-PROJECT
-- ###########################################################
DROP TABLE IF EXISTS sub_project;

CREATE TABLE sub_project (
  id VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('sub_project'),
  sub_project_code TEXT NOT NULL,
  project_id VARCHAR(100) NOT NULL,

  start_date DATE DEFAULT CURRENT_DATE,
  end_date DATE,
  target_completion_date DATE,

  sub_project_title TEXT,
  remarks TEXT,

  sub_project_manager_id VARCHAR(100),
  sub_project_coordinator_id VARCHAR(100),

  country TEXT,
  region TEXT,
  service_code TEXT,
  service_item_code TEXT,
  item_name TEXT,

  product_info JSONB,
  applicant_info JSONB,
  country_info JSONB,
  service_info JSONB,
  checklist JSONB,
  test_progress JSONB,
  submission JSONB,
  follow_up JSONB,
  notice_to_supplier JSONB,
  internal_alert JSONB,
  supplier_note JSONB,
  kpi JSONB,

  status_id VARCHAR(100),

  isDeleted BOOLEAN DEFAULT FALSE,
  deleted_at TIMESTAMPTZ,
  deleted_by VARCHAR(100),

  created_by VARCHAR(100),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by VARCHAR(100),
  updated_at TIMESTAMPTZ,

  UNIQUE(sub_project_code)
);

CREATE INDEX idx_sub_project_project ON sub_project(project_id);

-- ###########################################################
-- DOCUMENT (Metadata only)
-- ###########################################################
DROP TABLE IF EXISTS document;

CREATE TABLE document (
  id VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('document'),
  document_code TEXT,
  document_name TEXT,
  business_object_id VARCHAR(100),
  document_status document_status_enum DEFAULT 'draft',

  isDeleted BOOLEAN DEFAULT FALSE,
  deleted_at TIMESTAMPTZ,
  deleted_by VARCHAR(100),

  created_by VARCHAR(100),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by VARCHAR(100),
  updated_at TIMESTAMPTZ
);

-- ###########################################################
-- SUB-PROJECT DOCUMENT REQUIREMENT
-- ###########################################################
DROP TABLE IF EXISTS sub_project_document_requirement;

CREATE TABLE sub_project_document_requirement (
  id VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('subproj_doc_req'),
  sub_project_id VARCHAR(100) NOT NULL,
  service_code TEXT,
  group_name TEXT,
  document_category TEXT,
  document_type TEXT,
  name TEXT,
  cert_name TEXT,
  country TEXT,
  project_type TEXT,
  document_feature TEXT,

  isDeleted BOOLEAN DEFAULT FALSE,
  deleted_at TIMESTAMPTZ,
  deleted_by VARCHAR(100),

  created_by VARCHAR(100),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by VARCHAR(100),
  updated_at TIMESTAMPTZ
);

-- ###########################################################
-- SAMPLE
-- ###########################################################
DROP TABLE IF EXISTS sample;

CREATE TABLE sample (
  id VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('sample'),
  sample_code TEXT NOT NULL,
  sample_type TEXT,
  sample_status sample_status_enum DEFAULT 'draft',
  model_number TEXT,
  sample_description TEXT,
  country TEXT,
  photo_key TEXT,

  project_id VARCHAR(100),
  sub_project_id VARCHAR(100),

  isDeleted BOOLEAN DEFAULT FALSE,
  deleted_at TIMESTAMPTZ,
  deleted_by VARCHAR(100),

  created_by VARCHAR(100),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by VARCHAR(100),
  updated_at TIMESTAMPTZ,

  UNIQUE(sample_code)
);

CREATE INDEX idx_sample_code ON sample(sample_code);
CREATE INDEX idx_sample_project ON sample(project_id);

-- ###########################################################
-- SAMPLE EVENT
-- ###########################################################
DROP TABLE IF EXISTS sample_event;

CREATE TABLE sample_event (
  id VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('sample_event'),
  sample_id VARCHAR(100) NOT NULL,
  event_type TEXT NOT NULL,
  event_detail JSONB,
  event_time TIMESTAMPTZ NOT NULL DEFAULT now(),
  performed_by VARCHAR(100),
  created_by VARCHAR(100),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_sample_event_sample ON sample_event(sample_id);
-- ===== END 030_lims_project_tables.sql =====

-- ===== BEGIN 031_lims_project_constraints.sql =====
-- ============================================================
-- 031 LIMS PROJECT CONSTRAINTS (TENANT A ALIGNED)
-- ============================================================

-- ============================================================
-- PROJECT
-- ============================================================
ALTER TABLE project
  ADD CONSTRAINT fk_project_manager
    FOREIGN KEY (project_manager_id) REFERENCES personal(id) ON DELETE SET NULL,
  ADD CONSTRAINT fk_project_coordinator
    FOREIGN KEY (project_coordinator_id) REFERENCES personal(id) ON DELETE SET NULL,
  ADD CONSTRAINT fk_project_status
    FOREIGN KEY (status_id) REFERENCES project_status(id) ON DELETE SET NULL,
  ADD CONSTRAINT fk_project_prf
    FOREIGN KEY (prf_id) REFERENCES project_request_form(id) ON DELETE SET NULL;

-- ============================================================
-- PRF
-- ============================================================
ALTER TABLE project_request_form
  ADD CONSTRAINT fk_prf_status
    FOREIGN KEY (status_id) REFERENCES prf_status(id) ON DELETE SET NULL,
  ADD CONSTRAINT fk_prf_sales
    FOREIGN KEY (sales_id) REFERENCES personal(id) ON DELETE SET NULL;

-- ============================================================
-- SUB-PROJECT
-- ============================================================
ALTER TABLE sub_project
  ADD CONSTRAINT fk_sub_project_project
    FOREIGN KEY (project_id) REFERENCES project(id) ON DELETE RESTRICT,
  ADD CONSTRAINT fk_sub_project_status
    FOREIGN KEY (status_id) REFERENCES sub_project_status(id) ON DELETE SET NULL;

-- ============================================================
-- SUB-PROJECT DOCUMENT REQUIREMENTS
-- ============================================================
ALTER TABLE sub_project_document_requirement
  ADD CONSTRAINT fk_sub_project_docreq_sub_project
    FOREIGN KEY (sub_project_id) REFERENCES sub_project(id) ON DELETE CASCADE;

-- ============================================================
-- SAMPLE
-- ============================================================
ALTER TABLE sample
  ADD CONSTRAINT fk_sample_project
    FOREIGN KEY (project_id) REFERENCES project(id) ON UPDATE CASCADE ON DELETE SET NULL,
  ADD CONSTRAINT fk_sample_sub_project
    FOREIGN KEY (sub_project_id) REFERENCES sub_project(id) ON UPDATE CASCADE ON DELETE SET NULL;

-- ============================================================
-- SAMPLE EVENT
-- ============================================================
ALTER TABLE sample_event
  ADD CONSTRAINT fk_sample_event_sample
    FOREIGN KEY (sample_id) REFERENCES sample(id) ON DELETE CASCADE;
-- ===== END 031_lims_project_constraints.sql =====

-- ===== BEGIN 032_lims_equipment_tables.sql =====
-- ###########################################################
-- EQUIPMENT
-- ###########################################################
DROP TABLE IF EXISTS equipment;

CREATE TABLE equipment (
  id VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('equipment'),
  equipment_code TEXT NOT NULL,
  equipment_name TEXT NOT NULL,
  equipment_type TEXT,
  serial_number TEXT,
  location TEXT,
  equipment_status equipment_status_enum DEFAULT 'active',
  manager_personal_id VARCHAR(100),
  calibration_required BOOLEAN DEFAULT FALSE,
  calibration_interval_days INTEGER,

  isDeleted BOOLEAN DEFAULT FALSE,
  deleted_at TIMESTAMPTZ,
  deleted_by VARCHAR(100),

  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by VARCHAR(100),
  updated_by VARCHAR(100)
);

CREATE INDEX idx_equipment_code ON equipment(equipment_code);

-- ###########################################################
-- EQUIPMENT CALIBRATION LOG
-- ###########################################################
DROP TABLE IF EXISTS equipment_calibration;

CREATE TABLE equipment_calibration (
  id VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('equip_cal'),
  equipment_id VARCHAR(100) NOT NULL,
  calibration_date DATE NOT NULL,
  next_calibration_date DATE,
  calibration_doc_id VARCHAR(100),
  result TEXT,

  isDeleted BOOLEAN DEFAULT FALSE,
  deleted_at TIMESTAMPTZ,
  deleted_by VARCHAR(100),

  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by VARCHAR(100),
  updated_by VARCHAR(100)
);

CREATE INDEX idx_calibration_equipment ON equipment_calibration(equipment_id);

-- ###########################################################
-- EQUIPMENT MAINTENANCE
-- ###########################################################
DROP TABLE IF EXISTS equipment_maintenance;

CREATE TABLE equipment_maintenance (
  id VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('equip_maint'),
  equipment_id VARCHAR(100) NOT NULL,
  maintenance_date DATE NOT NULL,
  maintenance_type TEXT,
  remark TEXT,

  isDeleted BOOLEAN DEFAULT FALSE,
  deleted_at TIMESTAMPTZ,
  deleted_by VARCHAR(100),

  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by VARCHAR(100),
  updated_by VARCHAR(100)
);

CREATE INDEX idx_maint_equipment ON equipment_maintenance(equipment_id);
-- ===== END 032_lims_equipment_tables.sql =====

-- ===== BEGIN 033_lims_equipment_constraints.sql =====
-- ###########################################################
-- EQUIPMENT RELATIONSHIPS
-- ###########################################################
ALTER TABLE equipment
  ADD CONSTRAINT fk_equipment_manager
  FOREIGN KEY (manager_personal_id)
  REFERENCES personal(id)
  ON UPDATE CASCADE
  ON DELETE SET NULL;

-- ============================================================
-- EQUIPMENT_CALIBRATION (history)
-- ============================================================
ALTER TABLE equipment_calibration
  ADD CONSTRAINT fk_calibration_equipment
    FOREIGN KEY (equipment_id)
    REFERENCES equipment(id)
    ON UPDATE CASCADE
    ON DELETE SET NULL;

-- ============================================================
-- EQUIPMENT_MAINTENANCE
-- ============================================================
ALTER TABLE equipment_maintenance
  ADD CONSTRAINT fk_maintenance_equipment
    FOREIGN KEY (equipment_id)
    REFERENCES equipment(id)
    ON UPDATE CASCADE
    ON DELETE SET NULL;
-- ===== END 033_lims_equipment_constraints.sql =====

-- ===== BEGIN 034_lims_test_tables.sql =====
-- =====================================================================
-- 034 LIMS TEST TABLES (TENANT A ALIGNED)
-- =====================================================================

-- ---------------------------------------------------
-- TEST STANDARD
-- ---------------------------------------------------
DROP TABLE IF EXISTS test_standard;

CREATE TABLE test_standard (
  id VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('test_standard'),

  service_code TEXT,
  standard_code TEXT NOT NULL,
  sd_code TEXT,
  standard_name TEXT NOT NULL,
  standard_version TEXT,
  standard_year TEXT,

  standard_category TEXT,
  standard_field TEXT,

  remark TEXT,
  status TEXT,

  file_size TEXT,
  document_key TEXT,
  file_type TEXT,
  file_name TEXT,

  info_to_external TEXT,
  superseded_standard TEXT,
  cert_fields JSONB DEFAULT '[]'::jsonb,
  cert_name TEXT,
  short_name TEXT,
  standard_scope TEXT,
  country TEXT,
  country_code TEXT,
  country_region TEXT,
  country_region_letter TEXT,
  expire_date TEXT,
  effective_date TEXT,
  mandatory_date TEXT,
  link TEXT,
  standard_name_for_quotation TEXT,

  isDeleted BOOLEAN DEFAULT FALSE,
  deleted_at TIMESTAMPTZ,
  deleted_by VARCHAR(100),

  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by VARCHAR(100),
  updated_by VARCHAR(100)
);

CREATE UNIQUE INDEX uq_test_standard_code_version
  ON test_standard(standard_code, standard_version);
CREATE INDEX idx_test_standard_category ON test_standard(standard_category);
CREATE INDEX idx_test_standard_field ON test_standard(standard_field);
CREATE INDEX idx_test_standard_country_code ON test_standard(country_code);
CREATE INDEX idx_test_standard_country_region ON test_standard(country_region);

-- ---------------------------------------------------
-- STANDARD ↔ TEST ENGINEER
-- ---------------------------------------------------
DROP TABLE IF EXISTS standard_test_engineer;

CREATE TABLE standard_test_engineer (
  id VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('std_test_eng'),
  standard_id VARCHAR(100) NOT NULL,
  personal_id VARCHAR(100) NOT NULL,

  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by VARCHAR(100)
);

-- ---------------------------------------------------
-- STANDARD ↔ PROJECT ENGINEER
-- ---------------------------------------------------
DROP TABLE IF EXISTS standard_project_engineer;

CREATE TABLE standard_project_engineer (
  id VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('std_proj_eng'),
  standard_id VARCHAR(100) NOT NULL,
  personal_id VARCHAR(100) NOT NULL,

  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by VARCHAR(100)
);

-- ---------------------------------------------------
-- STANDARD ↔ REVIEWER
-- ---------------------------------------------------
DROP TABLE IF EXISTS standard_reviewer;

CREATE TABLE standard_reviewer (
  id VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('std_reviewer'),
  standard_id VARCHAR(100) NOT NULL,
  personal_id VARCHAR(100) NOT NULL,

  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by VARCHAR(100)
);

-- ---------------------------------------------------
-- TEST ITEM
-- ---------------------------------------------------
DROP TABLE IF EXISTS test_item;

CREATE TABLE test_item (
  id VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('test_item'),
  standard_id VARCHAR(100) NOT NULL,
  standard_code TEXT,
  standard_version TEXT,
  clause TEXT NOT NULL,
  test_item_name TEXT NOT NULL,
  document_key TEXT,
  equipment_available JSONB,
  test_engineers JSONB,
  reviewers JSONB,

  isDeleted BOOLEAN DEFAULT FALSE,
  deleted_at TIMESTAMPTZ,
  deleted_by VARCHAR(100),

  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by VARCHAR(100),
  updated_by VARCHAR(100)
);

CREATE INDEX idx_test_item_standard ON test_item(standard_id);

-- ---------------------------------------------------
-- TEST SUITE
-- ---------------------------------------------------
DROP TABLE IF EXISTS test_suite;

CREATE TABLE test_suite (
  id VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('test_suite'),
  project_id TEXT,
  sub_project_id VARCHAR(100),
  test_suite_code TEXT,
  standard_id VARCHAR(100),
  standard_code TEXT,
  standard_version TEXT,
  standard_year TEXT,
  document_key TEXT,
  test_tasks JSONB,

  isDeleted BOOLEAN DEFAULT FALSE,
  deleted_at TIMESTAMPTZ,
  deleted_by VARCHAR(100),

  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by VARCHAR(100),
  updated_by VARCHAR(100)
);

CREATE INDEX idx_test_suite_project ON test_suite(project_id);
CREATE INDEX idx_test_suite_sub_project ON test_suite(sub_project_id);

-- ---------------------------------------------------
-- TEST TASK
-- ---------------------------------------------------
DROP TABLE IF EXISTS test_task;

CREATE TABLE test_task (
  id VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('test_task'),
  test_suite_id VARCHAR(100),
  test_task_code TEXT,
  standard_id VARCHAR(100),
  standard_code TEXT,
  standard_version TEXT,
  standard_year TEXT,
  clause TEXT,
  test_item_name TEXT,
  test_item_id VARCHAR(100),
  tested_by TEXT,
  equipment_used JSONB,
  sample_used JSONB,
  status_id VARCHAR(100),
  document_key TEXT,
  remark TEXT,

  isDeleted BOOLEAN DEFAULT FALSE,
  deleted_at TIMESTAMPTZ,
  deleted_by VARCHAR(100),

  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by VARCHAR(100),
  updated_by VARCHAR(100)
);

CREATE INDEX idx_test_task_suite ON test_task(test_suite_id);

-- ---------------------------------------------------
-- TEST REPORT
-- ---------------------------------------------------
DROP TABLE IF EXISTS test_report;

CREATE TABLE test_report (
  id VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('test_report'),
  sub_project_id TEXT NOT NULL,
  category TEXT,
  status TEXT,
  comment TEXT,
  deadline TIMESTAMPTZ,
  review_date TIMESTAMPTZ,
  responsible_person VARCHAR(100),
  reviewer VARCHAR(100),
  document_key TEXT,

  isDeleted BOOLEAN DEFAULT FALSE,
  deleted_at TIMESTAMPTZ,
  deleted_by VARCHAR(100),

  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by VARCHAR(100),
  updated_by VARCHAR(100)
);

CREATE INDEX idx_test_report_sub_project ON test_report(sub_project_id);

-- ---------------------------------------------------
-- SUBPROJECT ↔ TEST SUITE (Bridge)
-- ---------------------------------------------------
DROP TABLE IF EXISTS sub_project_test_suite;

CREATE TABLE sub_project_test_suite (
  id VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('subproj_suite'),
  sub_project_id TEXT NOT NULL,
  test_suite_id VARCHAR(100) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by VARCHAR(100)
);

CREATE INDEX idx_subproj_suite_subproj ON sub_project_test_suite(sub_project_id);

-- ---------------------------------------------------
-- TEST SUITE STATUS
-- ---------------------------------------------------
DROP TABLE IF EXISTS test_suite_status;

CREATE TABLE test_suite_status (
  id VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('test_suite_status'),
  status_code TEXT NOT NULL,
  status_name TEXT NOT NULL,
  description TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  is_default BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order INTEGER DEFAULT 0,

  isDeleted BOOLEAN DEFAULT FALSE,
  deleted_at TIMESTAMPTZ,
  deleted_by VARCHAR(100),

  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by VARCHAR(100),
  updated_by VARCHAR(100)
);

CREATE UNIQUE INDEX uq_test_suite_status_code ON test_suite_status(status_code);

-- ---------------------------------------------------
-- TEST TASK STATUS
-- ---------------------------------------------------
DROP TABLE IF EXISTS test_task_status;

CREATE TABLE test_task_status (
  id VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('test_task_status'),
  status_code TEXT NOT NULL,
  status_name TEXT NOT NULL,
  description TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  is_default BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order INTEGER DEFAULT 0,

  isDeleted BOOLEAN DEFAULT FALSE,
  deleted_at TIMESTAMPTZ,
  deleted_by VARCHAR(100),

  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by VARCHAR(100),
  updated_by VARCHAR(100)
);

CREATE UNIQUE INDEX uq_test_task_status_code ON test_task_status(status_code);
-- ===== END 034_lims_test_tables.sql =====

-- ===== BEGIN 035_lims_test_constriants.sql =====
-- =====================================================================
-- 035 LIMS TEST CONSTRAINTS (TENANT A ALIGNED)
-- =====================================================================

ALTER TABLE test_suite
  ADD CONSTRAINT fk_test_suite_sub_project
  FOREIGN KEY (sub_project_id)
  REFERENCES sub_project(id)
  ON DELETE CASCADE;

ALTER TABLE test_task
  ADD CONSTRAINT fk_test_task_suite
  FOREIGN KEY (test_suite_id)
  REFERENCES test_suite(id)
  ON DELETE CASCADE;
-- ===== END 035_lims_test_constriants.sql =====

-- ===== BEGIN 040_triggers.sql =====
-- =====================================================================
-- 040_triggers.sql (TENANT A ALIGNED)
-- =====================================================================

-- =====================================================================
-- HELPER: check if table has a column
-- =====================================================================
CREATE OR REPLACE FUNCTION column_exists(tbl TEXT, col TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
AS $$
DECLARE
  cnt INT;
BEGIN
  SELECT COUNT(*) INTO cnt
  FROM information_schema.columns
  WHERE table_name = tbl
    AND column_name = col;

  RETURN cnt > 0;
END;
$$;

-- =====================================================================
-- 1. SAFE AUDIT USER TRIGGER (Insert/Update)
-- =====================================================================
CREATE OR REPLACE FUNCTION trg_set_audit_user()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF column_exists(TG_TABLE_NAME, 'created_by') THEN
      IF NEW.created_by IS NULL THEN
        NEW.created_by := current_setting('app.tenant_user_id', true);
      END IF;
    END IF;

    IF column_exists(TG_TABLE_NAME, 'created_at') THEN
      NEW.created_at := COALESCE(NEW.created_at, now());
    END IF;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    IF column_exists(TG_TABLE_NAME, 'updated_by') THEN
      NEW.updated_by := current_setting('app.tenant_user_id', true);
    END IF;

    IF column_exists(TG_TABLE_NAME, 'updated_at') THEN
      NEW.updated_at := now();
    END IF;
  END IF;

  RETURN NEW;
END $$;

-- =====================================================================
-- 2. SAFE SOFT-DELETE TRIGGER
-- =====================================================================
CREATE OR REPLACE FUNCTION trg_set_deleted_flags()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF NOT column_exists(TG_TABLE_NAME, 'deleted_at') THEN
    RETURN NEW;
  END IF;

  IF OLD.deleted_at IS NULL AND NEW.deleted_at IS NOT NULL THEN
    IF column_exists(TG_TABLE_NAME, 'deleted_by') THEN
      NEW.deleted_by := current_setting('app.tenant_user_id', true);
    END IF;

    IF column_exists(TG_TABLE_NAME, 'is_deleted') THEN
      NEW.is_deleted := TRUE;
    END IF;
  END IF;

  RETURN NEW;
END $$;

-- =====================================================================
-- 3. SAFE AUDIT LOG TRIGGER
-- =====================================================================
CREATE OR REPLACE FUNCTION trg_insert_audit_log()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  act audit_log_action_enum;
  rec_id TEXT;
  actor TEXT;
BEGIN
  IF TG_TABLE_NAME IN (
      'id_sequence_tracker',
      'tenant_audit_logs',
      'workflow_action_log',
      'tenant_schema_migration'
  ) THEN
    RETURN NULL;
  END IF;

  IF NOT column_exists(TG_TABLE_NAME, 'deleted_at') THEN
    RETURN NULL;
  END IF;

  IF TG_OP = 'INSERT' THEN
    act := 'create';
  ELSIF TG_OP = 'UPDATE' THEN
    act := 'update';
  ELSIF TG_OP = 'DELETE' THEN
    act := 'delete';
  ELSE
    act := 'system';
  END IF;

  actor := COALESCE(current_setting('app.tenant_user_id', true), 'system');

  BEGIN
    rec_id := COALESCE(NEW.id, OLD.id);
  EXCEPTION WHEN undefined_column THEN
    RETURN NULL;
  END;

  BEGIN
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
      actor,
      now()
    );
  EXCEPTION WHEN others THEN
    RETURN NULL;
  END;

  RETURN NULL;
END $$;
-- ===== END 040_triggers.sql =====

-- ===== BEGIN 041_trigger_attach.sql =====
-- =====================================================================
-- 041_trigger_attach.sql
-- Attach triggers to tenant schema tables (public)
-- =====================================================================

DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN
    SELECT table_name
    FROM information_schema.tables
    WHERE table_schema = 'public'
      AND table_type = 'BASE TABLE'
  LOOP
    IF column_exists(r.table_name, 'created_at')
       OR column_exists(r.table_name, 'updated_at')
    THEN
      EXECUTE format('DROP TRIGGER IF EXISTS %I ON %I', 'trg_set_audit_user', r.table_name);
      EXECUTE format(
        'CREATE TRIGGER %I
         BEFORE INSERT OR UPDATE ON %I
         FOR EACH ROW
         EXECUTE FUNCTION trg_set_audit_user()',
        'trg_set_audit_user',
        r.table_name
      );
    END IF;

    IF column_exists(r.table_name, 'deleted_at') THEN
      EXECUTE format('DROP TRIGGER IF EXISTS %I ON %I', 'trg_set_deleted_flags', r.table_name);
      EXECUTE format(
        'CREATE TRIGGER %I
         BEFORE UPDATE ON %I
         FOR EACH ROW
         EXECUTE FUNCTION trg_set_deleted_flags()',
        'trg_set_deleted_flags',
        r.table_name
      );
    END IF;

    IF column_exists(r.table_name, 'deleted_at')
       AND r.table_name NOT IN (
         'tenant_audit_logs',
         'id_sequence_tracker',
         'workflow_action_log',
         'tenant_schema_migration'
       )
    THEN
      EXECUTE format('DROP TRIGGER IF EXISTS %I ON %I', 'trg_insert_audit_log', r.table_name);
      EXECUTE format(
        'CREATE TRIGGER %I
         AFTER INSERT OR UPDATE OR DELETE ON %I
         FOR EACH ROW
         EXECUTE FUNCTION trg_insert_audit_log()',
        'trg_insert_audit_log',
        r.table_name
      );
    END IF;
  END LOOP;
END
$$;
-- ===== END 041_trigger_attach.sql =====

-- ===== BEGIN 070_seed_demo_lab.sql =====
-- ============================================================
-- 070_seed_demo_lab.sql
-- Tenant A aligned demo domain seed
-- ============================================================

BEGIN;

-- ------------------------------------------------------------
-- PROJECT REQUEST FORM
-- ------------------------------------------------------------
INSERT INTO project_request_form (
  id,
  prf_code,
  client_company_name,
  client_contact_name,
  product_name,
  model_name,
  prf_documents,
  created_by
)
SELECT
  gen_nano_id('prf'),
  'PRF-2401-001',
  'ACME Corporation',
  'John Smith',
  'Smart Speaker',
  'SPK-1000',
  '[
    {
      "document_id": "doc_001",
      "file_name": "client_requirement.pdf",
      "file_type": "pdf",
      "file_size": 32500,
      "uploaded_by": "system",
      "uploaded_at": "2025-01-05T10:00:00Z"
    }
  ]'::jsonb,
  'system'
WHERE NOT EXISTS (
  SELECT 1 FROM project_request_form WHERE prf_code = 'PRF-2401-001'
);

-- ------------------------------------------------------------
-- PROJECT
-- ------------------------------------------------------------
INSERT INTO project (
  id,
  project_code,
  project_title,
  client_name,
  status_id,
  prf_id,
  created_by
)
SELECT
  gen_nano_id('project'),
  'PT2401001',
  'Smart Speaker Safety Evaluation',
  'ACME Corporation',
  NULL,
  prf.id,
  'system'
FROM project_request_form prf
WHERE prf.prf_code = 'PRF-2401-001'
  AND NOT EXISTS (
    SELECT 1 FROM project WHERE project_code = 'PT2401001'
  );

-- ------------------------------------------------------------
-- SUB PROJECT
-- ------------------------------------------------------------
INSERT INTO sub_project (
  id,
  sub_project_code,
  project_id,
  sub_project_title,
  service_code,
  item_name,
  status_id,
  created_by
)
SELECT
  gen_nano_id('sub_project'),
  v.sub_project_code,
  p.id,
  v.sub_project_title,
  v.service_code,
  v.item_name,
  NULL,
  'system'
FROM (
  VALUES
    ('PT2401001-1', 'Safety Evaluation (IEC 62368)', 'SAFETY', '62368 Safety'),
    ('PT2401001-2', 'RF Evaluation (2.4 GHz)', 'RF', 'Bluetooth/WiFi')
) AS v(sub_project_code, sub_project_title, service_code, item_name)
JOIN project p ON p.project_code = 'PT2401001'
WHERE NOT EXISTS (
  SELECT 1 FROM sub_project sp WHERE sp.sub_project_code = v.sub_project_code
);

-- ------------------------------------------------------------
-- SAMPLES
-- ------------------------------------------------------------
INSERT INTO sample (
  id,
  sample_code,
  sample_type,
  model_number,
  project_id,
  sub_project_id,
  created_by
)
SELECT
  gen_nano_id('sample'),
  v.sample_code,
  'Normal',
  'SPK-1000',
  p.id,
  sp.id,
  'system'
FROM (
  VALUES
    ('SMP-2401-001', 'PT2401001-1'),
    ('SMP-2401-002', 'PT2401001-2')
) AS v(sample_code, sub_project_code)
JOIN project p ON p.project_code = 'PT2401001'
JOIN sub_project sp ON sp.sub_project_code = v.sub_project_code
WHERE NOT EXISTS (
  SELECT 1 FROM sample s WHERE s.sample_code = v.sample_code
);

-- ------------------------------------------------------------
-- SAMPLE EVENTS
-- ------------------------------------------------------------
INSERT INTO sample_event (
  id,
  sample_id,
  event_type,
  event_detail,
  performed_by,
  created_by
)
SELECT
  gen_nano_id('sample_event'),
  s.id,
  v.event_type,
  v.event_detail,
  'system',
  'system'
FROM (
  VALUES
    ('SMP-2401-001', 'RECEIVED', '{"location":"Lab A"}'::jsonb),
    ('SMP-2401-002', 'CHECKED-IN', '{"condition":"OK"}'::jsonb)
) AS v(sample_code, event_type, event_detail)
JOIN sample s ON s.sample_code = v.sample_code
WHERE NOT EXISTS (
  SELECT 1
  FROM sample_event se
  WHERE se.sample_id = s.id
    AND se.event_type = v.event_type
);

-- ------------------------------------------------------------
-- EQUIPMENT
-- ------------------------------------------------------------
INSERT INTO equipment (
  id,
  equipment_code,
  equipment_name,
  equipment_type,
  location,
  created_by
)
SELECT
  gen_nano_id('equip'),
  v.equipment_code,
  v.equipment_name,
  v.equipment_type,
  v.location,
  'system'
FROM (
  VALUES
    ('EQ-PSU-001', 'Power Supply Unit', 'PSU', 'LAB-A'),
    ('EQ-SCOPE-001', 'Oscilloscope', 'SCOPE', 'LAB-A'),
    ('EQ-RF-001', 'Spectrum Analyzer', 'SAFETY', 'LAB-B')
) AS v(equipment_code, equipment_name, equipment_type, location)
WHERE NOT EXISTS (
  SELECT 1 FROM equipment e WHERE e.equipment_code = v.equipment_code
);

-- ------------------------------------------------------------
-- EQUIPMENT CALIBRATION
-- ------------------------------------------------------------
INSERT INTO equipment_calibration (
  id,
  equipment_id,
  calibration_date,
  next_calibration_date,
  result,
  created_by
)
SELECT
  gen_nano_id('eqcal'),
  e.id,
  v.calibration_date,
  v.next_calibration_date,
  'PASS',
  'system'
FROM (
  VALUES
    ('EQ-PSU-001', '2024-01-01'::date, '2025-01-01'::date),
    ('EQ-SCOPE-001', '2024-01-02'::date, '2025-01-02'::date)
) AS v(equipment_code, calibration_date, next_calibration_date)
JOIN equipment e ON e.equipment_code = v.equipment_code
WHERE NOT EXISTS (
  SELECT 1
  FROM equipment_calibration ec
  WHERE ec.equipment_id = e.id
    AND ec.calibration_date = v.calibration_date
);

-- ------------------------------------------------------------
-- EQUIPMENT MAINTENANCE
-- ------------------------------------------------------------
INSERT INTO equipment_maintenance (
  id,
  equipment_id,
  maintenance_date,
  maintenance_type,
  remark,
  created_by
)
SELECT
  gen_nano_id('eqmain'),
  e.id,
  '2024-01-10'::date,
  'FAN REPLACEMENT',
  'Unit cleaned',
  'system'
FROM equipment e
WHERE e.equipment_code = 'EQ-RF-001'
  AND NOT EXISTS (
    SELECT 1
    FROM equipment_maintenance em
    WHERE em.equipment_id = e.id
      AND em.maintenance_date = '2024-01-10'::date
      AND em.maintenance_type = 'FAN REPLACEMENT'
  );

-- ------------------------------------------------------------
-- TEST STANDARD
-- ------------------------------------------------------------
INSERT INTO test_standard (
  id,
  standard_code,
  standard_name,
  standard_version,
  standard_category,
  country_code,
  created_by
)
SELECT
  gen_nano_id('test_standard'),
  v.standard_code,
  v.standard_name,
  v.standard_version,
  v.standard_category,
  'IEC',
  'system'
FROM (
  VALUES
    ('IEC 62368-1', 'Safety for AV/ICT Equipment', 'Ed2', 'SAFETY'),
    ('IEC 61000-4-3', 'EMC - Radiated Immunity', 'Ed3', 'EMC')
) AS v(standard_code, standard_name, standard_version, standard_category)
ON CONFLICT (standard_code, standard_version) DO NOTHING;

-- ------------------------------------------------------------
-- TEST ITEM
-- ------------------------------------------------------------
INSERT INTO test_item (
  id,
  standard_id,
  standard_code,
  standard_version,
  clause,
  test_item_name,
  created_by
)
SELECT
  gen_nano_id('test_item'),
  ts.id,
  v.standard_code,
  v.standard_version,
  v.clause,
  v.test_item_name,
  'system'
FROM (
  VALUES
    ('IEC 62368-1', 'Ed2', '5.4.1', 'Thermal Test'),
    ('IEC 62368-1', 'Ed2', '5.7', 'Electrical Strength Test'),
    ('IEC 61000-4-3', 'Ed3', '6.2', 'Radiated Immunity Test')
) AS v(standard_code, standard_version, clause, test_item_name)
JOIN test_standard ts
  ON ts.standard_code = v.standard_code
 AND ts.standard_version = v.standard_version
WHERE NOT EXISTS (
  SELECT 1
  FROM test_item ti
  WHERE ti.standard_id = ts.id
    AND ti.clause = v.clause
    AND ti.test_item_name = v.test_item_name
);

-- ------------------------------------------------------------
-- TEST SUITE
-- ------------------------------------------------------------
INSERT INTO test_suite (
  id,
  project_id,
  sub_project_id,
  test_suite_code,
  standard_id,
  standard_code,
  created_by
)
SELECT
  gen_nano_id('test_suite'),
  p.id,
  sp.id,
  v.test_suite_code,
  ts.id,
  ts.standard_code,
  'system'
FROM (
  VALUES
    ('TS-62368-01', 'PT2401001-1', 'IEC 62368-1', 'Ed2'),
    ('TS-61000-01', 'PT2401001-2', 'IEC 61000-4-3', 'Ed3')
) AS v(test_suite_code, sub_project_code, standard_code, standard_version)
JOIN project p ON p.project_code = 'PT2401001'
JOIN sub_project sp ON sp.sub_project_code = v.sub_project_code
JOIN test_standard ts
  ON ts.standard_code = v.standard_code
 AND ts.standard_version = v.standard_version
WHERE NOT EXISTS (
  SELECT 1 FROM test_suite t WHERE t.test_suite_code = v.test_suite_code
);

-- ------------------------------------------------------------
-- TEST TASK
-- ------------------------------------------------------------
INSERT INTO test_task (
  id,
  test_suite_id,
  test_task_code,
  standard_id,
  standard_code,
  standard_version,
  clause,
  test_item_name,
  test_item_id,
  equipment_used,
  sample_used,
  status_id,
  created_by
)
SELECT
  gen_nano_id('test_task'),
  tsuite.id,
  v.test_task_code,
  tstd.id,
  tstd.standard_code,
  tstd.standard_version,
  v.clause,
  ti.test_item_name,
  ti.id,
  v.equipment_used,
  v.sample_used,
  NULL,
  'system'
FROM (
  VALUES
    (
      'TT-THERMAL-001',
      'TS-62368-01',
      'IEC 62368-1',
      'Ed2',
      '5.4.1',
      '[{"eq":"EQ-PSU-001"}]'::jsonb,
      '[{"sample":"SMP-2401-001"}]'::jsonb
    ),
    (
      'TT-ES-001',
      'TS-62368-01',
      'IEC 62368-1',
      'Ed2',
      '5.7',
      '[{"eq":"EQ-SCOPE-001"}]'::jsonb,
      '[{"sample":"SMP-2401-001"}]'::jsonb
    )
) AS v(test_task_code, test_suite_code, standard_code, standard_version, clause, equipment_used, sample_used)
JOIN test_suite tsuite ON tsuite.test_suite_code = v.test_suite_code
JOIN test_standard tstd
  ON tstd.standard_code = v.standard_code
 AND tstd.standard_version = v.standard_version
JOIN test_item ti
  ON ti.standard_id = tstd.id
 AND ti.clause = v.clause
WHERE NOT EXISTS (
  SELECT 1 FROM test_task tt WHERE tt.test_task_code = v.test_task_code
);

-- ------------------------------------------------------------
-- STATUS TABLES
-- ------------------------------------------------------------
INSERT INTO test_suite_status (id, status_code, status_name, created_by)
SELECT gen_nano_id('test_suite_status'), v.status_code, v.status_name, 'system'
FROM (
  VALUES
    ('pending', 'Pending'),
    ('in_progress', 'In Progress'),
    ('completed', 'Completed')
) AS v(status_code, status_name)
ON CONFLICT (status_code) DO NOTHING;

INSERT INTO test_task_status (id, status_code, status_name, created_by)
SELECT gen_nano_id('test_task_status'), v.status_code, v.status_name, 'system'
FROM (
  VALUES
    ('pending', 'Pending'),
    ('testing', 'Testing'),
    ('completed', 'Completed')
) AS v(status_code, status_name)
ON CONFLICT (status_code) DO NOTHING;

COMMIT;
-- ===== END 070_seed_demo_lab.sql =====

-- ===== BEGIN 070_seed_test_standard.sql =====
-- ============================================================
-- 070_seed_test_standard.sql
-- Standard seed moved into 070_seed_demo_lab.sql
-- ============================================================
-- ===== END 070_seed_test_standard.sql =====

-- ===== BEGIN 071_seed_test_item.sql =====
-- ============================================================
-- 071_seed_test_item.sql
-- Test item seed moved into 070_seed_demo_lab.sql
-- ============================================================
-- ===== END 071_seed_test_item.sql =====

-- ===== BEGIN 071_seed_workflow.sql =====
-- ============================================================
-- 071_seed_workflow.sql
-- Legacy workflow seed retired; use 073_seed_full_demo_workflow.sql
-- ============================================================
-- ===== END 071_seed_workflow.sql =====

-- ===== BEGIN 072_seed_users.sql =====
BEGIN;

-- --------------------------------------------------
-- TENANT USERS
-- --------------------------------------------------
INSERT INTO tenant_user (id, central_user_id, central_user_email, role, status)
SELECT
  gen_nano_id('tenant_user'),
  NULLIF('central_user_20260306_00001', ''),
  'corakwok.ectest@gmail.com',
  'ADMIN',
  'ACTIVE'
WHERE NOT EXISTS (
  SELECT 1
  FROM tenant_user
  WHERE LOWER(central_user_email) = LOWER('corakwok.ectest@gmail.com')
);

-- --------------------------------------------------
-- PERSONAL
-- --------------------------------------------------
INSERT INTO personal (
  id,
  first_name,
  last_name,
  display_name,
  tenant_user_id,
  created_by
)
SELECT
  gen_nano_id('person'),
  'Norton',
  'Yuen',
  'Norton Yuen',
  tu.id,
  'system'
FROM tenant_user tu
WHERE tu.central_user_email = 'corakwok.ectest@gmail.com'
  AND NOT EXISTS (
    SELECT 1 FROM personal WHERE display_name = 'Norton Yuen'
  );

-- --------------------------------------------------
-- SYSTEM IDENTITY / TENANT SETTINGS
-- --------------------------------------------------
INSERT INTO system_identity (id, db_role)
SELECT gen_nano_id('system_identity'), 'tenant'
WHERE NOT EXISTS (
  SELECT 1 FROM system_identity WHERE db_role = 'tenant'
);

INSERT INTO tenant_settings (
  id,
  company_code,
  max_account_no,
  default_timezone,
  default_locale,
  sample_numbering_rule,
  equipment_numbering_rule,
  report_numbering_rule,
  created_at,
  created_by
)
SELECT
  gen_nano_id('tenant_settings'),
  'NHY',
  200,
  'Asia/Taipei',
  'en-US',
  'SMP-{YYYY}{MM}{SEQ:5}',
  'EQP-{YYYY}{SEQ:4}',
  'RPT-{YYYY}{MM}{SEQ:5}',
  now(),
  'system'
WHERE NOT EXISTS (
  SELECT 1 FROM tenant_settings WHERE company_code = 'NHY'
);

-- --------------------------------------------------
-- DEPARTMENTS
-- --------------------------------------------------
INSERT INTO department (id, department_name, status, created_by)
SELECT gen_nano_id('dept'), 'Administration', 'active'::department_status_enum, 'system'
WHERE NOT EXISTS (
  SELECT 1 FROM department WHERE department_name = 'Administration'
);

INSERT INTO department (id, department_name, status, created_by)
SELECT gen_nano_id('dept'), 'Laboratory', 'active'::department_status_enum, 'system'
WHERE NOT EXISTS (
  SELECT 1 FROM department WHERE department_name = 'Laboratory'
);

INSERT INTO personal_department (personal_id, department_id, created_by)
SELECT p.id, d.id, 'system'
FROM personal p
JOIN department d ON d.department_name = 'Administration'
WHERE p.display_name = 'Norton Yuen'
  AND NOT EXISTS (
    SELECT 1
    FROM personal_department pd
    WHERE pd.personal_id = p.id
      AND pd.department_id = d.id
  );

-- --------------------------------------------------
-- PERMISSIONS
-- --------------------------------------------------
INSERT INTO permission (id, permission_code, permission_name, category, created_by)
SELECT
  gen_nano_id('permission'),
  v.permission_code,
  v.permission_name,
  v.category::permission_category_enum,
  'system'
FROM (
  VALUES
    ('CORE_LOGIN', 'Login system', 'core'),
    ('CORE_USER_MANAGE', 'Manage users', 'core'),
    ('LIMS_SAMPLE', 'Manage samples', 'sample'),
    ('LIMS_REPORT', 'Issue reports', 'document'),
    ('LIMS_EQUIPMENT', 'Manage equipment', 'equipment'),
    ('ADMIN_ROLES', 'Manage roles', 'admin')
) AS v(permission_code, permission_name, category)
WHERE NOT EXISTS (
  SELECT 1 FROM permission p WHERE p.permission_code = v.permission_code
);

-- --------------------------------------------------
-- ROLES
-- --------------------------------------------------
INSERT INTO role (id, role_name, role_type, created_by)
SELECT gen_nano_id('role'), v.role_name, 'system'::role_type_enum, 'system'
FROM (
  VALUES
    ('Tenant Admin'),
    ('Project Manager'),
    ('Customer Service Officer'),
    ('Engineer'),
    ('Reviewer')
) AS v(role_name)
WHERE NOT EXISTS (
  SELECT 1 FROM role r WHERE r.role_name = v.role_name
);

-- --------------------------------------------------
-- ROLE ↔ PERMISSION
-- --------------------------------------------------
INSERT INTO role_permission (id, role_id, permission_id, created_by)
SELECT gen_nano_id('role_permission'), r.id, p.id, 'system'
FROM (
  VALUES
    ('Tenant Admin', 'CORE_LOGIN'),
    ('Tenant Admin', 'CORE_USER_MANAGE'),
    ('Tenant Admin', 'ADMIN_ROLES'),
    ('Tenant Admin', 'LIMS_SAMPLE'),
    ('Tenant Admin', 'LIMS_REPORT'),
    ('Tenant Admin', 'LIMS_EQUIPMENT'),
    ('Engineer', 'LIMS_SAMPLE'),
    ('Engineer', 'LIMS_EQUIPMENT')
) AS m(role_name, permission_code)
JOIN role r ON r.role_name = m.role_name
JOIN permission p ON p.permission_code = m.permission_code
WHERE NOT EXISTS (
  SELECT 1
  FROM role_permission rp
  WHERE rp.role_id = r.id
    AND rp.permission_id = p.id
);

-- --------------------------------------------------
-- USER ↔ ROLE
-- --------------------------------------------------
INSERT INTO user_role (id, personal_id, role_id, created_by)
SELECT gen_nano_id('user_role'), p.id, r.id, 'system'
FROM (
  VALUES
    ('Norton Yuen', 'Tenant Admin')
) AS m(display_name, role_name)
JOIN personal p ON p.display_name = m.display_name
JOIN role r ON r.role_name = m.role_name
WHERE NOT EXISTS (
  SELECT 1
  FROM user_role ur
  WHERE ur.personal_id = p.id
    AND ur.role_id = r.id
);

-- --------------------------------------------------
-- SHIFT / LEAVE TYPES
-- --------------------------------------------------
INSERT INTO shift (
  id,
  shift_code,
  name,
  start_time,
  end_time,
  timezone,
  is_default,
  created_by
)
SELECT
  gen_nano_id('shift'),
  'DAY',
  'Day Shift',
  '08:00:00'::TIME,
  '17:00:00'::TIME,
  'Asia/Taipei',
  TRUE,
  'system'
WHERE NOT EXISTS (
  SELECT 1 FROM shift WHERE shift_code = 'DAY'
);

INSERT INTO leave_type (id, leave_type_name, status, created_by)
SELECT
  gen_nano_id('leave_type'),
  v.leave_type_name,
  'active'::leave_type_status_enum,
  'system'
FROM (
  VALUES
    ('Annual Leave'),
    ('Sick Leave'),
    ('Unpaid Leave'),
    ('Maternity Leave'),
    ('Paternity Leave'),
    ('Compassionate Leave'),
    ('Bereavement Leave'),
    ('Study Leave'),
    ('Public Holiday'),
    ('Work From Home'),
    ('Marriage Leave'),
    ('Others')
) AS v(leave_type_name)
WHERE NOT EXISTS (
  SELECT 1 FROM leave_type lt WHERE lt.leave_type_name = v.leave_type_name
);

COMMIT;
-- ===== END 072_seed_users.sql =====

-- ===== BEGIN 073_seed_full_demo_workflow.sql =====
/* =====================================================
 * 073_seed_full_demo_workflow.sql
 * Canonical demo workflow seed for tenant_a-aligned schema
 * ===================================================== */

BEGIN;

-- ---------------------------------------------------
-- BUSINESS OBJECT REGISTRY
-- ---------------------------------------------------
WITH source_objects AS (
  SELECT 'project_request_form'::text AS object_type, 'project_request_form'::text AS table_name, prf.id AS record_id
  FROM project_request_form prf
  WHERE prf.prf_code = 'PRF-2401-001'

  UNION ALL

  SELECT 'project', 'project', p.id
  FROM project p
  WHERE p.project_code = 'PT2401001'

  UNION ALL

  SELECT 'sub_project', 'sub_project', sp.id
  FROM sub_project sp
  WHERE sp.sub_project_code = 'PT2401001-1'

  UNION ALL

  SELECT 'sample', 'sample', s.id
  FROM sample s
  WHERE s.sample_code = 'SMP-2401-001'

  UNION ALL

  SELECT 'test_task', 'test_task', tt.id
  FROM test_task tt
  WHERE tt.test_task_code = 'TT-THERMAL-001'
)
INSERT INTO business_object (id, object_type, table_name, record_id, created_by)
SELECT
  gen_nano_id('business_object'),
  so.object_type,
  so.table_name,
  so.record_id,
  'system'
FROM source_objects so
WHERE NOT EXISTS (
  SELECT 1
  FROM business_object bo
  WHERE bo.object_type = so.object_type
    AND bo.record_id = so.record_id
);

-- ---------------------------------------------------
-- WORKFLOW DEFINITIONS
-- ---------------------------------------------------
INSERT INTO workflow_def (id, workflow_name, description, created_by)
SELECT gen_nano_id('workflow_def'), v.workflow_name, v.description, 'system'
FROM (
  VALUES
    ('PRF_WORKFLOW', 'PRF approval lifecycle'),
    ('PROJECT_WORKFLOW', 'Project lifecycle'),
    ('SUB_PROJECT_WORKFLOW', 'Sub-project lifecycle'),
    ('SAMPLE_WORKFLOW', 'Sample lifecycle'),
    ('TEST_TASK_WORKFLOW', 'Test execution lifecycle')
) AS v(workflow_name, description)
WHERE NOT EXISTS (
  SELECT 1 FROM workflow_def wd WHERE wd.workflow_name = v.workflow_name
);

-- ---------------------------------------------------
-- WORKFLOW STEP DEFINITIONS
-- ---------------------------------------------------
INSERT INTO workflow_step_def (id, workflow_def_id, step_name, approval_mode, step_order, created_by)
SELECT
  gen_nano_id('workflow_step_def'),
  wd.id,
  v.step_name,
  'single',
  v.step_order,
  'system'
FROM (
  VALUES
    ('PRF_WORKFLOW', 'Submit PRF', 1),
    ('PRF_WORKFLOW', 'Review', 2),
    ('PRF_WORKFLOW', 'Approve', 3),
    ('PROJECT_WORKFLOW', 'Initiation', 1),
    ('PROJECT_WORKFLOW', 'Execution', 2),
    ('PROJECT_WORKFLOW', 'Closure', 3),
    ('SUB_PROJECT_WORKFLOW', 'Setup', 1),
    ('SUB_PROJECT_WORKFLOW', 'Work', 2),
    ('SUB_PROJECT_WORKFLOW', 'Complete', 3),
    ('SAMPLE_WORKFLOW', 'Receive', 1),
    ('SAMPLE_WORKFLOW', 'Test', 2),
    ('SAMPLE_WORKFLOW', 'Store / Dispose', 3),
    ('TEST_TASK_WORKFLOW', 'Assign', 1),
    ('TEST_TASK_WORKFLOW', 'Execute', 2),
    ('TEST_TASK_WORKFLOW', 'Review', 3)
) AS v(workflow_name, step_name, step_order)
JOIN workflow_def wd ON wd.workflow_name = v.workflow_name
WHERE NOT EXISTS (
  SELECT 1
  FROM workflow_step_def wsd
  WHERE wsd.workflow_def_id = wd.id
    AND wsd.step_order = v.step_order
);

-- ---------------------------------------------------
-- WORKFLOW INSTANCES
-- ---------------------------------------------------
WITH domain_objects AS (
  SELECT 'project_request_form'::text AS object_type, prf.id AS record_id
  FROM project_request_form prf
  WHERE prf.prf_code = 'PRF-2401-001'

  UNION ALL

  SELECT 'project', p.id
  FROM project p
  WHERE p.project_code = 'PT2401001'

  UNION ALL

  SELECT 'sub_project', sp.id
  FROM sub_project sp
  WHERE sp.sub_project_code = 'PT2401001-1'

  UNION ALL

  SELECT 'sample', s.id
  FROM sample s
  WHERE s.sample_code = 'SMP-2401-001'

  UNION ALL

  SELECT 'test_task', tt.id
  FROM test_task tt
  WHERE tt.test_task_code = 'TT-THERMAL-001'
)
INSERT INTO workflow_instance (
  id,
  workflow_def_id,
  business_object_id,
  owner_personal_id,
  instance_code,
  instance_name,
  initiator_account_id,
  current_step_id,
  status,
  created_by
)
SELECT
  gen_nano_id('workflow_instance'),
  wd.id,
  bo.id,
  p.id,
  v.instance_code,
  v.instance_name,
  tu.id,
  wsd.id,
  'in_progress',
  'system'
FROM (
  VALUES
    ('PRF_WORKFLOW', 'project_request_form', 'WF-PROJECT_REQUEST_FORM-001', 'project_request_form demo workflow'),
    ('PROJECT_WORKFLOW', 'project', 'WF-PROJECT-001', 'project demo workflow'),
    ('SUB_PROJECT_WORKFLOW', 'sub_project', 'WF-SUB_PROJECT-001', 'sub_project demo workflow'),
    ('SAMPLE_WORKFLOW', 'sample', 'WF-SAMPLE-001', 'sample demo workflow'),
    ('TEST_TASK_WORKFLOW', 'test_task', 'WF-TEST_TASK-001', 'test_task demo workflow')
) AS v(workflow_name, object_type, instance_code, instance_name)
JOIN workflow_def wd ON wd.workflow_name = v.workflow_name
JOIN workflow_step_def wsd
  ON wsd.workflow_def_id = wd.id
 AND wsd.step_order = 1
JOIN domain_objects dobj ON dobj.object_type = v.object_type
JOIN business_object bo
  ON bo.object_type = dobj.object_type
 AND bo.record_id = dobj.record_id
JOIN tenant_user tu ON tu.central_user_email = 'corakwok.ectest@gmail.com'
JOIN personal p ON p.tenant_user_id = tu.id
WHERE NOT EXISTS (
  SELECT 1
  FROM workflow_instance wi
  WHERE wi.instance_code = v.instance_code
);

-- ---------------------------------------------------
-- INITIAL STEP INSTANCES
-- ---------------------------------------------------
INSERT INTO workflow_step_instance (
  id,
  workflow_instance_id,
  workflow_step_def_id,
  status,
  created_by
)
SELECT
  gen_nano_id('workflow_step_instance'),
  wi.id,
  wsd.id,
  'in_progress',
  'system'
FROM workflow_instance wi
JOIN workflow_def wd ON wd.id = wi.workflow_def_id
JOIN workflow_step_def wsd
  ON wsd.workflow_def_id = wd.id
 AND wsd.step_order = 1
WHERE wi.instance_code IN (
  'WF-PROJECT_REQUEST_FORM-001',
  'WF-PROJECT-001',
  'WF-SUB_PROJECT-001',
  'WF-SAMPLE-001',
  'WF-TEST_TASK-001'
)
  AND NOT EXISTS (
    SELECT 1
    FROM workflow_step_instance wsi
    WHERE wsi.workflow_instance_id = wi.id
      AND wsi.workflow_step_def_id = wsd.id
  );

-- ---------------------------------------------------
-- WORKFLOW TASK DEFINITIONS
-- ---------------------------------------------------
INSERT INTO workflow_task_def (
  id,
  workflow_step_def_id,
  task_name,
  assignee_type,
  assignee_role,
  is_mandatory,
  metadata,
  created_by
)
SELECT
  gen_nano_id('workflow_task_def'),
  wsd.id,
  v.task_name,
  'role',
  v.assignee_role,
  TRUE,
  '{}'::jsonb,
  'system'
FROM (
  VALUES
    ('PRF_WORKFLOW', 1, 'Draft Review - Reviewer', 'reviewer'),
    ('PRF_WORKFLOW', 2, 'Technical Review - Technical Manager', 'technical_manager'),
    ('PRF_WORKFLOW', 3, 'Final Approval - Lab Director', 'lab_director')
 ) AS v(workflow_name, step_order, task_name, assignee_role)
JOIN workflow_def wd ON wd.workflow_name = v.workflow_name
JOIN workflow_step_def wsd
  ON wsd.workflow_def_id = wd.id
 AND wsd.step_order = v.step_order
WHERE NOT EXISTS (
  SELECT 1
  FROM workflow_task_def wtd
  WHERE wtd.workflow_step_def_id = wsd.id
    AND wtd.task_name = v.task_name
);

COMMIT;
-- ===== END 073_seed_full_demo_workflow.sql =====
