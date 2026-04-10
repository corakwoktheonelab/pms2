-- =====================================================================
-- 010 BASE SCHEMA (CORRECTED VERSION)
-- Pyramid PMS-LIMS2 Tenant Template
-- =====================================================================

-- =====================================================================
-- AUDIT LOG TABLE (immutable)
-- =====================================================================
-- =====================================================================
-- AUDIT LOG TABLE (immutable)
-- =====================================================================
DROP TABLE IF EXISTS audit_logs;

CREATE TABLE audit_logs (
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

CREATE INDEX IF NOT EXISTS idx_audit_logs_table
  ON audit_logs(table_name);

CREATE INDEX IF NOT EXISTS idx_audit_logs_record
  ON audit_logs(record_id);

CREATE INDEX IF NOT EXISTS idx_audit_logs_performed_time
  ON audit_logs(performed_at);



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
  sample_numbering_rule     TEXT DEFAULT 'SAMPLE-YYYYMM-#####',
  equipment_numbering_rule  TEXT DEFAULT 'EQUIP-YYYY-#####',
  report_numbering_rule     TEXT DEFAULT 'REPORT-YYYYMM-#####',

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
-- mfa_token
-- =====================================================================
DROP TABLE IF EXISTS mfa_token;
CREATE TABLE mfa_token (
  id              VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('mfa_token'),
  auth_account_id VARCHAR(100) NOT NULL,

  token           TEXT NOT NULL,
  used       Boolean @default(false),
  expires_at      TIMESTAMPTZ NOT NULL,

  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by      VARCHAR(100)
);