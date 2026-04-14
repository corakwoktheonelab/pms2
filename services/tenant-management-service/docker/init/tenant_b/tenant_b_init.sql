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
-- WORKFLOW ENUMS — FINAL VERSION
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
    VALUES (tbl,  seq_val);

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



-- =====================================================================
-- END OF FILE

-- =====================================================================
-- 010 BASE SCHEMA (CORRECTED VERSION)
-- Pyramid PMS-LIMS2 Tenant Template
-- =====================================================================
DROP TABLE IF EXISTS tenant_user;
CREATE TABLE tenant_user (
  id              VARCHAR(50) PRIMARY KEY DEFAULT gen_nano_id('tenant_user'),
  central_user_id VARCHAR(50) NOT NULL UNIQUE,
  role            VARCHAR(50) NOT NULL,
  status          VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',

  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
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
  enabled_modules jsonb NOT NULL DEFAULT '[]'::jsonb,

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
-- 020 CORE PMS TABLES (CORRECTED)
-- =====================================================================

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
  id VARCHAR(100) PRIMARY KEY
     DEFAULT gen_nano_id('workflow_instance'),

  -- Workflow definition
  workflow_def_id       VARCHAR(100) NOT NULL,

  -- Business object being processed (project, subproject, sample, etc.)
  business_object_id    VARCHAR(100),

  owner_personal_id     VARCHAR(100),

  -- Human friendly identifiers
  instance_code         TEXT UNIQUE NOT NULL,
  instance_name         TEXT NOT NULL,

  -- Initiator & current step
  initiator_account_id  VARCHAR(100),
  current_step_id       VARCHAR(100),

  -- Execution state
  status                workflow_instance_status_enum NOT NULL DEFAULT 'in_progress',
  started_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at          TIMESTAMPTZ,
  
  metadata              JSONB NOT NULL DEFAULT '{}'::jsonb,

  -- Audit (Option B)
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
  id VARCHAR(100) PRIMARY KEY
    DEFAULT gen_nano_id('workflow_step_instance'),

  workflow_instance_id   VARCHAR(100) NOT NULL,
  workflow_step_def_id   VARCHAR(100) NOT NULL,

  status                 workflow_step_status_enum NOT NULL DEFAULT 'pending',
  started_at             TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at           TIMESTAMPTZ,

  metadata               JSONB NOT NULL DEFAULT '{}'::jsonb,

  created_by             VARCHAR(100),
  created_at             TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by             VARCHAR(100),
  updated_at             TIMESTAMPTZ NOT NULL DEFAULT now(),
  is_deleted             BOOLEAN NOT NULL DEFAULT FALSE,
  deleted_at             TIMESTAMPTZ,
  deleted_by             VARCHAR(100)
);



-----------------------------------------------------
-- WORKFLOW TASK
-----------------------------------------------------
DROP TABLE IF EXISTS workflow_task;

DROP TABLE IF EXISTS workflow_task;

CREATE TABLE workflow_task (
  id VARCHAR(100) PRIMARY KEY
     DEFAULT gen_nano_id('workflow_task'),

  workflow_step_instance_id VARCHAR(100) NOT NULL,
  workflow_task_def_id      VARCHAR(100),

  task_name                 TEXT,
  assignee_account_id       VARCHAR(100),
  assignee_personal_id      VARCHAR(100),

  status                    workflow_task_status_enum NOT NULL DEFAULT 'pending',
  started_at                TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at              TIMESTAMPTZ,
  decision                  TEXT,
  decision_at               TIMESTAMPTZ,
  comments                  TEXT,

  metadata                  JSONB NOT NULL DEFAULT '{}'::jsonb,

  created_by                VARCHAR(100),
  created_at                TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by                VARCHAR(100),
  updated_at                TIMESTAMPTZ NOT NULL DEFAULT now(),
  is_deleted                BOOLEAN NOT NULL DEFAULT FALSE,
  deleted_at                TIMESTAMPTZ,
  deleted_by                VARCHAR(100)
);

-----------------------------------------------------
-- WORKFLOW TASK DEFINITION (CONFIGURABLE TASKS)
-----------------------------------------------------
CREATE TABLE workflow_task_def (
  id                  VARCHAR(100) PRIMARY KEY
                        DEFAULT gen_nano_id('workflow_task_def'),

  workflow_step_def_id VARCHAR(100) NOT NULL,

  task_name            TEXT NOT NULL,

  -- assignment rules
  assignee_role        TEXT,
  assignee_type        TEXT,   -- role / user / group / dynamic

  -- decision behavior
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


-- =====================================================================
-- 021 CORE + BASE CONSTRAINTS (Enterprise PMS-LIMS2 Tenant Template)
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


-- ---------------------------------------------------
-- END OF FILE
-- ---------------------------------------------------

-- =====================================================================
-- 030 LIMS PROJECT TABLES (REGENERATED, CLEAN, PMS-LIMS2 COMPLIANT)
-- =====================================================================

-- ###########################################################
-- PROJECT REQUEST FORM (PRF)
-- ###########################################################
DROP TABLE IF EXISTS project_request_form;

CREATE TABLE project_request_form (
  id VARCHAR(100) PRIMARY KEY
    DEFAULT gen_nano_id('prf'),

  prf_code TEXT,

  -- Basic customer & product fields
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

  -- B60x structured JSON blocks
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

  -- PRF documents (Option C structure)
  prf_documents JSONB DEFAULT '[]'::jsonb,

  -- Audit
  created_by VARCHAR(100),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by VARCHAR(100),
  updated_at TIMESTAMPTZ,

  -- Soft delete
  isDeleted Boolean DEFAULT FALSE,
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
  id VARCHAR(100) PRIMARY KEY
    DEFAULT gen_nano_id('project'),

  project_code   TEXT,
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

  -- Structured info copied from PRF
  product_info JSONB,
  wireless_features JSONB,
  antenna_features JSONB,
  band_features JSONB,
  safety_features JSONB,

  -- Audit
  created_by VARCHAR(100),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by VARCHAR(100),
  updated_at TIMESTAMPTZ,

  -- Soft delete
  isDeleted Boolean DEFAULT FALSE,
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
  id VARCHAR(100) PRIMARY KEY
    DEFAULT gen_nano_id('sub_project'),

  sub_project_code TEXT NOT NULL, 
  project_id VARCHAR(100) NOT NULL,

  start_date DATE DEFAULT CURRENT_DATE,
  end_date DATE,
  target_completion_date DATE,

  sub_project_title TEXT,
  remarks TEXT,

  sub_project_manager_id VARCHAR(100),
  sub_project_coordinator_id VARCHAR(100),

  -- Country / Service
  country TEXT,
  region TEXT,
  service_code TEXT,
  service_item_code TEXT,
  item_name TEXT,

  -- structured info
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

  -- Soft-delete
  isDeleted Boolean DEFAULT FALSE,
  deleted_at TIMESTAMPTZ,
  deleted_by VARCHAR(100),

  -- Audit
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
  id VARCHAR(100) PRIMARY KEY
    DEFAULT gen_nano_id('document'),

  document_code TEXT,
  document_name TEXT,
  business_object_id VARCHAR(100),

  document_status document_status_enum DEFAULT 'draft',

  -- Soft delete
  isDeleted Boolean DEFAULT FALSE,
  deleted_at TIMESTAMPTZ,
  deleted_by VARCHAR(100),

  -- Audit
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
  id VARCHAR(100) PRIMARY KEY
    DEFAULT gen_nano_id('subproj_doc_req'),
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

  -- Soft-delete
  isDeleted Boolean DEFAULT FALSE,
  deleted_at TIMESTAMPTZ,
  deleted_by VARCHAR(100),

  -- Audit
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
  id VARCHAR(100) PRIMARY KEY
    DEFAULT gen_nano_id('sample'),

  sample_code TEXT NOT NULL,
  sample_type TEXT,
  sample_status sample_status_enum DEFAULT 'draft',
  model_number TEXT,
  sample_description TEXT,
  country TEXT,
  photo_key TEXT,

  project_id VARCHAR(100),
  sub_project_id VARCHAR(100),

  -- Soft-delete
  isDeleted Boolean DEFAULT FALSE,
  deleted_at TIMESTAMPTZ,
  deleted_by VARCHAR(100),

  -- Audit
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
  id VARCHAR(100) PRIMARY KEY
    DEFAULT gen_nano_id('sample_event'),

  sample_id VARCHAR(100) NOT NULL,
  event_type TEXT NOT NULL,
  event_detail JSONB,

  event_time TIMESTAMPTZ NOT NULL DEFAULT now(),
  performed_by VARCHAR(100),

  -- Hard delete
  created_by VARCHAR(100),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_sample_event_sample ON sample_event(sample_id);


-- ###########################################################
-- 031 LIMS PROJECT CONSTRAINTS (Corrected)
-- ###########################################################

-- ============================================================
-- PROJECT
-- ============================================================

ALTER TABLE project
  
  ADD CONSTRAINT fk_project_manager
    FOREIGN KEY (project_manager_id) REFERENCES personal(id) ON DELETE SET NULL,
  ADD CONSTRAINT fk_project_coordinator
    FOREIGN KEY (project_coordinator_id) REFERENCES personal(id) ON DELETE SET NULL,

  ADD CONSTRAINT fk_project_status
    FOREIGN KEY (status_id) REFERENCES project_status(id) 
    ON DELETE SET NULL,

  ADD CONSTRAINT fk_project_prf
    FOREIGN KEY (prf_id) REFERENCES project_request_form(id) 
    ON DELETE SET NULL;

-- ============================================================
-- PRF
-- ============================================================

ALTER TABLE project_request_form
  
  ADD CONSTRAINT fk_prf_status
    FOREIGN KEY (status_id) REFERENCES prf_status(id) 
    ON DELETE SET NULL,
  ADD CONSTRAINT fk_prf_sales
    FOREIGN KEY (sales_id) REFERENCES personal(id) 
    ON DELETE SET NULL;

-- ============================================================
-- SUB-PROJECT
-- ============================================================

ALTER TABLE sub_project
  ADD CONSTRAINT fk_sub_project_project
    FOREIGN KEY (project_id) REFERENCES project(id) 
    ON DELETE RESTRICT,

  ADD CONSTRAINT fk_sub_project_status
    FOREIGN KEY (status_id) REFERENCES sub_project_status(id) 
    ON DELETE SET NULL;

-- ============================================================
-- SUB-PROJECT DOCUMENT REQUIREMENTS
-- ============================================================

ALTER TABLE sub_project_document_requirement
  ADD CONSTRAINT fk_sub_project_docreq_sub_project
    FOREIGN KEY (sub_project_id) REFERENCES sub_project(id) 
    ON DELETE CASCADE;
   

-- ============================================================
-- SAMPLE
-- ============================================================

ALTER TABLE sample
  ADD CONSTRAINT fk_sample_project
    FOREIGN KEY (project_id) REFERENCES project(id)
    ON UPDATE CASCADE ON DELETE SET NULL,

  ADD CONSTRAINT fk_sample_sub_project
    FOREIGN KEY (sub_project_id) REFERENCES sub_project(id)
    ON UPDATE CASCADE ON DELETE SET NULL;

  

-- ============================================================
-- SAMPLE EVENT
-- ============================================================

ALTER TABLE sample_event
  ADD CONSTRAINT fk_sample_event_sample
    FOREIGN KEY (sample_id) REFERENCES sample(id)
    ON DELETE CASCADE;                     -- Hard delete allowed

 
    

-- ###########################################################
-- EQUIPMENT
-- ###########################################################
DROP TABLE IF EXISTS equipment;

CREATE TABLE equipment (
  id VARCHAR(100) PRIMARY KEY
    DEFAULT gen_nano_id('equipment'),

  equipment_code TEXT NOT NULL,                 -- EQ-2024-00001
  equipment_name TEXT NOT NULL,
  equipment_type TEXT,
  serial_number TEXT,
  location TEXT,

  equipment_status equipment_status_enum DEFAULT 'active',

  -- Custodian
  manager_personal_id VARCHAR(100),

  -- Numbering tracking
  calibration_required BOOLEAN DEFAULT FALSE,
  calibration_interval_days INTEGER,

  -- Soft-delete
  isDeleted Boolean DEFAULT FALSE,
  deleted_at TIMESTAMPTZ,
  deleted_by VARCHAR(100),

  -- Audit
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
  id VARCHAR(100) PRIMARY KEY
    DEFAULT gen_nano_id('equip_cal'),

  equipment_id VARCHAR(100) NOT NULL,
  calibration_date DATE NOT NULL,
  next_calibration_date DATE,
  calibration_doc_id VARCHAR(100),
  result TEXT,

  -- Soft-delete
  isDeleted Boolean DEFAULT FALSE,
  deleted_at TIMESTAMPTZ,
  deleted_by VARCHAR(100),

  -- Audit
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
  id VARCHAR(100) PRIMARY KEY
    DEFAULT gen_nano_id('equip_maint'),

  equipment_id VARCHAR(100) NOT NULL,
  maintenance_date DATE NOT NULL,
  maintenance_type TEXT,
  remark TEXT,

  -- Soft-delete
  isDeleted Boolean DEFAULT FALSE,
  deleted_at TIMESTAMPTZ,
  deleted_by VARCHAR(100),

  -- Audit
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by VARCHAR(100),
  updated_by VARCHAR(100)
);

CREATE INDEX idx_maint_equipment ON equipment_maintenance(equipment_id);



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

  

-- =====================================================================
-- 034 LIMS TEST TABLES (REGENERATED, CLEAN, PMS-LIMS2 COMPLIANT)
-- =====================================================================

-- ---------------------------------------------------
-- TEST STANDARD
-- ---------------------------------------------------
DROP TABLE IF EXISTS test_standard;

CREATE TABLE test_standard (
  id VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('test_standard'),

  -- Core identification
  service_code TEXT,
  standard_code TEXT NOT NULL,
  sd_code TEXT,
  standard_name TEXT NOT NULL,
  standard_version TEXT,
  standard_year TEXT,

  -- Classification
  standard_category TEXT,
  standard_field TEXT,

  -- Description
  remark TEXT,
  status TEXT,

  -- File meta
  file_size TEXT,
  document_key TEXT,
  file_type TEXT,
  file_name TEXT,

  -- Metadata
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

  -- Soft-delete
  isDeleted Boolean DEFAULT FALSE,
  deleted_at TIMESTAMPTZ,
  deleted_by VARCHAR(100),

  -- Audit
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

  -- Soft-delete
  isDeleted Boolean DEFAULT FALSE,
  deleted_at TIMESTAMPTZ,
  deleted_by VARCHAR(100),

  -- Audit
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

  -- Business keys (NOT FK)
  project_id TEXT,
  sub_project_id VARCHAR(100),

  test_suite_code TEXT,

  standard_id VARCHAR(100),
  standard_code TEXT,
  standard_version TEXT,
  standard_year TEXT,

  document_key TEXT,
  test_tasks JSONB,

  -- Soft-delete
  isDeleted Boolean DEFAULT FALSE,
  deleted_at TIMESTAMPTZ,
  deleted_by VARCHAR(100),

  -- Audit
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

  -- Business keys (NOT FK)
 -- project_id VARCHAR(100),
 -- sub_project_id VARCHAR(100),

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

  -- Soft-delete
  isDeleted Boolean DEFAULT FALSE,
  deleted_at TIMESTAMPTZ,
  deleted_by VARCHAR(100),

  -- Audit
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

  -- business key
  sub_project_id TEXT NOT NULL,

  category TEXT,
  status TEXT,
  comment TEXT,

  deadline TIMESTAMPTZ,
  review_date TIMESTAMPTZ,

  responsible_person VARCHAR(100),
  reviewer VARCHAR(100),

  document_key TEXT,

  -- Soft-delete
  isDeleted Boolean DEFAULT FALSE,
  deleted_at TIMESTAMPTZ,
  deleted_by VARCHAR(100),

  -- Audit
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

  -- business keys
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

  -- Soft-delete
  isDeleted Boolean DEFAULT FALSE,
  deleted_at TIMESTAMPTZ,
  deleted_by VARCHAR(100),

  -- Audit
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

  -- Soft-delete
  isDeleted Boolean DEFAULT FALSE,
  deleted_at TIMESTAMPTZ,
  deleted_by VARCHAR(100),

  -- Audit
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by VARCHAR(100),
  updated_by VARCHAR(100)
);

CREATE UNIQUE INDEX uq_test_task_status_code ON test_task_status(status_code);
-- ---------------------------
-- END OF FILE
-- ---------------------------


-- 2. 加 FK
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

-- =====================================================================
-- 040_triggers.sql  (SAFE, CATEGORY-AWARE)
-- PMS2.0 / LIMS2.0
-- =====================================================================
-- This file defines THREE triggers:
--   1. trg_set_audit_user      → for INSERT/UPDATE (all audit tables)
--   2. trg_set_deleted_flags   → for soft-delete tables ONLY
--   3. trg_insert_audit_log    → for full audit tables ONLY
--
-- Trigger attachment is done separately in 041_trigger_attach.sql
-- =====================================================================
-- =====================================================================
-- HELPER: check if table has a column
-- =====================================================================
CREATE OR REPLACE FUNCTION column_exists(tbl TEXT, col TEXT)
RETURNS BOOLEAN LANGUAGE plpgsql AS $$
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
-- Applies to: Category 1 + Category 2 audit tables
-- Not applied to: system tables
-- =====================================================================

CREATE OR REPLACE FUNCTION trg_set_audit_user()
RETURNS TRIGGER
LANGUAGE plpgsql AS $$
BEGIN
  ----------------------------------------------------------------------
  -- INSERT: created_by / created_at
  ----------------------------------------------------------------------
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


  ----------------------------------------------------------------------
  -- UPDATE: updated_by / updated_at
  ----------------------------------------------------------------------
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
-- 2. SAFE SOFT-DELETE TRIGGER (Category 1 only)
-- Applies ONLY if deleted_at exists
-- =====================================================================

CREATE OR REPLACE FUNCTION trg_set_deleted_flags()
RETURNS TRIGGER
LANGUAGE plpgsql AS $$
BEGIN
  -- If table does not support soft delete → do nothing
  IF NOT column_exists(TG_TABLE_NAME, 'deleted_at') THEN
    RETURN NEW;
  END IF;

  -- Soft delete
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
-- 3. SAFE AUDIT LOG TRIGGER (Category 1 only)
-- This trigger writes into tenant_audit_logs AFTER INSERT/UPDATE/DELETE
-- =====================================================================

CREATE OR REPLACE FUNCTION trg_insert_audit_log()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  act audit_log_action_enum;
  rec_id TEXT;
BEGIN
  ----------------------------------------------------------------------
  -- Determine action
  ----------------------------------------------------------------------
  IF TG_OP = 'INSERT' THEN
    act := 'create';
  ELSIF TG_OP = 'UPDATE' THEN
    act := 'update';
  ELSIF TG_OP = 'DELETE' THEN
    act := 'delete';
  ELSE
    act := 'system';
  END IF;

  ----------------------------------------------------------------------
  -- Determine record id (safe)
  ----------------------------------------------------------------------
  BEGIN
    rec_id := COALESCE(NEW.id, OLD.id);
  EXCEPTION WHEN undefined_column THEN
    RETURN NULL;
  END;

  ----------------------------------------------------------------------
  -- Insert audit log
  ----------------------------------------------------------------------
  
  INSERT INTO tenant_audit_logs (
    id, action, table_name, record_id,
    old_data, new_data,
    ip_address, user_agent,
    description, performed_by, performed_at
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
    -- Swallow all exceptions to avoid breaking main transaction
    RETURN NULL;
  


  ----------------------------------------------------------------------
  -- Skip system tables AND hard-delete tables
  ----------------------------------------------------------------------
  BEGIN
  IF TG_TABLE_NAME IN (
      'id_sequence_tracker',
      'tenant_audit_logs',
      'workflow_action_log',
      'tenant_schema_migration'
  ) THEN
    RETURN NULL;
  END IF;
  END;
  ----------------------------------------------------------------------
  -- If table lacks deleted_at → this is a hard-delete table → skip
  ----------------------------------------------------------------------
  -- Only soft-delete tables (must have deleted_at)
  IF NOT column_exists(TG_TABLE_NAME, 'deleted_at') THEN
    RETURN NULL;
  END IF;




  ----------------------------------------------------------------------
  -- Identify action
  ----------------------------------------------------------------------
  -- Determine action
  IF TG_OP = 'INSERT' THEN
    act := 'create';
  ELSIF TG_OP = 'UPDATE' THEN
    act := 'update';
  ELSIF TG_OP = 'DELETE' THEN
    act := 'delete';
  ELSE
    act := 'system';
  END IF;

  ----------------------------------------------------------------------
  -- Determine record ID (skip if table has no id)
  ----------------------------------------------------------------------
  -- Determine record id
  BEGIN
    rec_id := COALESCE(NEW.id, OLD.id);
  EXCEPTION WHEN undefined_column THEN
    RETURN NULL;
  END;


  

  ----------------------------------------------------------------------
  -- Insert audit log entry
  ----------------------------------------------------------------------
 INSERT INTO tenant_audit_logs (
    id, action, table_name, record_id,
    old_data, new_data,
    ip_address, user_agent,
    description, performed_by, performed_at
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
END;
$$;
-- =====================================================================
-- END OF 040_triggers.sql
-- =====================================================================
-- =====================================================================
-- 041_trigger_attach.sql
-- Attach triggers to tenant schema tables (public)
-- Depends on functions created in 040_triggers.sql:
--   - column_exists(tbl, col)
--   - trg_set_audit_user()
--   - trg_set_deleted_flags()
--   - trg_insert_audit_log()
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

    --------------------------------------------------------------------
    -- (A) Attach trg_set_audit_user
    -- Apply to tables that have created_at OR updated_at OR created_by OR updated_by
    --------------------------------------------------------------------
IF column_exists(r.table_name, 'created_at')
       OR column_exists(r.table_name, 'updated_at')
    THEN
      EXECUTE format(
        'CREATE TRIGGER trg_set_audit_user
         BEFORE INSERT OR UPDATE ON %I
         FOR EACH ROW
         EXECUTE FUNCTION trg_set_audit_user()',
        r.table_name
      );
    END IF;

    --------------------------------------------------------------------
    -- (B) Attach trg_set_deleted_flags
    -- Apply to tables that have deleted_at (soft-delete capable)
    --------------------------------------------------------------------
IF column_exists(r.table_name, 'deleted_at') THEN
      EXECUTE format(
        'CREATE TRIGGER trg_set_deleted_flags
         BEFORE UPDATE ON %I
         FOR EACH ROW
         EXECUTE FUNCTION trg_set_deleted_flags()',
        r.table_name
      );
    END IF;

    --------------------------------------------------------------------
    -- (C) Attach trg_insert_audit_log
    -- Apply only to "Category 1 full-audit tables":
    --   - Must have deleted_at (soft delete enabled)
    --   - Exclude system/internal tables to avoid recursion & noise
    --------------------------------------------------------------------
    IF column_exists(r.table_name, 'deleted_at')
       AND r.table_name NOT IN (
         'tenant_audit_logs',
         'id_sequence_tracker',
         'workflow_action_log',
         'tenant_schema_migration'
       )
    THEN
      EXECUTE format(
        'CREATE TRIGGER trg_insert_audit_log
         AFTER INSERT OR UPDATE OR DELETE ON %I
         FOR EACH ROW
         EXECUTE FUNCTION trg_insert_audit_log()',
        r.table_name
      );
    END IF;

  END LOOP;
END $$;

-- =====================================================================
-- END OF 041_trigger_attach.sql
-- =====================================================================


-- ============================================================
-- SYSTEM BOOTSTRAP ACCOUNT
-- ============================================================
WITH sys AS (
  INSERT INTO personal (id, first_name, last_name, status)
  VALUES (
    gen_nano_id('personal'),
    'EC',
    'Admin',
    'active'
  )
  ON CONFLICT DO NOTHING
  RETURNING id
)SELECT id FROM sys;

-- ============================================================
-- PERSONAL (Demo Users)
-- ============================================================
WITH p AS (
  INSERT INTO personal (
    id,
    first_name,
    last_name,
    display_name,
    created_by
  ) VALUES (
    gen_nano_id('personal'),
    'System',
    'Admin',
    'System Admin',
    'system'
  )
  RETURNING id
),
cu AS (
  SELECT id
  FROM central_user
  WHERE email = 'corakwok.theonelab@gmail.com'
  LIMIT 1
),
a AS (
  INSERT INTO tenant_user (
    id,
    central_user_id,
    personal_id,
    created_by
  )
  SELECT
    gen_nano_id('tenant_user'),
    cu.id,
    p.id,
    'system'
  FROM p
  CROSS JOIN cu
  RETURNING id
)
SELECT * FROM a;

WITH p AS (
  INSERT INTO personal (
    id,
    first_name,
    last_name,
    display_name,
    created_by
  ) VALUES (
    gen_nano_id('personal'),
    'System',
    'Admin',
    'System Admin',
    'system'
  )
  RETURNING id
),
cu AS (
  SELECT id
  FROM central_user
  WHERE email = 'corakwok.ectest@gmail.com'
  LIMIT 1
),
a AS (
  INSERT INTO tenant_user (
    id,
    central_user_id,
    personal_id,
    created_by
  )
  SELECT
    gen_nano_id('tenant_user'),
    cu.id,
    p.id,
    'system'
  FROM p
  CROSS JOIN cu
  RETURNING id
)
SELECT * FROM a;

CREATE TABLE system_identity (
  id TEXT PRIMARY KEY,
  db_role TEXT NOT NULL, -- 'central'
  issued_at timestamptz default now()
);

INSERT INTO system_identity (id, db_role)
VALUES ('TENANT_ECTEST_DB_v1', 'tenant');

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
  gen_nano_id('tenant_settings','ECTEST'),
  'ECTEST',
  200,                                -- sync with tenant_license.max_users
  'Asia/Taipei',
  'en-US',
  'SMP-{YYYY}{MM}{SEQ:5}',
  'EQP-{YYYY}{SEQ:4}',
  'RPT-{YYYY}{MM}{SEQ:5}',
  now(),
  'system'
WHERE NOT EXISTS (
  SELECT 1 FROM tenant_settings WHERE company_code = 'ECTEST'
);

INSERT INTO personal (
  id, first_name, last_name, display_name, created_by
)
SELECT
  gen_nano_id('personal'),
  'Cora',
  'Kwok',
  'Cora (Tenant Admin)',
  'system'
WHERE NOT EXISTS (
  SELECT 1 FROM personal WHERE display_name = 'Cora (Tenant Admin)'
);

-- tenant user
INSERT INTO tenant_user (
  id,
  central_user_id,
  personal_id,
  role,
  status
)
SELECT
  gen_nano_id('tenant_user'),
  'central_central_user_20260128_00003',
  p.id,
  'system',
  'active'
FROM personal p
WHERE p.display_name = 'Cora (Tenant Admin)';

/*
INSERT INTO personal (id, first_name, last_name, display_name, created_by)
VALUES
 ('p_admin',     'System', 'Admin',      'System Admin',        'system'),
 ('p_manager',   'Alice',  'Wong',       'Alice Wong',          'system'),
 ('p_engineer1', 'Ben',    'Chan',       'Ben Chan',            'system'),
 ('p_engineer2', 'Cathy',  'Lee',        'Cathy Lee',           'system'),
 ('p_reviewer',  'David',  'Ho',         'David Ho',            'system');



-- ============================================================
-- AUTH ACCOUNTS FOR DEMO USERS
-- ============================================================
INSERT INTO tenant_user (id, email,  personal_id, created_by)
VALUES
 ('auth_admin',     'admin@pms.com',     'hash123', 'p_admin',     'auth_system'),
 ('auth_manager',   'manager@pms.com',   'hash123', 'p_manager',   'auth_system'),
 ('auth_eng1',      'eng1@pms.com',      'hash123', 'p_engineer1', 'auth_system'),
 ('auth_eng2',      'eng2@pms.com',      'hash123', 'p_engineer2', 'auth_system'),
 ('auth_reviewer',  'reviewer@pms.com',  'hash123', 'p_reviewer',  'auth_system');
*/

-- ============================================================
-- DEPARTMENT
-- ============================================================
INSERT INTO department (
  id, department_name, status, created_by
)
SELECT gen_nano_id('department'), 'Administration', 'active', 'system'
WHERE NOT EXISTS (
  SELECT 1 FROM department WHERE department_name = 'Administration'
);

INSERT INTO department (
  id, department_name, status, created_by
)
SELECT gen_nano_id('department'), 'Laboratory', 'active', 'system'
WHERE NOT EXISTS (
  SELECT 1 FROM department WHERE department_name = 'Laboratory'
);

-- ============================================================
-- PERMISSIONS  
-- ============================================================
INSERT INTO permission (id, permission_code, permission_name, category, created_by)
SELECT gen_nano_id('permission'), 'CORE_LOGIN', 'Login system', 'core', 'system'
WHERE NOT EXISTS (SELECT 1 FROM permission WHERE permission_code = 'CORE_LOGIN');

INSERT INTO permission (id, permission_code, permission_name, category, created_by)
SELECT gen_nano_id('permission'), 'CORE_USER_MANAGE', 'Manage users', 'core', 'system'
WHERE NOT EXISTS (SELECT 1 FROM permission WHERE permission_code = 'CORE_USER_MANAGE');

INSERT INTO permission (id, permission_code, permission_name, category, created_by)
SELECT gen_nano_id('permission'), 'LIMS_SAMPLE', 'Manage samples', 'lims', 'system'
WHERE NOT EXISTS (SELECT 1 FROM permission WHERE permission_code = 'LIMS_SAMPLE');

INSERT INTO permission (id, permission_code, permission_name, category, created_by)
SELECT gen_nano_id('permission'), 'LIMS_REPORT', 'Issue reports', 'lims', 'system'
WHERE NOT EXISTS (SELECT 1 FROM permission WHERE permission_code = 'LIMS_REPORT');
  
/*
tenant_a_db=# INSERT INTO permission (id, permission_code, permission_name, category, created_by)
tenant_a_db-# SELECT gen_nano_id('permission'), 'CORE_LOGIN', 'Login system', 'core', 'system'
tenant_a_db-# WHERE NOT EXISTS (SELECT 1 FROM permission WHERE permission_code = 'CORE_LOGIN');
SERT INTO permission (id, permission_code, permission_name, category, created_by)
SELECT gen_nano_id('permission'), 'CORE_USER_MANAGE', 'Manage users', 'core', 'system'
WHERE NOT EXISTS (SELECT 1 FROM permission WHERE permission_code = 'CORE_USER_MANAGE');

INSERT INTO permission (id, permission_codINSERT 0 1
tenant_a_db=# 
tenant_a_db=# INSERT INTO permission (id, permission_code, permission_name, category, created_by)
tenant_a_db-# SELECT gen_nano_id('permission'), 'CORE_USER_MANAGE', 'Manage users', 'core', 'system'
tenant_a_db-# WHERE NOT EXISTS (SELECT 1 FROM permission WHERE permission_code = 'CORE_USER_MANAGE');
en_nano_id('permission'), 'LIMS_SAMPLE', 'Manage samples', 'lims', 'system'
WHERE NOT EXISTS (SELECTINSERT 0 1
tenant_a_db=# 
tenant_a_db=# INSERT INTO permission (id, permission_code, permission_name, category, created_by)
tenant_a_db-# SELECT gen_nano_id('permission'), 'LIMS_SAMPLE', 'Manage samples', 'lims', 'system'
tenant_a_db-# WHERE NOT EXISTS (SELECT 1 FROM permission WHERE permission_code = 'LIMS_SAMPLE');
ERROR:  invalid input value for enum permission_category_enum: "lims"
LINE 2: ...d('permission'), 'LIMS_SAMPLE', 'Manage samples', 'lims', 's...
                                                             ^
tenant_a_db=# 
tenant_a_db=# INSERT INTO permission (id, permission_code, permission_name, category, created_by)
tenant_a_db-# SELECT gen_nano_id('permission'), 'LIMS_REPORT', 'Issue reports', 'lims', 'system'
tenant_a_db-# WHERE NOT EXISTS (SELECT 1 FROM permission WHERE permission_code = 'LIMS_REPORT');
ERROR:  invalid input value for enum permission_category_enum: "lims"
LINE 2: ...id('permission'), 'LIMS_REPORT', 'Issue reports', 'lims', 's...
                                                             ^
tenant_a_db=# select * from permission ;
            id             | permission_code  | permission_name | category | status | created_by |          created_at           | updated_by | updated_at | deleted_by | deleted_at | is_deleted 
---------------------------+------------------+-----------------+----------+--------+------------+-------------------------------+------------+------------+------------+------------+------------
 permission_20260129_00001 | CORE_LOGIN       | Login system    | core     | active | system     | 2026-01-29 02:50:49.038504+00 |            |            |            |            | f
 permission_20260129_00002 | CORE_USER_MANAGE | Manage users    | core     | active | system     | 2026-01-29 02:50:49.07294+00  |            |            |            |            | f
(2 rows)
*/



-- ============================================================
-- ROLE MASTER
-- ============================================================
INSERT INTO role (id, role_name, role_type, created_by)
SELECT gen_nano_id('role'), 'Tenant Admin', 'admin', 'system'
WHERE NOT EXISTS (SELECT 1 FROM role WHERE role_name = 'Tenant Admin');

INSERT INTO role (id, role_name, role_type, created_by)
SELECT gen_nano_id('role'), 'Project Manager', 'manager', 'system'
WHERE NOT EXISTS (SELECT 1 FROM role WHERE role_name = 'Staff');

INSERT INTO role (id, role_name, role_type, created_by)
SELECT gen_nano_id('role'), 'Customer Service Officer', 'cso', 'system'
WHERE NOT EXISTS (SELECT 1 FROM role WHERE role_name = 'Staff');

INSERT INTO role (id, role_name, role_type, created_by)
SELECT gen_nano_id('role'), 'Engineer', 'engineer', 'system'
WHERE NOT EXISTS (SELECT 1 FROM role WHERE role_name = 'Staff');

INSERT INTO role (id, role_name, role_type, created_by)
SELECT gen_nano_id('role'), 'Reviewer', 'reviewer', 'system'
WHERE NOT EXISTS (SELECT 1 FROM role WHERE role_name = 'Staff');

-- role_type = system ?



-- ============================================================
-- USER ↔ ROLE
-- ============================================================
/*INSERT INTO user_role (id, personal_id, role_id, created_by)
VALUES
 (gen_nano_id('ur'), 'p_admin',     'role_admin',    'system'),
 (gen_nano_id('ur'), 'p_manager',   'role_manager',  'system'),
 (gen_nano_id('ur'), 'p_engineer1', 'role_engineer', 'system'),
 (gen_nano_id('ur'), 'p_engineer2', 'role_engineer', 'system'),
 (gen_nano_id('ur'), 'p_reviewer',  'role_reviewer', 'system');
*/
INSERT INTO user_role (
  id, personal_id, role_id, created_by
)
SELECT
  gen_nano_id('user_role'),
  p.id,
  r.id,
  'system'
FROM personal p
JOIN role r ON r.role_name = 'Tenant Admin'
WHERE p.display_name = 'Cora (Tenant Admin)'
AND NOT EXISTS (
  SELECT 1 FROM user_role ur
  WHERE ur.personal_id = p.id AND ur.role_id = r.id
);
-- ============================================================
-- SHIFT MASTER (For Lab Scheduling)    
-- ============================================================
INSERT INTO shift (
  id, shift_code, name, timezone, is_default, created_by
)
SELECT
  gen_nano_id('shift'),
  'DAY',
  'Day Shift',
  'Asia/Taipei',
  true,
  'system'
WHERE NOT EXISTS (
  SELECT 1 FROM shift WHERE shift_code = 'DAY'
);

INSERT INTO leave_type (
  id, name, status, created_by
)
SELECT gen_nano_id('leave_type'), 'Annual Leave', 'active', 'system'
WHERE NOT EXISTS (SELECT 1 FROM leave_type WHERE name = 'Annual Leave');
INSERT INTO shift (
  id, shift_code, name, timezone, is_default, created_by
)
SELECT
  gen_nano_id('shift'),
  'DAY',
  'Day Shift',
  'Asia/Taipei',
  true,
  'system'
WHERE NOT EXISTS (
  SELECT 1 FROM shift WHERE shift_code = 'DAY'
);

INSERT INTO leave_type (
  id, name, status, created_by
)
SELECT gen_nano_id('leave_type'), 'Annual Leave', 'active', 'system'
WHERE NOT EXISTS (SELECT 1 FROM leave_type WHERE name = 'Annual Leave');

INSERT INTO leave_type (
  id, name, status, created_by
)
SELECT gen_nano_id('leave_type'), 'Sick Leave', 'active', 'system'
WHERE NOT EXISTS (SELECT 1 FROM leave_type WHERE name = 'Sick Leave');  

INSERT INTO leave_type (
  id, name, status, created_by
)
SELECT gen_nano_id('leave_type'), 'Unpaid Leave', 'active', 'system'
WHERE NOT EXISTS (SELECT 1 FROM leave_type WHERE name = 'Unpaid Leave');  

INSERT INTO leave_type (
  id, name, status, created_by
)
SELECT gen_nano_id('leave_type'), 'Maternity Leave', 'active', 'system'
WHERE NOT EXISTS (SELECT 1 FROM leave_type WHERE name = 'Maternity Leave'); 

INSERT INTO leave_type (
  id, name, status, created_by
)
SELECT gen_nano_id('leave_type'), 'Paternity Leave', 'active', 'system'
WHERE NOT EXISTS (SELECT 1 FROM leave_type WHERE name = 'Paternity Leave'); 

INSERT INTO leave_type (
  id, name, status, created_by
)   
SELECT gen_nano_id('leave_type'), 'Compassionate Leave', 'active', 'system'
WHERE NOT EXISTS (SELECT 1 FROM leave_type WHERE name = 'Compassionate Leave');

INSERT INTO leave_type (
  id, name, status, created_by
) 
SELECT gen_nano_id('leave_type'), 'Bereavement Leave', 'active', 'system'
WHERE NOT EXISTS (SELECT 1 FROM leave_type WHERE name = 'Bereavement Leave');

INSERT INTO leave_type (
  id, name, status, created_by
) 
SELECT gen_nano_id('leave_type'), 'Study Leave', 'active', 'system'
WHERE NOT EXISTS (SELECT 1 FROM leave_type WHERE name = 'Study Leave'); 

INSERT INTO leave_type (
  id, name, status, created_by
) 
SELECT gen_nano_id('leave_type'), 'Public Holiday', 'active', 'system'
WHERE NOT EXISTS (SELECT 1 FROM leave_type WHERE name = 'Public Holiday');

INSERT INTO leave_type (
  id, name, status, created_by
) 
SELECT gen_nano_id('leave_type'), 'Work From Home', 'active', 'system'
WHERE NOT EXISTS (SELECT 1 FROM leave_type WHERE name = 'Work From Home');

INSERT INTO leave_type (
  id, name, status, created_by
) 
SELECT gen_nano_id('leave_type'), 'Marriage Leave', 'active', 'system'
WHERE NOT EXISTS (SELECT 1 FROM leave_type WHERE name = 'Marriage Leave');

INSERT INTO leave_type (
  id, name, status, created_by
) 
SELECT gen_nano_id('leave_type'), 'Others', 'active', 'system'
WHERE NOT EXISTS (SELECT 1 FROM leave_type WHERE name = 'Others');



-- =====================================================================
-- PROJECT REQUEST FORM (PRF)
-- =====================================================================

WITH prf AS (
  INSERT INTO project_request_form (
    id, prf_code, created_by
  ) VALUES (
    gen_nano_id('prf'),
    'PRF-DEMO-001',
    'system'
  )
  RETURNING id
),
proj AS (
  INSERT INTO project (
    id, project_code, prf_id, created_by
  )
  SELECT
    gen_nano_id('project'),
    'PROJ-DEMO-001',
    prf.id,
    'system'
  FROM prf
  RETURNING id
),
sp AS (
  INSERT INTO sub_project (
    id, sub_project_code, project_id, created_by
  )
  SELECT
    gen_nano_id('sub_project'),
    'SUB-PROJ-DEMO-001',
    proj.id,
    'system'
  FROM proj
  RETURNING id
)
SELECT * FROM sp;

INSERT INTO project_request_form (
  id, prf_code,
  client_company_name, client_contact_name,
  product_name, model_name,
  prf_documents,
  created_by
)
VALUES (
  'prf_demo01',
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
       "uploaded_by": "auth_manager",
       "uploaded_at": "2025-01-05T10:00:00Z"
     }
   ]'::jsonb,
  'auth_manager'
);


-- =====================================================================
-- PROJECT
-- =====================================================================
INSERT INTO project (
  id, project_code, project_title,
  client_name, status_id,
  prf_id,
  created_by
)
VALUES (
  'proj_demo01',
  'PT2401001',
  'Smart Speaker Safety Evaluation',
  'ACME Corporation',
  NULL,
  'prf_demo01',
  'auth_manager'
);


-- =====================================================================
-- SUB PROJECT
-- =====================================================================
INSERT INTO sub_project (
  id, sub_project_code, project_id,
  sub_project_title,
  service_code, item_name,
  status_id,
  created_by
)
VALUES
 ('subproj_demo01', 'PT2401001-1', 'proj_demo01',
    'Safety Evaluation (IEC 62368)', 'SAFETY', '62368 Safety', NULL, 'auth_manager'),
 ('subproj_demo02', 'PT2401001-2', 'proj_demo01',
    'RF Evaluation (2.4 GHz)', 'RF', 'Bluetooth/WiFi', NULL, 'auth_manager');


-- =====================================================================
-- SAMPLE
-- =====================================================================
INSERT INTO sample (
  id, sample_code, sample_type, model_number,
  project_id, sub_project_id,
  created_by
)
VALUES
 ('sample_demo01', 'SMP-2401-001', 'Normal', 'SPK-1000', 'proj_demo01', 'subproj_demo01', 'auth_manager'),
 ('sample_demo02', 'SMP-2401-002', 'Normal', 'SPK-1000', 'proj_demo01', 'subproj_demo02', 'auth_manager');


-- =====================================================================
-- SAMPLE EVENT
-- =====================================================================
INSERT INTO sample_event (
  id, sample_id, event_type, event_detail, performed_by, created_by
)
VALUES
 (gen_nano_id('smp_evt'), 'sample_demo01', 'RECEIVED', '{"location":"Lab A"}', 'p_manager', 'auth_manager'),
 (gen_nano_id('smp_evt'), 'sample_demo02', 'CHECKED-IN', '{"condition":"OK"}', 'p_engineer1', 'auth_eng1');


-- =====================================================================
-- EQUIPMENT TYPES
-- =====================================================================
INSERT INTO equipment (
  id, equipment_code, equipment_name, equipment_type, location,
  manager_personal_id, created_by
)
VALUES
 ('eq_psu01', 'EQ-PSU-001', 'Power Supply Unit', 'PSU', 'LAB-A', 'p_engineer1', 'auth_manager'),
 ('eq_scope01', 'EQ-SCOPE-001', 'Oscilloscope', 'SCOPE', 'LAB-A', 'p_engineer1', 'auth_manager'),
 ('eq_rf01', 'EQ-RF-001', 'Spectrum Analyzer', 'SAFETY', 'LAB-B', 'p_engineer2', 'auth_manager');


-- =====================================================================
-- EQUIPMENT CALIBRATION
-- =====================================================================
-- EQUIPMENT CALIBRATION (Fixed)
INSERT INTO equipment_calibration (
  id, equipment_id, calibration_date, next_calibration_date,
  result, created_by
)
VALUES
 (gen_nano_id('eqcal'), 'eq_psu01', '2024-01-01', '2025-01-01', 'PASS', 'auth_eng1'),
 (gen_nano_id('eqcal'), 'eq_scope01','2024-01-02','2025-01-02', 'PASS','auth_eng1');

-- =====================================================================
-- EQUIPMENT MAINTENANCE (Fixed)
-- =====================================================================
INSERT INTO equipment_maintenance (
  id, equipment_id, maintenance_date, maintenance_type,
  remark, created_by
)
VALUES
 (gen_nano_id('eqmain'), 'eq_rf01', '2024-01-10', 'FAN REPLACEMENT', 'Unit cleaned', 'auth_eng2');



-- =====================================================================
-- TEST STANDARD
-- =====================================================================
INSERT INTO test_standard (
  id, standard_code, standard_name, standard_version,
  standard_category, country_code,
  created_by
)
VALUES
 ('std_62368', 'IEC 62368-1', 'Safety for AV/ICT Equipment', 'Ed2', 'SAFETY', 'IEC', 'auth_manager'),
 ('std_61000', 'IEC 61000-4-3', 'EMC – Radiated Immunity', 'Ed3', 'EMC', 'IEC', 'auth_manager');


-- =====================================================================
-- TEST ITEM
-- =====================================================================
INSERT INTO test_item (
  id, standard_id, standard_code, standard_version,
  clause, test_item_name,
  created_by
)
VALUES
 ('ti_62368_thermal', 'std_62368', 'IEC 62368-1', 'Ed2', '5.4.1', 'Thermal Test', 'auth_eng1'),
 ('ti_62368_es',      'std_62368', 'IEC 62368-1', 'Ed2', '5.7',   'Electrical Strength Test', 'auth_eng1'),
 ('ti_61000_ri',      'std_61000', 'IEC 61000-4-3','Ed3','6.2',   'Radiated Immunity Test', 'auth_eng1');


-- =====================================================================
-- TEST SUITE (mapped to sub_project)
-- =====================================================================
INSERT INTO test_suite (
  id, project_id, sub_project_id,
  test_suite_code, standard_id, standard_code,
  created_by
)
VALUES
 ('ts_demo01', 'proj_demo01', 'subproj_demo01', 'TS-62368-01', 'std_62368','IEC 62368-1','auth_manager'),
 ('ts_demo02', 'proj_demo01', 'subproj_demo02', 'TS-61000-01', 'std_61000','IEC 61000-4-3','auth_manager');


-- =====================================================================
-- TEST TASK
-- =====================================================================
INSERT INTO test_task (
  id, test_suite_id, project_id, sub_project_id,
  test_task_code, test_item_id,
  clause, test_item_name,
  equipment_used, sample_used,
  status_id,
  created_by
)
VALUES
 ('tt_demo01', 'ts_demo01', 'proj_demo01', 'subproj_demo01',
   'TT-THERMAL-001', 'ti_62368_thermal',
   '5.4.1', 'Thermal Test',
   '[{"eq":"EQ-PSU-001"}]'::jsonb,
   '[{"sample":"SMP-2401-001"}]'::jsonb,
   NULL,
   'auth_eng1'),

 ('tt_demo02', 'ts_demo01', 'proj_demo01', 'subproj_demo02',
   'TT-ES-001','ti_62368_es',
   '5.7','Electrical Strength Test',
   '[{"eq":"EQ-SCOPE-001"}]'::jsonb,
   '[{"sample":"SMP-2401-001"}]'::jsonb,
)
VALUES
 ('tr_demo01','PT2401001-1',
   'Safety', 'Draft', 'Initial draft report',
   'p_engineer1', 'p_reviewer',
   'key://report/test/report1.pdf',
   'auth_eng1');


-- =====================================================================
-- STATUS TABLES (test_suite_status, test_task_status)
-- =====================================================================
INSERT INTO test_suite_status (id, status_code, status_name, created_by)
VALUES
 ('sts_suite_pend',    'pending',     'Pending',     'system'),
 ('sts_suite_running', 'in_progress',     'in_progress', 'system'),
 ('sts_suite_done',    'completed',   'Completed',   'system');

INSERT INTO test_task_status (id, status_code, status_name, created_by)
VALUES
 ('sts_task_pend',    'pending',     'Pending',     'system'),
 ('sts_task_testing', 'testing',     'Testing',     'system'),
 ('sts_task_done',    'completed',   'Completed',   'system');

-- =====================================================================
-- WORKFLOW DEFINITIONS
-- =====================================================================

/* =====================================================
 * 073_seed_full_demo_workflow.sql
 * Canonical demo seed for PMS/LIMS (tenant)
 * Domain data + workflow attachment
 * ===================================================== */



-- ---------------------------------------------------
-- 1. DOMAIN DEMO DATA (MUST EXIST)
-- (Minimal demo records; expand freely later)
-- ---------------------------------------------------

-- PRF
INSERT INTO project_request_form (
  id, prf_code, created_by
) VALUES (
  gen_nano_id('project_request_form'),
  'PRF-DEMO-001',
  'system'
);

-- Project
INSERT INTO project (
  id, project_code, created_by
)
SELECT
  gen_nano_id('project'),
  'PROJ-DEMO-001',
  'system'
FROM project_request_form
LIMIT 1;

-- Sub-Project
INSERT INTO sub_project (
  id,
  sub_project_code,
  project_id,
  created_by
)
INSERT INTO sub_project (
  id,
  sub_project_code,
  project_id,
  created_by
)
SELECT
  gen_nano_id('sub_project'),
  'SUB-PROJ-DEMO-001',
  project.id,
  'system'
FROM project
ORDER BY created_at
LIMIT 1;


-- Sample
INSERT INTO sample (
  id, sample_code, created_by
)
SELECT
  gen_nano_id('sample'),
  'SAMPLE-DEMO-001',
  'system'
FROM sub_project
LIMIT 1;

-- Test Task
INSERT INTO test_task (
  id, test_task_code, created_by
)
SELECT
  gen_nano_id('test_task'),
  'TEST-DEMO-001',
  'system'
FROM sample
LIMIT 1;

-----------------------------------------------------
-- 2. BUSINESS OBJECT REGISTRY (NEW, REQUIRED)
-----------------------------------------------------

INSERT INTO business_object (object_type, table_name, record_id, created_by)
SELECT 'project_request_form','project_request_form',id,'system'
FROM project_request_form;

INSERT INTO business_object (object_type, table_name, record_id, created_by)
SELECT 'project','project',id,'system'
FROM project;

INSERT INTO business_object (object_type, table_name, record_id, created_by)
SELECT 'sub_project','sub_project',id,'system'
FROM sub_project;

INSERT INTO business_object (object_type, table_name, record_id, created_by)
SELECT 'sample','sample',id,'system'
FROM sample;

INSERT INTO business_object (object_type, table_name, record_id, created_by)
SELECT 'test_task','test_task',id,'system'
FROM test_task;

-----------------------------------------------------
-- 3. WORKFLOW DEFINITIONS
-----------------------------------------------------

INSERT INTO workflow_def (id, workflow_name, description, created_by) VALUES
(gen_nano_id('workflow_def'),'PRF_WORKFLOW','PRF approval lifecycle','system'),
(gen_nano_id('workflow_def'),'PROJECT_WORKFLOW','Project lifecycle','system'),
(gen_nano_id('workflow_def'),'SUB_PROJECT_WORKFLOW','Sub-project lifecycle','system'),
(gen_nano_id('workflow_def'),'SAMPLE_WORKFLOW','Sample lifecycle','system'),
(gen_nano_id('workflow_def'),'TEST_TASK_WORKFLOW','Test execution lifecycle','system');

-----------------------------------------------------
-- 4. WORKFLOW STEP DEFINITIONS
-----------------------------------------------------

-- PRF
INSERT INTO workflow_step_def
SELECT wf.id, s.name, 'single', s.ord, 'system'
FROM workflow_def wf
JOIN (VALUES
 ('Submit PRF',1),
 ('Review',2),
 ('Approve',3)
) s(name,ord)
ON wf.workflow_name='PRF_WORKFLOW';

-- Project
INSERT INTO workflow_step_def
SELECT wf.id, s.name, 'single', s.ord, 'system'
FROM workflow_def wf
JOIN (VALUES
 ('Initiation',1),
 ('Execution',2),
 ('Closure',3)
) s(name,ord)
ON wf.workflow_name='PROJECT_WORKFLOW';

-- Sub-Project
INSERT INTO workflow_step_def
SELECT wf.id, s.name, 'single', s.ord, 'system'
FROM workflow_def wf
JOIN (VALUES
 ('Setup',1),
 ('Work',2),
 ('Complete',3)
) s(name,ord)
ON wf.workflow_name='SUB_PROJECT_WORKFLOW';

-- Sample
INSERT INTO workflow_step_def
SELECT wf.id, s.name, 'single', s.ord, 'system'
FROM workflow_def wf
JOIN (VALUES
 ('Receive',1),
 ('Test',2),
 ('Store / Dispose',3)
) s(name,ord)
ON wf.workflow_name='SAMPLE_WORKFLOW';

-- Test Task
INSERT INTO workflow_step_def
SELECT wf.id, s.name, 'single', s.ord, 'system'
FROM workflow_def wf
JOIN (VALUES
 ('Assign',1),
 ('Execute',2),
 ('Review',3)
) s(name,ord)
ON wf.workflow_name='TEST_TASK_WORKFLOW';

-----------------------------------------------------
-- 5. WORKFLOW INSTANCES (ATTACHED TO REAL DATA)
-----------------------------------------------------

INSERT INTO workflow_instance (
  workflow_def_id,
  business_object_id,
  instance_code,
  instance_name,
  status,
  created_by
)
SELECT
  wf.id,
  bo.id,
  'WF-'||upper(bo.object_type)||'-001',
  bo.object_type||' demo_workflow',
  'in_progress',
  'system'
FROM workflow_def wf
JOIN business_object bo
  ON wf.workflow_name ILIKE '%'||replace(bo.object_type,'_',' ')||'%';

-----------------------------------------------------
-- 6. INITIAL STEP ONLY (ENGINE SAFE)
-----------------------------------------------------

INSERT INTO workflow_step_instance (
  workflow_instance_id,
  workflow_step_def_id,
  status,
  created_by
)
SELECT
  wi.id,
  wsd.id,
  'in_progress',
  'system'
FROM workflow_instance wi
JOIN workflow_step_def wsd
  ON wsd.workflow_def_id = wi.workflow_def_id
WHERE wsd.step_order = 1;

-- ------------------------------------------------------------------
-- SEED: WORKFLOW TASK DEFINITIONS
-- ------------------------------------------------------------------
DO $$
DECLARE
  -- workflow_def_id and step_def_ids must match previous workflow seed
  wf_id TEXT;
  step1_id TEXT;
  step2_id TEXT;
  step3_id TEXT;

  task1_id TEXT;
  task2_id TEXT;
  task3_id TEXT;

BEGIN
-- ------------------------------------------------------------------
  -- Try to retrieve workflow_def_id for "PRF Review & Approval"
-- ------------------------------------------------------------------
    
+

-- ------------------------------------------------------------------
  -- Get step_def_ids in order
-- ------------------------------------------------------------------
  SELECT id INTO step1_id
  FROM workflow_step_def
  WHERE workflow_def_id = wf_id AND step_order = 1;

  SELECT id INTO step2_id
  FROM workflow_step_def
  WHERE workflow_def_id = wf_id AND step_order = 2;

  SELECT id INTO step3_id
  FROM workflow_step_def
  WHERE workflow_def_id = wf_id AND step_order = 3;

-- ------------------------------------------------------------------
  -- Task for Step 1: Reviewer
-- ------------------------------------------------------------------
  task1_id := gen_nano_id('workflow_task_def');
  INSERT INTO workflow_task_def (
    id, workflow_step_def_id, task_name,
    assignment_type, assignment_value, task_order,
    metadata, created_by
  ) VALUES (
    task1_id,
    step1_id,
    'Draft Review – Reviewer',
    'role', 'reviewer',
    1,
    '{}'::jsonb,
    'system'
  );

  -- ------------------------------------------------------------------
  -- Task for Step 2: Technical Manager
  -- ------------------------------------------------------------------
  task2_id := gen_nano_id('workflow_task_def');
  INSERT INTO workflow_task_def (
    id, workflow_step_def_id, task_name,
    assignment_type, assignment_value, task_order,
    metadata, created_by
  ) VALUES (
    task2_id,
    step2_id,
    'Technical Review – Technical Manager',
    'role', 'technical_manager',
    1,
    '{}'::jsonb,
    'system'
  );

  -- ------------------------------------------------------------------
  -- Task for Step 3: Lab Director Final Approval
  -- ------------------------------------------------------------------
  task3_id := gen_nano_id('workflow_task_def');
  INSERT INTO workflow_task_def (
    id, workflow_step_def_id, task_name,
    assignment_type, assignment_value, task_order,
    metadata, created_by
  ) VALUES (
    task3_id,
    step3_id,
    'Final Approval – Lab Director',
    'role', 'lab_director',
    1,
    '{}'::jsonb,
    'system'
  );

END;
$$;
-- ============================================================

-- ============================================================
-- SEED: norton.yuen user for tenant_b (GDC)
-- Uses the ONE schema: tenant_user + personal (no auth_account)
-- Authentication is handled by central_db login table
-- ============================================================
DO $$
DECLARE
  tu_id TEXT;
  p_id TEXT;
BEGIN
  PERFORM set_config('app.tenant_user_id', 'system-bootstrap', true);

  -- Create tenant_user linked to central login email
  SELECT id INTO tu_id FROM tenant_user WHERE central_user_id = 'norton.yuen@theonelab.co';
  IF tu_id IS NULL THEN
    tu_id := gen_nano_id('tenant_user');
    INSERT INTO tenant_user (id, central_user_id, role, status, created_at)
    VALUES (tu_id, 'norton.yuen@theonelab.co', 'system', 'active', now());
  END IF;

  -- Create personal record linked to tenant_user
  SELECT id INTO p_id FROM personal WHERE tenant_user_id = tu_id;
  IF p_id IS NULL THEN
    p_id := gen_nano_id('personal');
    INSERT INTO personal (id, first_name, last_name, display_name, status, tenant_user_id)
    VALUES (p_id, 'Norton', 'Yuen', 'Norton Yuen', 'active', tu_id);
  END IF;
END $$;
-- ============================================================

COMMIT;

