DO $$
BEGIN
  RAISE NOTICE '▶ Starting 085_mq_message_log_enterprise.sql';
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

CREATE TABLE IF NOT EXISTS mq.mq_message_log (
  id TEXT PRIMARY KEY DEFAULT gen_nano_id('mq_message_log'),

  request_id TEXT NOT NULL UNIQUE,
  correlation_id TEXT NOT NULL,
  causation_id TEXT NULL,

  event_name TEXT NOT NULL,
  event_version TEXT NOT NULL DEFAULT '1',
  message_type TEXT NOT NULL DEFAULT 'event',

  exchange_name TEXT NULL,
  routing_key TEXT NULL,
  queue_name TEXT NULL,

  source_service TEXT NOT NULL,
  target_service TEXT NULL,

  tenant_id TEXT NULL,
  tenant_code TEXT NULL,
  user_id TEXT NULL,
  business_object_id TEXT NULL,

  request_payload JSONB NULL,
  response_payload JSONB NULL,
  headers JSONB NOT NULL DEFAULT '{}'::jsonb,

  publish_status TEXT NOT NULL DEFAULT 'pending',
  process_status TEXT NOT NULL DEFAULT 'pending',
  ack_status TEXT NOT NULL DEFAULT 'pending',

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

  created_by TEXT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_by TEXT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_by TEXT NULL,
  deleted_at TIMESTAMPTZ NULL,
  is_deleted BOOLEAN NOT NULL DEFAULT FALSE
);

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

  result_status TEXT NOT NULL DEFAULT 'processing',
  ack_status TEXT NOT NULL DEFAULT 'pending',

  error_code TEXT NULL,
  error_message TEXT NULL,
  error_detail JSONB NULL,

  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT fk_mq_delivery_attempt
    FOREIGN KEY (message_log_id) REFERENCES mq.mq_message_log(id) ON DELETE CASCADE,

  CONSTRAINT uq_mq_attempt UNIQUE (message_log_id, attempt_no)
);

CREATE TABLE IF NOT EXISTS mq.mq_processed_message (
  id TEXT PRIMARY KEY DEFAULT gen_nano_id('mq_processed_message'),
  consumer_service TEXT NOT NULL,
  request_id TEXT NOT NULL,
  correlation_id TEXT NOT NULL,

  processed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  status TEXT NOT NULL DEFAULT 'processed',

  CONSTRAINT uq_mq_processed UNIQUE (consumer_service, request_id)
);

CREATE INDEX IF NOT EXISTS idx_mq_message_correlation
  ON mq.mq_message_log(correlation_id);

CREATE INDEX IF NOT EXISTS idx_mq_message_status
  ON mq.mq_message_log(process_status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_mq_message_tenant
  ON mq.mq_message_log(tenant_code, created_at DESC);

DO $$
BEGIN
  RAISE NOTICE '✓ 085_mq_message_log_enterprise.sql completed successfully';
END $$;
