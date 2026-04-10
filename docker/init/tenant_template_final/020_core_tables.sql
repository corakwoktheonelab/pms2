-- =====================================================================
-- 020 CORE PMS TABLES (CORRECTED)
-- =====================================================================

-----------------------------------------------------
-- AUTH ACCOUNT
-----------------------------------------------------
DROP TABLE IF EXISTS auth_account;

CREATE TABLE auth_account (
  id                VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('auth_account'),
  email             CITEXT UNIQUE NOT NULL,
  password_hash     TEXT NOT NULL,
  status            auth_account_status_enum NOT NULL DEFAULT 'active',
    -- mfa fields
  mfa_skip          BOOLEAN DEFAULT FALSE, -- NEW
  mfa_skip_reason   TEXT ,         -- optional: audit trail
  mfa_method        mfa_method_enum DEFAULT 'email',
  last_login_at     TIMESTAMPTZ,
  personal_id       VARCHAR(100),
  failed_attempts   INTEGER  NOT NULL DEFAULT 0,
  locked_at         TIMESTAMPTZ,

  -- Audit Fields (corrected)
  created_by        VARCHAR(100),
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by        VARCHAR(100),
  updated_at        TIMESTAMPTZ,
  deleted_by        VARCHAR(100),
  deleted_at        TIMESTAMPTZ,
  is_deleted        BOOLEAN DEFAULT FALSE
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
-- LOGIN HISTORY (hard delete)
-----------------------------------------------------
DROP TABLE IF EXISTS login_history;

CREATE TABLE login_history (
  id                VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('login_history'),
  auth_account_id   VARCHAR(100) NOT NULL,
  ip_address        TEXT,
  user_agent        TEXT,
  login_at          TIMESTAMPTZ NOT NULL DEFAULT now(),

  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by        VARCHAR(100)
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
