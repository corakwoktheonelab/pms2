-- Consultancy portal tenant tables (apply to each tenant DB)

CREATE TABLE IF NOT EXISTS cp_workspace (
  id text PRIMARY KEY,
  workspace_name text NOT NULL,
  status text NOT NULL DEFAULT 'active',
  created_by text,
  updated_by text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS cp_document (
  id text PRIMARY KEY,
  workspace_id text NOT NULL REFERENCES cp_workspace(id) ON DELETE CASCADE,
  doc_code text NOT NULL,
  doc_title text NOT NULL,
  current_version_no integer NOT NULL DEFAULT 0,
  published_version_no integer NOT NULL DEFAULT 0,
  is_archived boolean NOT NULL DEFAULT false,
  created_by text,
  updated_by text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (workspace_id, doc_code)
);

CREATE TABLE IF NOT EXISTS cp_document_version (
  id text PRIMARY KEY,
  document_id text NOT NULL REFERENCES cp_document(id) ON DELETE CASCADE,
  version_no integer NOT NULL,
  schema_version integer NOT NULL DEFAULT 1,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  checksum text,
  created_by text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (document_id, version_no)
);

CREATE TABLE IF NOT EXISTS cp_audit_log (
  id text PRIMARY KEY,
  entity_type text NOT NULL,
  entity_id text NOT NULL,
  action text NOT NULL,
  before_data jsonb,
  after_data jsonb,
  actor text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS cp_project_profile (
  id text PRIMARY KEY,
  project_name text,
  project_start_date date,
  planned_end_date date,
  timezone text NOT NULL DEFAULT 'Asia/Hong_Kong',
  updated_by text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS cp_deliverable_plan (
  deliverable_code text PRIMARY KEY,
  planned_week text,
  planned_due_date date,
  owner_display text,
  notes text,
  updated_by text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_cp_document_workspace ON cp_document(workspace_id);
CREATE INDEX IF NOT EXISTS idx_cp_document_version_doc ON cp_document_version(document_id, version_no DESC);
CREATE INDEX IF NOT EXISTS idx_cp_audit_log_entity ON cp_audit_log(entity_type, entity_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_cp_deliverable_plan_week ON cp_deliverable_plan(planned_week);
