-- =====================================================================
-- 030 LIMS PROJECT TABLES (TENANT A ALIGNED)
-- =====================================================================

-- ###########################################################
-- PROJECT REQUEST FORM (PRF)
-- ###########################################################
DROP TABLE IF EXISTS project_request_forms;

CREATE TABLE project_request_forms (
  id VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('project_request_forms'),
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

CREATE INDEX idx_prf_code ON project_request_forms(prf_code);

-- ###########################################################
-- PROJECT
-- ###########################################################
DROP TABLE IF EXISTS projects;

CREATE TABLE projects (
  id VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('projects'),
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

CREATE INDEX idx_project_code ON projects(project_code);

-- ###########################################################
-- PRF STATUS
-- ###########################################################
DROP TABLE IF EXISTS prf_statuses;

CREATE TABLE prf_statuses (
  id VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('prf_statuses'),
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

CREATE UNIQUE INDEX uq_prf_status_code ON prf_statuses(status_code);

-- ###########################################################
-- PROJECT STATUS
-- ###########################################################
DROP TABLE IF EXISTS project_statuses;

CREATE TABLE project_statuses (
  id VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('project_statuses'),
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

CREATE UNIQUE INDEX uq_project_status_code ON project_statuses(status_code);

-- ###########################################################
-- SUB-PROJECT STATUS
-- ###########################################################
DROP TABLE IF EXISTS sub_project_statuses;

CREATE TABLE sub_project_statuses (
  id VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('sub_project_statuses'),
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

CREATE UNIQUE INDEX uq_sub_project_status_code ON sub_project_statuses(status_code);

-- ###########################################################
-- PROJECT STATUS HISTORY
-- ###########################################################
DROP TABLE IF EXISTS status_histories;

CREATE TABLE status_histories (
  id VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('status_histories'),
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

CREATE INDEX idx_status_history_project ON status_histories(project_id);

-- ###########################################################
-- SUB-PROJECT
-- ###########################################################
DROP TABLE IF EXISTS sub_projects;

CREATE TABLE sub_projects (
  id VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('sub_projects'),
  sub_project_code TEXT NOT NULL,
  project_id VARCHAR(100) NOT NULL,
  service_catalog_id VARCHAR(100),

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

CREATE INDEX idx_sub_project_project ON sub_projects(project_id);
CREATE INDEX idx_sub_project_service_catalog ON sub_projects(service_catalog_id);

-- ###########################################################
-- SERVICE AND COUNTRY CATALOG
-- ###########################################################
DROP TABLE IF EXISTS service_and_country_catalogs;

CREATE TABLE service_and_country_catalogs (
  id VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('service_and_country_catalogs'),
  source_oid TEXT NOT NULL,
  service_code TEXT,
  service_item_code TEXT,
  sd_code TEXT,
  country TEXT,
  region TEXT,
  certification_name TEXT,
  item_name TEXT,
  applied_tests_standard_name JSONB DEFAULT '[]'::jsonb,
  authority TEXT,
  certificate_validity TEXT,
  certification_requirement TEXT,
  in_country_testing TEXT,
  item_number TEXT,
  label_marking_requirement TEXT,
  local_rep_required TEXT,
  main_cert_field TEXT,
  source_status TEXT,
  title TEXT,
  csm TEXT,
  csm_backup TEXT,
  source_payload JSONB NOT NULL DEFAULT '{}'::jsonb,

  isDeleted BOOLEAN DEFAULT FALSE,
  deleted_at TIMESTAMPTZ,
  deleted_by VARCHAR(100),

  created_by VARCHAR(100),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by VARCHAR(100),
  updated_at TIMESTAMPTZ,

  UNIQUE(source_oid)
);

CREATE INDEX idx_service_country_service_code
  ON service_and_country_catalogs(service_code);
CREATE INDEX idx_service_country_service_item_code
  ON service_and_country_catalogs(service_item_code);
CREATE INDEX idx_service_country_country
  ON service_and_country_catalogs(country);

-- ###########################################################
-- SUB-PROJECT DOCUMENT TEMPLATE
-- ###########################################################
DROP TABLE IF EXISTS sub_project_document_templates;

CREATE TABLE sub_project_document_templates (
  id VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('sub_project_document_templates'),
  source_oid TEXT NOT NULL,
  service_code TEXT,
  group_name TEXT,
  group_description TEXT,
  document_category TEXT,
  document_type TEXT,
  name TEXT,
  cert_name TEXT,
  country TEXT,
  project_type TEXT,
  document_feature TEXT,
  cert_field TEXT,
  remark_to_client TEXT,
  source_payload JSONB NOT NULL DEFAULT '{}'::jsonb,

  isDeleted BOOLEAN DEFAULT FALSE,
  deleted_at TIMESTAMPTZ,
  deleted_by VARCHAR(100),

  created_by VARCHAR(100),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by VARCHAR(100),
  updated_at TIMESTAMPTZ,

  UNIQUE(source_oid)
);

CREATE INDEX idx_subproj_doc_template_lookup
  ON sub_project_document_templates(service_code, country, project_type);
CREATE INDEX idx_subproj_doc_template_category
  ON sub_project_document_templates(document_category, document_type);

-- ###########################################################
-- DOCUMENT (Metadata only)
-- ###########################################################
DROP TABLE IF EXISTS documents;

CREATE TABLE documents (
  id VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('documents'),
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
DROP TABLE IF EXISTS sub_project_document_requirements;

CREATE TABLE sub_project_document_requirements (
  id VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('sub_project_document_requirements'),
  sub_project_id VARCHAR(100) NOT NULL,
  template_id VARCHAR(100),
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

CREATE INDEX idx_subproj_docreq_template ON sub_project_document_requirements(template_id);

-- ###########################################################
-- SAMPLE
-- ###########################################################
DROP TABLE IF EXISTS samples;

CREATE TABLE samples (
  id VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('samples'),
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

CREATE INDEX idx_sample_code ON samples(sample_code);
CREATE INDEX idx_sample_project ON samples(project_id);

-- ###########################################################
-- SAMPLE EVENT
-- ###########################################################
DROP TABLE IF EXISTS sample_events;

CREATE TABLE sample_events (
  id VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('sample_events'),
  sample_id VARCHAR(100) NOT NULL,
  event_type TEXT NOT NULL,
  event_detail JSONB,
  event_time TIMESTAMPTZ NOT NULL DEFAULT now(),
  performed_by VARCHAR(100),
  created_by VARCHAR(100),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_sample_event_sample ON sample_events(sample_id);
