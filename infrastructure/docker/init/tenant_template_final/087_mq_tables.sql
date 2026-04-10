-- ============================================================================
-- 087_mq_tables.sql
-- Tenant DB — Full MQ infrastructure (aligned with central DB lims_central_db)
-- Replaces the former 087_outbox_event.sql
-- ============================================================================
DO $$
BEGIN
  RAISE NOTICE '▶ Starting 087_mq_tables.sql';
END $$;

-- ---------------------------------------------------------------------------
-- 0. Schema
-- ---------------------------------------------------------------------------
CREATE SCHEMA IF NOT EXISTS mq;

-- ---------------------------------------------------------------------------
-- 0a. Enum: mq_status  (used by mq_request_log.status)
-- ---------------------------------------------------------------------------
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'mq_status') THEN
    CREATE TYPE mq_status AS ENUM (
      'queued',
      'published',
      'consumed',
      'success',
      'failed',
      'timeout'
    );
  END IF;
END $$;

-- ---------------------------------------------------------------------------
-- 0b. Functions in mq schema
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION mq.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION mq.prevent_request_log_publish()
RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION
    'mq_request_log is deprecated for MQ publishing. Use mq_outbox.';
END;
$$ LANGUAGE plpgsql;

-- ---------------------------------------------------------------------------
-- 0c. Migrate legacy outbox_event if it exists
-- ---------------------------------------------------------------------------
DO $$
BEGIN
  -- Drop the old table in mq schema if it was created by 087_outbox_event.sql
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'mq' AND table_name = 'outbox_event'
  ) THEN
    DROP TABLE mq.outbox_event CASCADE;
    RAISE NOTICE '  ↳ Dropped legacy mq.outbox_event';
  END IF;
  -- Also drop from public if it was left there
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'outbox_event'
  ) THEN
    DROP TABLE public.outbox_event CASCADE;
    RAISE NOTICE '  ↳ Dropped legacy public.outbox_event';
  END IF;
END $$;

-- ===========================================================================
-- 1. mq_outbox — Producer-side transactional outbox
-- ===========================================================================
CREATE TABLE IF NOT EXISTS mq.mq_outbox (
  id                  TEXT        NOT NULL DEFAULT gen_nano_id('mq_outbox') PRIMARY KEY,
  request_id          TEXT        NOT NULL UNIQUE,
  correlation_id      TEXT        NOT NULL,
  causation_id        TEXT        NULL,

  event_name          TEXT        NOT NULL,
  event_version       TEXT        NOT NULL DEFAULT '1',
  message_type        TEXT        NOT NULL DEFAULT 'command',

  exchange_name       TEXT        NULL,
  routing_key         TEXT        NULL,
  queue_name          TEXT        NULL,

  source_service      TEXT        NOT NULL,
  target_service      TEXT        NULL,
  producer_instance   TEXT        NULL,

  tenant_id           TEXT        NULL,
  tenant_code         TEXT        NULL,
  company_id          TEXT        NULL,
  user_id             TEXT        NULL,
  business_object_id  TEXT        NULL,

  headers             JSONB       NOT NULL DEFAULT '{}'::jsonb,
  payload             JSONB       NOT NULL,

  publish_status      TEXT        NOT NULL DEFAULT 'pending',
  retry_count         INT         NOT NULL DEFAULT 0,
  max_retry_count     INT         NOT NULL DEFAULT 10,

  available_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  locked_at           TIMESTAMPTZ NULL,
  locked_by           TEXT        NULL,
  published_at        TIMESTAMPTZ NULL,
  last_error_at       TIMESTAMPTZ NULL,
  error_code          TEXT        NULL,
  error_message       TEXT        NULL,
  error_detail        JSONB       NULL,

  created_by          TEXT        NULL,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_by          TEXT        NULL,
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_by          TEXT        NULL,
  deleted_at          TIMESTAMPTZ NULL,
  is_deleted          BOOLEAN     NOT NULL DEFAULT FALSE
);

CREATE INDEX IF NOT EXISTS idx_mq_outbox_request_id
  ON mq.mq_outbox(request_id);
CREATE INDEX IF NOT EXISTS idx_mq_outbox_correlation_id
  ON mq.mq_outbox(correlation_id);
CREATE INDEX IF NOT EXISTS idx_mq_outbox_tenant_code_created_at
  ON mq.mq_outbox(tenant_code, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_mq_outbox_polling
  ON mq.mq_outbox(publish_status, available_at, created_at)
  WHERE publish_status IN ('pending', 'failed');
CREATE INDEX IF NOT EXISTS idx_mq_outbox_pending_only
  ON mq.mq_outbox(available_at, created_at)
  WHERE publish_status IN ('pending', 'failed');

DROP TRIGGER IF EXISTS trg_mq_outbox_set_updated_at ON mq.mq_outbox;
CREATE TRIGGER trg_mq_outbox_set_updated_at
  BEFORE UPDATE ON mq.mq_outbox
  FOR EACH ROW EXECUTE FUNCTION mq.set_updated_at();

-- ===========================================================================
-- 2. mq_inbox — Consumer-side idempotent inbox
-- ===========================================================================
CREATE TABLE IF NOT EXISTS mq.mq_inbox (
  id                  TEXT        NOT NULL DEFAULT gen_nano_id('mq_inbox') PRIMARY KEY,
  consumer_service    TEXT        NOT NULL,
  consumer_instance   TEXT        NULL,

  request_id          TEXT        NOT NULL,
  correlation_id      TEXT        NOT NULL,
  causation_id        TEXT        NULL,

  event_name          TEXT        NOT NULL,
  event_version       TEXT        NOT NULL DEFAULT '1',
  message_type        TEXT        NOT NULL DEFAULT 'command',

  exchange_name       TEXT        NULL,
  routing_key         TEXT        NULL,
  queue_name          TEXT        NULL,

  source_service      TEXT        NULL,
  target_service      TEXT        NULL,

  tenant_id           TEXT        NULL,
  tenant_code         TEXT        NULL,
  company_id          TEXT        NULL,
  user_id             TEXT        NULL,
  business_object_id  TEXT        NULL,

  headers             JSONB       NOT NULL DEFAULT '{}'::jsonb,
  request_payload     JSONB       NULL,
  response_payload    JSONB       NULL,

  process_status      TEXT        NOT NULL DEFAULT 'received',
  ack_status          TEXT        NOT NULL DEFAULT 'pending',
  retry_count         INT         NOT NULL DEFAULT 0,

  first_received_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_received_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at        TIMESTAMPTZ NULL,

  error_code          TEXT        NULL,
  error_message       TEXT        NULL,
  error_detail        JSONB       NULL,
  last_error_at       TIMESTAMPTZ NULL,

  created_by          TEXT        NULL,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_by          TEXT        NULL,
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_by          TEXT        NULL,
  deleted_at          TIMESTAMPTZ NULL,
  is_deleted          BOOLEAN     NOT NULL DEFAULT FALSE
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_mq_inbox_consumer_request
  ON mq.mq_inbox(consumer_service, request_id);
CREATE INDEX IF NOT EXISTS idx_mq_inbox_request_id
  ON mq.mq_inbox(request_id);
CREATE INDEX IF NOT EXISTS idx_mq_inbox_process_status_last_received_at
  ON mq.mq_inbox(process_status, last_received_at DESC);
CREATE INDEX IF NOT EXISTS idx_mq_inbox_tenant_code_created_at
  ON mq.mq_inbox(tenant_code, created_at DESC);

DROP TRIGGER IF EXISTS trg_mq_inbox_set_updated_at ON mq.mq_inbox;
CREATE TRIGGER trg_mq_inbox_set_updated_at
  BEFORE UPDATE ON mq.mq_inbox
  FOR EACH ROW EXECUTE FUNCTION mq.set_updated_at();

-- ===========================================================================
-- 3. mq_message_log — Full message audit log
-- ===========================================================================
CREATE TABLE IF NOT EXISTS mq.mq_message_log (
  id                    TEXT        NOT NULL DEFAULT gen_nano_id('mq_msg') PRIMARY KEY,
  request_id            TEXT        NOT NULL UNIQUE,
  correlation_id        TEXT        NOT NULL,
  causation_id          TEXT        NULL,

  event_name            TEXT        NOT NULL,
  event_version         TEXT        NOT NULL DEFAULT '1',
  message_type          TEXT        NOT NULL DEFAULT 'event',

  exchange_name         TEXT        NULL,
  routing_key           TEXT        NULL,
  queue_name            TEXT        NULL,

  source_service        TEXT        NOT NULL,
  target_service        TEXT        NULL,
  producer_instance     TEXT        NULL,
  consumer_instance     TEXT        NULL,

  tenant_id             TEXT        NULL,
  tenant_code           TEXT        NULL,
  company_id            TEXT        NULL,
  user_id               TEXT        NULL,
  business_object_id    TEXT        NULL,
  workflow_instance_id  TEXT        NULL,

  request_payload       JSONB       NULL,
  response_payload      JSONB       NULL,
  headers               JSONB       NOT NULL DEFAULT '{}'::jsonb,

  publish_status        TEXT        NOT NULL DEFAULT 'pending',
  process_status        TEXT        NOT NULL DEFAULT 'pending',
  ack_status            TEXT        NOT NULL DEFAULT 'pending',

  retry_count           INT         NOT NULL DEFAULT 0,
  max_retry_count       INT         NOT NULL DEFAULT 5,

  error_code            TEXT        NULL,
  error_message         TEXT        NULL,
  error_detail          JSONB       NULL,
  last_error_at         TIMESTAMPTZ NULL,

  published_at          TIMESTAMPTZ NULL,
  first_consumed_at     TIMESTAMPTZ NULL,
  last_consumed_at      TIMESTAMPTZ NULL,
  completed_at          TIMESTAMPTZ NULL,
  expires_at            TIMESTAMPTZ NULL,

  created_by            TEXT        NULL,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_by            TEXT        NULL,
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_by            TEXT        NULL,
  deleted_at            TIMESTAMPTZ NULL,
  is_deleted            BOOLEAN     NOT NULL DEFAULT FALSE
);

CREATE INDEX IF NOT EXISTS idx_mq_message_log_request_id
  ON mq.mq_message_log(request_id);
CREATE INDEX IF NOT EXISTS idx_mq_message_log_correlation_id
  ON mq.mq_message_log(correlation_id);
CREATE INDEX IF NOT EXISTS idx_mq_message_log_event_name_created_at
  ON mq.mq_message_log(event_name, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_mq_message_log_source_service_created_at
  ON mq.mq_message_log(source_service, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_mq_message_log_target_service_created_at
  ON mq.mq_message_log(target_service, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_mq_message_log_tenant_code_created_at
  ON mq.mq_message_log(tenant_code, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_mq_message_log_business_object_id
  ON mq.mq_message_log(business_object_id);
CREATE INDEX IF NOT EXISTS idx_mq_message_log_process_status_created_at
  ON mq.mq_message_log(process_status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_mq_message_log_failed_only
  ON mq.mq_message_log(created_at DESC)
  WHERE process_status IN ('failed', 'dead_lettered');

DROP TRIGGER IF EXISTS trg_mq_message_log_set_updated_at ON mq.mq_message_log;
CREATE TRIGGER trg_mq_message_log_set_updated_at
  BEFORE UPDATE ON mq.mq_message_log
  FOR EACH ROW EXECUTE FUNCTION mq.set_updated_at();

-- ===========================================================================
-- 4. mq_delivery_attempt — Per-attempt tracking
-- ===========================================================================
CREATE TABLE IF NOT EXISTS mq.mq_delivery_attempt (
  id                  TEXT        NOT NULL DEFAULT gen_nano_id('mq_attempt') PRIMARY KEY,
  message_log_id      TEXT        NOT NULL,
  attempt_no          INT         NOT NULL,

  queue_name          TEXT        NULL,
  consumer_service    TEXT        NOT NULL,
  consumer_instance   TEXT        NULL,
  delivery_tag        TEXT        NULL,
  redelivered         BOOLEAN     NOT NULL DEFAULT FALSE,

  started_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  finished_at         TIMESTAMPTZ NULL,

  result_status       TEXT        NOT NULL DEFAULT 'processing',
  ack_status          TEXT        NOT NULL DEFAULT 'pending',

  error_code          TEXT        NULL,
  error_message       TEXT        NULL,
  error_detail        JSONB       NULL,

  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT uq_mq_delivery_attempt UNIQUE (message_log_id, attempt_no)
);

CREATE INDEX IF NOT EXISTS idx_mq_delivery_attempt_message_log_id
  ON mq.mq_delivery_attempt(message_log_id);
CREATE INDEX IF NOT EXISTS idx_mq_delivery_attempt_consumer_service_started_at
  ON mq.mq_delivery_attempt(consumer_service, started_at DESC);

-- ===========================================================================
-- 5. mq_processed_message — Consumer deduplication
-- ===========================================================================
CREATE TABLE IF NOT EXISTS mq.mq_processed_message (
  id                  TEXT        NOT NULL DEFAULT gen_nano_id('mq_processed') PRIMARY KEY,
  consumer_service    TEXT        NOT NULL,
  request_id          TEXT        NOT NULL,
  correlation_id      TEXT        NOT NULL,

  processed_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  result_hash         TEXT        NULL,
  status              TEXT        NOT NULL DEFAULT 'processed',

  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT uq_mq_processed_message UNIQUE (consumer_service, request_id)
);

CREATE INDEX IF NOT EXISTS idx_mq_processed_message_consumer_request
  ON mq.mq_processed_message(consumer_service, request_id);

-- ===========================================================================
-- 6. mq_request_log — Request-level deduplication (legacy, read-only)
-- ===========================================================================
CREATE TABLE IF NOT EXISTS mq.mq_request_log (
  request_id          TEXT        NOT NULL DEFAULT gen_nano_id('mq_req') PRIMARY KEY,
  tenant_code         TEXT        NULL,
  correlation_id      TEXT        NULL,
  topic               TEXT        NULL,
  action              TEXT        NULL,
  status              mq_status   NOT NULL DEFAULT 'queued',

  request_payload     JSONB       NULL,
  response_payload    JSONB       NULL,
  error_message       TEXT        NULL,
  retry_count         INT         NULL DEFAULT 0,

  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_mq_request_log_tenant_code
  ON mq.mq_request_log(tenant_code);
CREATE INDEX IF NOT EXISTS idx_mq_request_log_correlation_id
  ON mq.mq_request_log(correlation_id);
CREATE INDEX IF NOT EXISTS idx_mq_request_log_status
  ON mq.mq_request_log(status);
CREATE INDEX IF NOT EXISTS idx_mq_request_log_created_at
  ON mq.mq_request_log(created_at);

DROP TRIGGER IF EXISTS trg_mq_request_log_updated_at ON mq.mq_request_log;
CREATE TRIGGER trg_mq_request_log_updated_at
  BEFORE UPDATE ON mq.mq_request_log
  FOR EACH ROW EXECUTE FUNCTION mq.set_updated_at();

DROP TRIGGER IF EXISTS trg_prevent_request_log_publish ON mq.mq_request_log;
CREATE TRIGGER trg_prevent_request_log_publish
  BEFORE INSERT ON mq.mq_request_log
  FOR EACH ROW EXECUTE FUNCTION mq.prevent_request_log_publish();

-- ---------------------------------------------------------------------------
DO $$
BEGIN
  RAISE NOTICE '✓ 087_mq_tables.sql completed — 6 tables in mq schema';
END $$;
