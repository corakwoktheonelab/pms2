DO $$
BEGIN
  RAISE NOTICE '▶ Starting 092_upgrade_saga.sql';
END $$;


CREATE TABLE IF NOT EXISTS public.tenant_provision_saga (
  id VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('tenant_provision_saga'),
  saga_type VARCHAR(50) NOT NULL,
  request_id VARCHAR(100),
  tenant_id VARCHAR(100),
  tenant_code VARCHAR(50),
  company_code VARCHAR(50),
  status tenant_provision_saga_status_enum NOT NULL DEFAULT 'running',
  current_step VARCHAR(50),
  context_payload JSONB,
  last_error_code VARCHAR(100),
  last_error_message TEXT,
  retry_count INTEGER NOT NULL DEFAULT 0,
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at TIMESTAMPTZ,
  failed_at TIMESTAMPTZ,
  created_by VARCHAR(100),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by VARCHAR(100),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_by VARCHAR(100),
  deleted_at TIMESTAMPTZ,
  is_deleted BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE INDEX IF NOT EXISTS idx_tenant_provision_saga_request_id
  ON public.tenant_provision_saga(request_id);

CREATE INDEX IF NOT EXISTS idx_tenant_provision_saga_tenant_id
  ON public.tenant_provision_saga(tenant_id);

CREATE INDEX IF NOT EXISTS idx_tenant_provision_saga_tenant_code
  ON public.tenant_provision_saga(tenant_code);

CREATE INDEX IF NOT EXISTS idx_tenant_provision_saga_company_code
  ON public.tenant_provision_saga(company_code);

CREATE INDEX IF NOT EXISTS idx_tenant_provision_saga_status
  ON public.tenant_provision_saga(status);

CREATE TABLE IF NOT EXISTS public.tenant_provision_saga_step (
  id VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('tenant_provision_saga_step'),
  saga_id VARCHAR(100) NOT NULL
    REFERENCES public.tenant_provision_saga(id) ON DELETE CASCADE,
  step_name VARCHAR(50) NOT NULL,
  status tenant_provision_saga_step_status_enum NOT NULL DEFAULT 'pending',
  attempt_count INTEGER NOT NULL DEFAULT 0,
  idempotency_key VARCHAR(200) NOT NULL,
  input_payload JSONB,
  output_payload JSONB,
  error_message TEXT,
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  failed_at TIMESTAMPTZ,
  created_by VARCHAR(100),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by VARCHAR(100),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_by VARCHAR(100),
  deleted_at TIMESTAMPTZ,
  is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
  CONSTRAINT uq_tenant_provision_saga_step UNIQUE (saga_id, step_name),
  CONSTRAINT uq_tenant_provision_saga_step_idempotency UNIQUE (idempotency_key)
);

CREATE INDEX IF NOT EXISTS idx_tenant_provision_saga_step_saga_id
  ON public.tenant_provision_saga_step(saga_id);

CREATE INDEX IF NOT EXISTS idx_tenant_provision_saga_step_status
  ON public.tenant_provision_saga_step(status);

CREATE INDEX IF NOT EXISTS idx_tenant_provision_saga_step_name
  ON public.tenant_provision_saga_step(step_name);




ALTER TABLE public.tenant_registry
ADD COLUMN IF NOT EXISTS tenant_db_name VARCHAR(100);

CREATE INDEX IF NOT EXISTS idx_tenant_registry_tenant_db_name
ON public.tenant_registry(tenant_db_name);

DO $$
BEGIN
  RAISE NOTICE '▶ END of 092_upgrade_saga.sql';
END $$;