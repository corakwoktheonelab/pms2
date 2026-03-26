DO $$
BEGIN
  RAISE NOTICE '▶ Starting 086_mq_message_log_enterprise.sql';
END $$;

CREATE SCHEMA IF NOT EXISTS mq;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.tables
    WHERE table_schema = 'public'
      AND table_name = 'mq_message_log'
  ) AND NOT EXISTS (
    SELECT 1
    FROM information_schema.tables
    WHERE table_schema = 'mq'
      AND table_name = 'mq_message_log'
  ) THEN
    ALTER TABLE public.mq_message_log SET SCHEMA mq;
  END IF;

  IF EXISTS (
    SELECT 1
    FROM information_schema.tables
    WHERE table_schema = 'public'
      AND table_name = 'mq_delivery_attempt'
  ) AND NOT EXISTS (
    SELECT 1
    FROM information_schema.tables
    WHERE table_schema = 'mq'
      AND table_name = 'mq_delivery_attempt'
  ) THEN
    ALTER TABLE public.mq_delivery_attempt SET SCHEMA mq;
  END IF;

  IF EXISTS (
    SELECT 1
    FROM information_schema.tables
    WHERE table_schema = 'public'
      AND table_name = 'mq_processed_message'
  ) AND NOT EXISTS (
    SELECT 1
    FROM information_schema.tables
    WHERE table_schema = 'mq'
      AND table_name = 'mq_processed_message'
  ) THEN
    ALTER TABLE public.mq_processed_message SET SCHEMA mq;
  END IF;
END $$;

-- ---------------------------------------------------------------------------
-- mq_message_log
-- Enterprise tracing / retry / ack / observability
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS mq.mq_message_log (
  id TEXT PRIMARY KEY DEFAULT gen_nano_id('mq_message_log'),

  request_id TEXT NOT NULL UNIQUE,
  correlation_id TEXT NOT NULL,
  causation_id TEXT NULL,

  event_name TEXT NOT NULL,
  event_version TEXT NOT NULL DEFAULT '1',
  message_type TEXT NOT NULL DEFAULT 'event', -- event / command / reply

  exchange_name TEXT NULL,
  routing_key TEXT NULL,
  queue_name TEXT NULL,

  source_service TEXT NOT NULL,
  target_service TEXT NULL,
  producer_instance TEXT NULL,
  consumer_instance TEXT NULL,

  tenant_id TEXT NULL,
  tenant_code TEXT NULL,
  company_id TEXT NULL,
  user_id TEXT NULL,
  business_object_id TEXT NULL,
  workflow_instance_id TEXT NULL,

  request_payload JSONB NULL,
  response_payload JSONB NULL,
  headers JSONB NOT NULL DEFAULT '{}'::jsonb,

  publish_status TEXT NOT NULL DEFAULT 'pending',   -- pending / published / failed
  process_status TEXT NOT NULL DEFAULT 'pending',   -- pending / processing / succeeded / failed / dead_lettered / cancelled
  ack_status TEXT NOT NULL DEFAULT 'pending',       -- pending / acked / nacked / requeued

  retry_count INT NOT NULL DEFAULT 0,
  max_retry_count INT NOT NULL DEFAULT 5,

  error_code TEXT NULL,
  error_message TEXT NULL,
  error_detail JSONB NULL,
  last_error_at TIMESTAMPTZ NULL,

  published_at TIMESTAMPTZ NULL,
  first_consumed_at TIMESTAMPTZ NULL,
  last_consumed_at TIMESTAMPTZ NULL,
  completed_at TIMESTAMPTZ NULL,
  expires_at TIMESTAMPTZ NULL,

  created_by TEXT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_by TEXT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_by TEXT NULL,
  deleted_at TIMESTAMPTZ NULL,
  is_deleted BOOLEAN NOT NULL DEFAULT FALSE
);

ALTER TABLE mq.mq_message_log
  ADD COLUMN IF NOT EXISTS producer_instance TEXT NULL,
  ADD COLUMN IF NOT EXISTS consumer_instance TEXT NULL,
  ADD COLUMN IF NOT EXISTS company_id TEXT NULL,
  ADD COLUMN IF NOT EXISTS workflow_instance_id TEXT NULL,
  ADD COLUMN IF NOT EXISTS expires_at TIMESTAMPTZ NULL;

COMMENT ON TABLE mq.mq_message_log IS
  'Enterprise MQ message ledger for tracing, retry, ack status, and observability';

COMMENT ON COLUMN mq.mq_message_log.request_id IS
  'Application-level request identifier carried across services';

COMMENT ON COLUMN mq.mq_message_log.correlation_id IS
  'Correlation identifier for end-to-end tracing across service boundaries';

COMMENT ON COLUMN mq.mq_message_log.causation_id IS
  'Parent event / command id that caused this message';

-- ---------------------------------------------------------------------------
-- mq_delivery_attempt
-- One row per consume / retry attempt
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS mq.mq_delivery_attempt (
  id TEXT PRIMARY KEY DEFAULT gen_nano_id('mq_delivery_attempt'),
  message_log_id TEXT NOT NULL,
  attempt_no INT NOT NULL,

  queue_name TEXT NULL,
  consumer_service TEXT NOT NULL,
  consumer_instance TEXT NULL,

  delivery_tag TEXT NULL,
  redelivered BOOLEAN NOT NULL DEFAULT FALSE,

  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  finished_at TIMESTAMPTZ NULL,

  result_status TEXT NOT NULL DEFAULT 'processing', -- processing / succeeded / failed / nacked / requeued / dead_lettered
  ack_status TEXT NOT NULL DEFAULT 'pending',       -- pending / acked / nacked

  error_code TEXT NULL,
  error_message TEXT NULL,
  error_detail JSONB NULL,

  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT fk_mq_delivery_attempt_message_log
    FOREIGN KEY (message_log_id)
    REFERENCES mq.mq_message_log(id)
    ON DELETE CASCADE,

  CONSTRAINT uq_mq_delivery_attempt UNIQUE (message_log_id, attempt_no)
);

COMMENT ON TABLE mq.mq_delivery_attempt IS
  'Records each consumer delivery / retry attempt for a message';

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'fk_mq_delivery_attempt'
      AND conrelid = 'mq.mq_delivery_attempt'::regclass
  ) AND NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'fk_mq_delivery_attempt_message_log'
      AND conrelid = 'mq.mq_delivery_attempt'::regclass
  ) THEN
    ALTER TABLE mq.mq_delivery_attempt
      RENAME CONSTRAINT fk_mq_delivery_attempt TO fk_mq_delivery_attempt_message_log;
  END IF;
END $$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'uq_mq_attempt'
      AND conrelid = 'mq.mq_delivery_attempt'::regclass
  ) AND NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'uq_mq_delivery_attempt'
      AND conrelid = 'mq.mq_delivery_attempt'::regclass
  ) THEN
    ALTER TABLE mq.mq_delivery_attempt
      RENAME CONSTRAINT uq_mq_attempt TO uq_mq_delivery_attempt;
  END IF;
END $$;

-- ---------------------------------------------------------------------------
-- mq_processed_message
-- Consumer idempotency guard
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS mq.mq_processed_message (
  id TEXT PRIMARY KEY DEFAULT gen_nano_id('mq_processed_message'),
  consumer_service TEXT NOT NULL,
  request_id TEXT NOT NULL,
  correlation_id TEXT NOT NULL,
  processed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  result_hash TEXT NULL,
  status TEXT NOT NULL DEFAULT 'processed',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT uq_mq_processed_message UNIQUE (consumer_service, request_id)
);

ALTER TABLE mq.mq_processed_message
  ADD COLUMN IF NOT EXISTS result_hash TEXT NULL,
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

COMMENT ON TABLE mq.mq_processed_message IS
  'Consumer idempotency table to prevent duplicate processing under at-least-once delivery';

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'uq_mq_processed'
      AND conrelid = 'mq.mq_processed_message'::regclass
  ) AND NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'uq_mq_processed_message'
      AND conrelid = 'mq.mq_processed_message'::regclass
  ) THEN
    ALTER TABLE mq.mq_processed_message
      RENAME CONSTRAINT uq_mq_processed TO uq_mq_processed_message;
  END IF;
END $$;

-- ---------------------------------------------------------------------------
-- indexes
-- ---------------------------------------------------------------------------
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_indexes
    WHERE schemaname = 'mq'
      AND indexname = 'idx_mq_message_correlation'
  ) AND NOT EXISTS (
    SELECT 1
    FROM pg_indexes
    WHERE schemaname = 'mq'
      AND indexname = 'idx_mq_message_log_correlation_id'
  ) THEN
    ALTER INDEX mq.idx_mq_message_correlation
      RENAME TO idx_mq_message_log_correlation_id;
  END IF;
END $$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_indexes
    WHERE schemaname = 'mq'
      AND indexname = 'idx_mq_message_status'
  ) AND NOT EXISTS (
    SELECT 1
    FROM pg_indexes
    WHERE schemaname = 'mq'
      AND indexname = 'idx_mq_message_log_process_status_created_at'
  ) THEN
    ALTER INDEX mq.idx_mq_message_status
      RENAME TO idx_mq_message_log_process_status_created_at;
  END IF;
END $$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_indexes
    WHERE schemaname = 'mq'
      AND indexname = 'idx_mq_message_tenant'
  ) AND NOT EXISTS (
    SELECT 1
    FROM pg_indexes
    WHERE schemaname = 'mq'
      AND indexname = 'idx_mq_message_log_tenant_code_created_at'
  ) THEN
    ALTER INDEX mq.idx_mq_message_tenant
      RENAME TO idx_mq_message_log_tenant_code_created_at;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_mq_message_log_correlation_id
  ON mq.mq_message_log(correlation_id);

CREATE INDEX IF NOT EXISTS idx_mq_message_log_request_id
  ON mq.mq_message_log(request_id);

CREATE INDEX IF NOT EXISTS idx_mq_message_log_tenant_code_created_at
  ON mq.mq_message_log(tenant_code, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_mq_message_log_process_status_created_at
  ON mq.mq_message_log(process_status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_mq_message_log_event_name_created_at
  ON mq.mq_message_log(event_name, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_mq_message_log_source_service_created_at
  ON mq.mq_message_log(source_service, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_mq_message_log_business_object_id
  ON mq.mq_message_log(business_object_id);

CREATE INDEX IF NOT EXISTS idx_mq_delivery_attempt_message_log_id
  ON mq.mq_delivery_attempt(message_log_id);

CREATE INDEX IF NOT EXISTS idx_mq_delivery_attempt_consumer_service_started_at
  ON mq.mq_delivery_attempt(consumer_service, started_at DESC);

CREATE INDEX IF NOT EXISTS idx_mq_processed_message_consumer_request
  ON mq.mq_processed_message(consumer_service, request_id);

CREATE INDEX IF NOT EXISTS idx_mq_message_log_failed_only
  ON mq.mq_message_log(created_at DESC)
  WHERE process_status = 'failed';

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

DROP TRIGGER IF EXISTS trg_mq_message_log_set_updated_at ON mq.mq_message_log;

CREATE TRIGGER trg_mq_message_log_set_updated_at
BEFORE UPDATE ON mq.mq_message_log
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

DO $$
BEGIN
  RAISE NOTICE '✓ 086_mq_message_log_enterprise.sql completed successfully';
END $$;
