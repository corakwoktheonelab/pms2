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
  sub_project_id TEXT,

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
  project_id TEXT,
  sub_project_id TEXT,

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