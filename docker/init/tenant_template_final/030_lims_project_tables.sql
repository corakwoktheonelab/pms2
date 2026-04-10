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
  deleted_by VARCHAR(100)
);


-- ###########################################################
-- PROJECT
-- ###########################################################
DROP TABLE IF EXISTS project;

CREATE TABLE project (
  id VARCHAR(100) PRIMARY KEY
    DEFAULT gen_nano_id('project'),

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
  deleted_by VARCHAR(100)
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
  updated_at TIMESTAMPTZ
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
  updated_at TIMESTAMPTZ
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
