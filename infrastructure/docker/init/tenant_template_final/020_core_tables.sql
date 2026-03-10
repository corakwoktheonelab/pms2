-- =====================================================================
-- 020 CORE PMS TABLES (TENANT A ALIGNED)
-- =====================================================================

-----------------------------------------------------
-- TENANT USER
-----------------------------------------------------
DROP TABLE IF EXISTS tenant_users;

CREATE TABLE tenant_users (
  id                  VARCHAR(50) PRIMARY KEY DEFAULT gen_nano_id('tenant_users'),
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
DROP TABLE IF EXISTS persons;

CREATE TABLE persons (
  id                VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('persons'),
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
DROP TABLE IF EXISTS departments;

CREATE TABLE departments (
  id                VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('departments'),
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
DROP TABLE IF EXISTS person_departments;

CREATE TABLE person_departments (
  personal_id       VARCHAR(100) NOT NULL,
  department_id     VARCHAR(100) NOT NULL,

  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by        VARCHAR(100),

  PRIMARY KEY(personal_id, department_id)
);

-----------------------------------------------------
-- ROLE
-----------------------------------------------------
DROP TABLE IF EXISTS roles;

CREATE TABLE roles (
  id                VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('roles'),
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
DROP TABLE IF EXISTS permissions;

CREATE TABLE permissions (
  id                VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('permissions'),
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
DROP TABLE IF EXISTS role_permissions;

CREATE TABLE role_permissions (
  id                VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('role_permissions'),
  role_id           VARCHAR(100) NOT NULL,
  permission_id     VARCHAR(100) NOT NULL,

  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by        VARCHAR(100),

  UNIQUE(role_id, permission_id)
);

-----------------------------------------------------
-- USER ↔ ROLE (hard delete)
-----------------------------------------------------
DROP TABLE IF EXISTS user_roles;

CREATE TABLE user_roles (
  id                VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('user_roles'),
  personal_id       VARCHAR(100) NOT NULL,
  role_id           VARCHAR(100) NOT NULL,

  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by        VARCHAR(100),

  UNIQUE(personal_id, role_id)
);

-----------------------------------------------------
-- USER ↔ PERMISSION
-----------------------------------------------------
DROP TABLE IF EXISTS user_permissions;

CREATE TABLE user_permissions (
  id                VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('user_permissions'),
  personal_id       VARCHAR(100) NOT NULL,
  permission_name   VARCHAR(100) NOT NULL,
  granted_by        VARCHAR(100) NOT NULL DEFAULT 'system',
  granted_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  is_active         BOOLEAN NOT NULL DEFAULT TRUE,

  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by        VARCHAR(100),

  UNIQUE(personal_id, permission_name)
);

CREATE INDEX idx_user_permission_personal_id ON user_permissions(personal_id);
CREATE INDEX idx_user_permission_name ON user_permissions(permission_name);
CREATE INDEX idx_user_permission_active ON user_permissions(is_active);

-----------------------------------------------------
-- WORKFLOW DEF
-----------------------------------------------------
DROP TABLE IF EXISTS workflow_definitions;

CREATE TABLE workflow_definitions (
  id                VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('workflow_definitions'),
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
DROP TABLE IF EXISTS workflow_step_definitions;

CREATE TABLE workflow_step_definitions (
  id                VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('workflow_step_definitions'),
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

DROP TABLE IF EXISTS workflow_instances;

CREATE TABLE workflow_instances (
  id                    VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('workflow_instances'),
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

DROP TABLE IF EXISTS workflow_step_instances;

CREATE TABLE workflow_step_instances (
  id                    VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('workflow_step_instances'),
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
DROP TABLE IF EXISTS workflow_tasks;

CREATE TABLE workflow_tasks (
  id                         VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('workflow_tasks'),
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
DROP TABLE IF EXISTS workflow_task_definitions;

CREATE TABLE workflow_task_definitions (
  id                   VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('workflow_task_definitions'),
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
DROP TABLE IF EXISTS delegations;

CREATE TABLE delegations (
  id                VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('delegations'),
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
DROP TABLE IF EXISTS shifts;

CREATE TABLE shifts (
  id              VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('shifts'),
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
DROP TABLE IF EXISTS person_shifts;

CREATE TABLE person_shifts (
  id              VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('person_shifts'),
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
DROP TABLE IF EXISTS calendar_exceptions;

CREATE TABLE calendar_exceptions (
  id                VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('calendar_exceptions'),
  date              DATE NOT NULL,
  description       TEXT,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by        VARCHAR(100)
);

-----------------------------------------------------
-- LEAVE TYPE
-----------------------------------------------------
DROP TABLE IF EXISTS leave_types;

CREATE TABLE leave_types (
  id                VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('leave_types'),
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
DROP TABLE IF EXISTS leave_requests;

CREATE TABLE leave_requests (
  id                VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('leave_requests'),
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
