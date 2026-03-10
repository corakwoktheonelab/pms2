-- Audit log
CREATE TABLE IF NOT EXISTS central_audit_logs (
  id           VARCHAR(100) PRIMARY KEY
                 DEFAULT gen_nano_id('central_audit_logs'),

  tenant_id    VARCHAR(100)
                 REFERENCES tenant_registries(id) ON DELETE SET NULL,

  event_type   TEXT NOT NULL,
  summary      TEXT,
  event_time   TIMESTAMPTZ NOT NULL DEFAULT now(),

  metadata     JSONB DEFAULT '{}'::jsonb,

  -- immutable audit metadata
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by   VARCHAR(100)
);

COMMENT ON TABLE central_audit_logs IS
  'Tracks applied. Maintained centrally in the central_db.';
