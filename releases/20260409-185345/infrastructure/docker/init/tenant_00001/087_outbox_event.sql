DO $$
BEGIN
  RAISE NOTICE '▶ Starting 087_outbox_event.sql';
END $$;

CREATE SCHEMA IF NOT EXISTS mq;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.tables
    WHERE table_schema = 'public'
      AND table_name = 'outbox_event'
  ) AND NOT EXISTS (
    SELECT 1
    FROM information_schema.tables
    WHERE table_schema = 'mq'
      AND table_name = 'outbox_event'
  ) THEN
    ALTER TABLE public.outbox_event SET SCHEMA mq;
  END IF;
END $$;

-- ---------------------------------------------------------------------------
-- outbox_event
-- Producer-side transactional outbox
-- To be written in the SAME DB transaction as business data
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS mq.outbox_event (
  id TEXT PRIMARY KEY DEFAULT gen_nano_id('outbox_event'),

  aggregate_type TEXT NOT NULL,
  aggregate_id TEXT NOT NULL,

  event_name TEXT NOT NULL,
  event_version TEXT NOT NULL DEFAULT '1',
  message_type TEXT NOT NULL DEFAULT 'event',

  request_id TEXT NOT NULL UNIQUE,
  correlation_id TEXT NOT NULL,
  causation_id TEXT NULL,

  source_service TEXT NOT NULL,
  target_service TEXT NULL,

  tenant_id TEXT NULL,
  tenant_code TEXT NULL,
  company_id TEXT NULL,
  user_id TEXT NULL,
  business_object_id TEXT NULL,

  exchange_name TEXT NULL,
  routing_key TEXT NULL,
  queue_name TEXT NULL,

  headers JSONB NOT NULL DEFAULT '{}'::jsonb,
  payload JSONB NOT NULL,

  status TEXT NOT NULL DEFAULT 'pending',
  retry_count INT NOT NULL DEFAULT 0,
  max_retry_count INT NOT NULL DEFAULT 10,

  available_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  locked_at TIMESTAMPTZ NULL,
  locked_by TEXT NULL,

  published_at TIMESTAMPTZ NULL,
  last_error_at TIMESTAMPTZ NULL,
  error_code TEXT NULL,
  error_message TEXT NULL,
  error_detail JSONB NULL,

  created_by TEXT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_by TEXT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_by TEXT NULL,
  deleted_at TIMESTAMPTZ NULL,
  is_deleted BOOLEAN NOT NULL DEFAULT FALSE
);

COMMENT ON TABLE mq.outbox_event IS
  'Transactional outbox table. Must be written in the same DB transaction as business data.';

COMMENT ON COLUMN mq.outbox_event.aggregate_type IS
  'Business aggregate / table name, e.g. tenant_user_request';

COMMENT ON COLUMN mq.outbox_event.aggregate_id IS
  'Business aggregate primary key';

COMMENT ON COLUMN mq.outbox_event.request_id IS
  'Application-level request identifier carried to MQ';

COMMENT ON COLUMN mq.outbox_event.correlation_id IS
  'Tracing identifier shared across service boundaries';

-- ---------------------------------------------------------------------------
-- indexes
-- ---------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_outbox_event_status_available_at
  ON mq.outbox_event(status, available_at, created_at);

CREATE INDEX IF NOT EXISTS idx_outbox_event_aggregate
  ON mq.outbox_event(aggregate_type, aggregate_id);

CREATE INDEX IF NOT EXISTS idx_outbox_event_correlation_id
  ON mq.outbox_event(correlation_id);

CREATE INDEX IF NOT EXISTS idx_outbox_event_tenant_code_created_at
  ON mq.outbox_event(tenant_code, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_outbox_event_pending_only
  ON mq.outbox_event(available_at, created_at)
  WHERE status IN ('pending', 'failed');

-- ---------------------------------------------------------------------------
-- updated_at trigger
-- ---------------------------------------------------------------------------
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_proc
    WHERE proname = 'set_updated_at'
      AND pg_function_is_visible(oid)
  ) THEN
    EXECUTE $fn$
      CREATE FUNCTION public.set_updated_at()
      RETURNS TRIGGER AS $BODY$
      BEGIN
        NEW.updated_at = NOW();
        RETURN NEW;
      END;
      $BODY$ LANGUAGE plpgsql
    $fn$;
  END IF;
END $$;

DROP TRIGGER IF EXISTS trg_outbox_event_set_updated_at ON mq.outbox_event;

CREATE TRIGGER trg_outbox_event_set_updated_at
BEFORE UPDATE ON mq.outbox_event
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

DO $$
BEGIN
  RAISE NOTICE '✓ 087_outbox_event.sql completed successfully';
END $$;
