CREATE TABLE IF NOT EXISTS service_file_asset (
  id TEXT PRIMARY KEY DEFAULT gen_nano_id('service_file_asset'),
  service_key TEXT NOT NULL,
  company_code TEXT NOT NULL,
  owner_user_id TEXT,
  owner_email TEXT,
  auth_mode TEXT NOT NULL DEFAULT 'service',
  resource_type TEXT NOT NULL,
  document_kind TEXT,
  status TEXT NOT NULL DEFAULT 'PENDING_UPLOAD',
  bucket_name TEXT NOT NULL,
  object_key TEXT NOT NULL,
  original_file_name TEXT NOT NULL,
  content_type TEXT,
  declared_size_bytes BIGINT,
  actual_size_bytes BIGINT,
  checksum_sha256 TEXT,
  metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  completed_at TIMESTAMPTZ,
  created_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_by TEXT,
  deleted_at TIMESTAMPTZ,
  is_deleted BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_service_file_asset_bucket_object
  ON service_file_asset(bucket_name, object_key);

CREATE INDEX IF NOT EXISTS idx_service_file_asset_service_company_status
  ON service_file_asset(service_key, company_code, status, is_deleted);

CREATE INDEX IF NOT EXISTS idx_service_file_asset_company_resource_status
  ON service_file_asset(company_code, resource_type, status, is_deleted);

CREATE TABLE IF NOT EXISTS service_file_upload_session (
  id TEXT PRIMARY KEY DEFAULT gen_nano_id('service_file_upload_session'),
  asset_id TEXT NOT NULL REFERENCES service_file_asset(id) ON DELETE CASCADE,
  service_key TEXT NOT NULL,
  company_code TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'OPEN',
  expires_at TIMESTAMPTZ NOT NULL,
  completed_at TIMESTAMPTZ,
  request_payload_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  validation_error TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_service_file_upload_session_asset_status
  ON service_file_upload_session(asset_id, status, expires_at);

CREATE INDEX IF NOT EXISTS idx_service_file_upload_session_service_company_status
  ON service_file_upload_session(service_key, company_code, status, expires_at);
