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
DROP TABLE IF EXISTS standards;

CREATE TABLE standards (
  id                  VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('standards'),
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

CREATE UNIQUE INDEX idx_standard_code ON standards(standard_code);
CREATE INDEX idx_country_code ON standards(country_code);
CREATE INDEX idx_country_region ON standards(country_region);

-- =====================================================================
-- DOCUMENT TYPE
-- =====================================================================
DROP TABLE IF EXISTS document_types;

CREATE TABLE document_types (
  id              VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('document_types'),
  type_code       TEXT NOT NULL,
  type_name       TEXT NOT NULL,

  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by      VARCHAR(100),

  UNIQUE(type_code)
);

-- =====================================================================
-- REQUIRED DOCUMENT FOR STANDARD
-- =====================================================================
DROP TABLE IF EXISTS required_documents_for_standards;

CREATE TABLE required_documents_for_standards (
  id                  VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('required_documents_for_standards'),
  standard_id         VARCHAR(100) NOT NULL,
  document_type_id    VARCHAR(100) NOT NULL,

  created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by          VARCHAR(100)
);

CREATE INDEX IF NOT EXISTS idx_reqdoc_standard
  ON required_documents_for_standards(standard_id);

CREATE INDEX IF NOT EXISTS idx_reqdoc_document
  ON required_documents_for_standards(document_type_id);

-- =====================================================================
-- UPLOADED DOCUMENT (hard delete)
-- =====================================================================
DROP TABLE IF EXISTS uploaded_documents;

CREATE TABLE uploaded_documents (
  id              VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('uploaded_documents'),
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
DROP TABLE IF EXISTS business_objects;

CREATE TABLE business_objects (
  id              VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('business_objects'),
  object_type     TEXT NOT NULL,
  table_name      TEXT NOT NULL,
  record_id       VARCHAR(100) NOT NULL,

  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by      VARCHAR(100)
);

CREATE INDEX IF NOT EXISTS idx_business_object_type
  ON business_objects(object_type);

CREATE INDEX IF NOT EXISTS idx_business_object_record
  ON business_objects(record_id);

-- =====================================================================
-- SYSTEM IDENTITY
-- =====================================================================
DROP TABLE IF EXISTS system_identities;

CREATE TABLE system_identities (
  id TEXT PRIMARY KEY,
  db_role TEXT NOT NULL,
  issued_at TIMESTAMPTZ DEFAULT now()
);
