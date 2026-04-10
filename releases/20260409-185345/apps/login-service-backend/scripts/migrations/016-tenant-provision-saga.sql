-- Add persistent tenant provisioning saga tables.
-- Safe to run multiple times.

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'tenant_provision_saga_status_enum') THEN
    CREATE TYPE tenant_provision_saga_status_enum AS ENUM (
      'running',
      'completed',
      'failed',
      'cancelled'
    );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'tenant_provision_saga_step_status_enum') THEN
    CREATE TYPE tenant_provision_saga_step_status_enum AS ENUM (
      'pending',
      'processing',
      'completed',
      'failed',
      'skipped'
    );
  END IF;
END;
$$;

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

ALTER TABLE public.tenant_provision_saga
  ADD COLUMN IF NOT EXISTS request_id VARCHAR(100),
  ADD COLUMN IF NOT EXISTS tenant_id VARCHAR(100),
  ADD COLUMN IF NOT EXISTS tenant_code VARCHAR(50),
  ADD COLUMN IF NOT EXISTS company_code VARCHAR(50),
  ADD COLUMN IF NOT EXISTS current_step VARCHAR(50),
  ADD COLUMN IF NOT EXISTS context_payload JSONB,
  ADD COLUMN IF NOT EXISTS last_error_code VARCHAR(100),
  ADD COLUMN IF NOT EXISTS last_error_message TEXT,
  ADD COLUMN IF NOT EXISTS retry_count INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS completed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS failed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS created_by VARCHAR(100),
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS updated_by VARCHAR(100),
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS deleted_by VARCHAR(100),
  ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS is_deleted BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE public.tenant_provision_saga
  ALTER COLUMN status TYPE tenant_provision_saga_status_enum
  USING status::tenant_provision_saga_status_enum;

ALTER TABLE public.tenant_provision_saga
  ALTER COLUMN status SET DEFAULT 'running';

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
  saga_id VARCHAR(100) NOT NULL,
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
  is_deleted BOOLEAN NOT NULL DEFAULT FALSE
);

ALTER TABLE public.tenant_provision_saga_step
  ADD COLUMN IF NOT EXISTS status tenant_provision_saga_step_status_enum DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS attempt_count INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS idempotency_key VARCHAR(200),
  ADD COLUMN IF NOT EXISTS input_payload JSONB,
  ADD COLUMN IF NOT EXISTS output_payload JSONB,
  ADD COLUMN IF NOT EXISTS error_message TEXT,
  ADD COLUMN IF NOT EXISTS started_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS completed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS failed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS created_by VARCHAR(100),
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS updated_by VARCHAR(100),
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS deleted_by VARCHAR(100),
  ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS is_deleted BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE public.tenant_provision_saga_step
  ALTER COLUMN status TYPE tenant_provision_saga_step_status_enum
  USING status::tenant_provision_saga_step_status_enum;

ALTER TABLE public.tenant_provision_saga_step
  ALTER COLUMN status SET DEFAULT 'pending';

ALTER TABLE public.tenant_provision_saga_step
  ALTER COLUMN idempotency_key SET NOT NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'fk_tenant_provision_saga_step_saga'
  ) THEN
    ALTER TABLE public.tenant_provision_saga_step
      ADD CONSTRAINT fk_tenant_provision_saga_step_saga
      FOREIGN KEY (saga_id)
      REFERENCES public.tenant_provision_saga(id)
      ON DELETE CASCADE;
  END IF;
END;
$$;

CREATE UNIQUE INDEX IF NOT EXISTS uq_tenant_provision_saga_step
  ON public.tenant_provision_saga_step(saga_id, step_name);

CREATE UNIQUE INDEX IF NOT EXISTS uq_tenant_provision_saga_step_idempotency
  ON public.tenant_provision_saga_step(idempotency_key);

CREATE INDEX IF NOT EXISTS idx_tenant_provision_saga_step_saga_id
  ON public.tenant_provision_saga_step(saga_id);

CREATE INDEX IF NOT EXISTS idx_tenant_provision_saga_step_status
  ON public.tenant_provision_saga_step(status);

CREATE INDEX IF NOT EXISTS idx_tenant_provision_saga_step_name
  ON public.tenant_provision_saga_step(step_name);
