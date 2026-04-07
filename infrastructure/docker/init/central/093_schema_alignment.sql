DO $$
BEGIN
  RAISE NOTICE '▶ Starting 093_schema_alignment.sql';
END $$;

ALTER TABLE IF EXISTS public.tenant_user_approval_request
  ADD COLUMN IF NOT EXISTS batch_id VARCHAR(100);

CREATE INDEX IF NOT EXISTS idx_approval_batch_id
  ON public.tenant_user_approval_request(batch_id);

ALTER TABLE IF EXISTS public.central_audit_logs
  ADD COLUMN IF NOT EXISTS event_type TEXT,
  ADD COLUMN IF NOT EXISTS summary TEXT,
  ADD COLUMN IF NOT EXISTS event_time TIMESTAMPTZ DEFAULT now(),
  ADD COLUMN IF NOT EXISTS metadata JSONB DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS user_id TEXT,
  ADD COLUMN IF NOT EXISTS action TEXT,
  ADD COLUMN IF NOT EXISTS entity_type TEXT,
  ADD COLUMN IF NOT EXISTS entity_id TEXT,
  ADD COLUMN IF NOT EXISTS workflow_type TEXT,
  ADD COLUMN IF NOT EXISTS table_name TEXT,
  ADD COLUMN IF NOT EXISTS record_id TEXT,
  ADD COLUMN IF NOT EXISTS old_data JSONB,
  ADD COLUMN IF NOT EXISTS new_data JSONB,
  ADD COLUMN IF NOT EXISTS details JSONB,
  ADD COLUMN IF NOT EXISTS compliance_flags TEXT[] DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN IF NOT EXISTS description TEXT,
  ADD COLUMN IF NOT EXISTS performed_by TEXT,
  ADD COLUMN IF NOT EXISTS performed_at TIMESTAMPTZ DEFAULT now(),
  ADD COLUMN IF NOT EXISTS ip_address TEXT,
  ADD COLUMN IF NOT EXISTS user_agent TEXT,
  ADD COLUMN IF NOT EXISTS session_id TEXT,
  ADD COLUMN IF NOT EXISTS updated_by VARCHAR(100),
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT now(),
  ADD COLUMN IF NOT EXISTS deleted_by VARCHAR(100),
  ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;

UPDATE public.central_audit_logs
SET
  user_id = COALESCE(user_id, performed_by, created_by, metadata ->> 'userId'),
  action = COALESCE(NULLIF(action, ''), NULLIF(LOWER(event_type), ''), 'legacy'),
  entity_type = COALESCE(NULLIF(entity_type, ''), NULLIF(metadata ->> 'entityType', ''), 'audit_log'),
  entity_id = COALESCE(NULLIF(entity_id, ''), NULLIF(record_id, ''), NULLIF(metadata ->> 'entityId', '')),
  workflow_type = COALESCE(NULLIF(workflow_type, ''), NULLIF(metadata ->> 'workflowType', ''), 'legacy'),
  table_name = COALESCE(NULLIF(table_name, ''), NULLIF(metadata ->> 'table', ''), 'central_audit_logs'),
  record_id = COALESCE(NULLIF(record_id, ''), NULLIF(metadata ->> 'recordId', ''), NULLIF(metadata ->> 'entityId', '')),
  details = COALESCE(details, metadata, '{}'::jsonb),
  compliance_flags = COALESCE(compliance_flags, ARRAY[]::TEXT[]),
  description = COALESCE(description, summary),
  performed_by = COALESCE(performed_by, created_by, metadata ->> 'userId'),
  performed_at = COALESCE(performed_at, event_time, created_at, now()),
  updated_at = COALESCE(updated_at, created_at, now())
WHERE
  user_id IS NULL
  OR action IS NULL
  OR entity_type IS NULL
  OR workflow_type IS NULL
  OR table_name IS NULL
  OR details IS NULL
  OR compliance_flags IS NULL
  OR performed_at IS NULL
  OR updated_at IS NULL;

ALTER TABLE public.central_audit_logs
  ALTER COLUMN action SET DEFAULT 'legacy',
  ALTER COLUMN entity_type SET DEFAULT 'audit_log',
  ALTER COLUMN workflow_type SET DEFAULT 'legacy',
  ALTER COLUMN table_name SET DEFAULT 'central_audit_logs',
  ALTER COLUMN compliance_flags SET DEFAULT ARRAY[]::TEXT[],
  ALTER COLUMN performed_at SET DEFAULT now(),
  ALTER COLUMN updated_at SET DEFAULT now();

ALTER TABLE public.central_audit_logs
  ALTER COLUMN action SET NOT NULL,
  ALTER COLUMN entity_type SET NOT NULL,
  ALTER COLUMN workflow_type SET NOT NULL,
  ALTER COLUMN table_name SET NOT NULL,
  ALTER COLUMN compliance_flags SET NOT NULL,
  ALTER COLUMN performed_at SET NOT NULL,
  ALTER COLUMN updated_at SET NOT NULL;

CREATE INDEX IF NOT EXISTS idx_central_audit_logs_tenant_id
  ON public.central_audit_logs(tenant_id);

CREATE INDEX IF NOT EXISTS idx_central_audit_logs_performed_at
  ON public.central_audit_logs(performed_at);

CREATE INDEX IF NOT EXISTS idx_central_audit_logs_user_id
  ON public.central_audit_logs(user_id);

CREATE INDEX IF NOT EXISTS idx_central_audit_logs_workflow_type
  ON public.central_audit_logs(workflow_type);

CREATE INDEX IF NOT EXISTS idx_central_audit_logs_action
  ON public.central_audit_logs(action);

DO $$
BEGIN
  RAISE NOTICE '▶ END of 093_schema_alignment.sql';
END $$;
