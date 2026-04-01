/* 
 * Migration Script: 088_mq_message_log.sql
 * Description: Enterprise MQ message logging, tracing, retry, observability
 */

DO $$
BEGIN
  RAISE NOTICE '▶ Starting 088_mq_message_log.sql';
END $$;

-- ---------------------------------------------------------------------------
-- Schema
-- ---------------------------------------------------------------------------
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
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS mq.mq_message_log (
  id TEXT PRIMARY KEY DEFAULT gen_nano_id('mq_msg'),

  request_id TEXT NOT NULL,
  correlation_id TEXT NOT NULL,
  causation_id TEXT,

  event_name TEXT NOT NULL,
  event_version TEXT NOT NULL DEFAULT '1',
  message_type TEXT NOT NULL DEFAULT 'event',

  exchange_name TEXT,
  routing_key TEXT,
  queue_name TEXT,

  source_service TEXT NOT NULL,
  target_service TEXT,
  producer_instance TEXT,
  consumer_instance TEXT,

  tenant_id TEXT,
  tenant_code TEXT,
  company_id TEXT,
  user_id TEXT,
  business_object_id TEXT,
  workflow_instance_id TEXT,

  request_payload JSONB,
  response_payload JSONB,
  headers JSONB NOT NULL DEFAULT '{}'::jsonb,

  publish_status TEXT NOT NULL DEFAULT 'pending',
  process_status TEXT NOT NULL DEFAULT 'pending',
  ack_status TEXT NOT NULL DEFAULT 'pending',

  retry_count INT NOT NULL DEFAULT 0,
  max_retry_count INT NOT NULL DEFAULT 5,

  error_code TEXT,
  error_message TEXT,
  error_detail JSONB,
  last_error_at TIMESTAMPTZ,

  published_at TIMESTAMPTZ,
  first_consumed_at TIMESTAMPTZ,
  last_consumed_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,

  created_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_by TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_by TEXT,
  deleted_at TIMESTAMPTZ,
  is_deleted BOOLEAN NOT NULL DEFAULT FALSE
);

ALTER TABLE mq.mq_message_log
  ALTER COLUMN id SET DEFAULT gen_nano_id('mq_msg');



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
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS mq.mq_delivery_attempt (
  id TEXT PRIMARY KEY DEFAULT gen_nano_id('mq_attempt'),
  message_log_id TEXT NOT NULL,
  attempt_no INT NOT NULL,

  queue_name TEXT,
  consumer_service TEXT NOT NULL,
  consumer_instance TEXT,

  delivery_tag TEXT,
  redelivered BOOLEAN NOT NULL DEFAULT FALSE,

  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  finished_at TIMESTAMPTZ,

  result_status TEXT NOT NULL DEFAULT 'processing',
  ack_status TEXT NOT NULL DEFAULT 'pending',

  error_code TEXT,
  error_message TEXT,
  error_detail JSONB,

  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT fk_mq_delivery_attempt_message_log
    FOREIGN KEY (message_log_id)
    REFERENCES mq.mq_message_log(id)
    ON DELETE CASCADE,

  CONSTRAINT uq_mq_delivery_attempt UNIQUE (message_log_id, attempt_no)
);

ALTER TABLE mq.mq_delivery_attempt
  ALTER COLUMN id SET DEFAULT gen_nano_id('mq_attempt');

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
-- mq_processed_message (idempotency)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS mq.mq_processed_message (
  id TEXT PRIMARY KEY DEFAULT gen_nano_id('mq_processed'),
  consumer_service TEXT NOT NULL,
  request_id TEXT NOT NULL,
  correlation_id TEXT NOT NULL,

  processed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  result_hash TEXT,
  status TEXT NOT NULL DEFAULT 'processed',

  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT uq_mq_processed_message UNIQUE (consumer_service, request_id)
);

ALTER TABLE mq.mq_processed_message
  ALTER COLUMN id SET DEFAULT gen_nano_id('mq_processed');

ALTER TABLE mq.mq_processed_message
  ADD COLUMN IF NOT EXISTS result_hash TEXT NULL,
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

COMMENT ON TABLE mq.mq_processed_message IS
  'Idempotency guard for at-least-once delivery';

-- ---------------------------------------------------------------------------
-- Indexes
-- ---------------------------------------------------------------------------
-- mq_request_log indexes for common query patterns (by tenant, status, time)
CREATE INDEX IF NOT EXISTS idx_mq_request_log_tenant_code
  ON mq.mq_request_log (tenant_code);
CREATE INDEX IF NOT EXISTS idx_mq_request_log_status
  ON mq.mq_request_log (status); 
CREATE INDEX IF NOT EXISTS idx_mq_request_log_created_at
  ON mq.mq_request_log (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_mq_request_log_correlation_id
  ON mq.mq_request_log (correlation_id);

-- mq_message_log indexes for common query patterns (by tenant, status, event, source/target service, time)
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

CREATE INDEX IF NOT EXISTS idx_mq_message_log_target_service_created_at
  ON mq.mq_message_log(target_service, created_at DESC);

-- mq_delivery_attempt indexes for common query patterns (by message_log_id, consumer_service, time)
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
CREATE OR REPLACE FUNCTION mq.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $fn$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$fn$;
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $BODY$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$BODY$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_mq_message_log_set_updated_at ON mq.mq_message_log;

CREATE TRIGGER trg_mq_message_log_set_updated_at
BEFORE UPDATE ON mq.mq_message_log
FOR EACH ROW
EXECUTE FUNCTION mq.set_updated_at();

DO $$
BEGIN
  RAISE NOTICE '✓ 088_mq_message_log.sql completed successfully';
END $$;
