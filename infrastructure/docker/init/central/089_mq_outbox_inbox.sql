/*
 * 089_mq_outbox_inbox.sql
 *
 * This migration creates the central MQ outbox and inbox tables for transactional message handling.
 * It also moves existing tables to the new 'mq' schema if they exist.
 */
DO $$
BEGIN
  RAISE NOTICE '▶ Starting 089_mq_outbox_inbox.sql';
END $$;

CREATE SCHEMA IF NOT EXISTS mq;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.tables
    WHERE table_schema = 'public'
      AND table_name = 'mq_outbox'
  ) AND NOT EXISTS (
    SELECT 1
    FROM information_schema.tables
    WHERE table_schema = 'mq'
      AND table_name = 'mq_outbox'
  ) THEN
    ALTER TABLE public.mq_outbox SET SCHEMA mq;
  END IF;

  IF EXISTS (
    SELECT 1
    FROM information_schema.tables
    WHERE table_schema = 'public'
      AND table_name = 'mq_inbox'
  ) AND NOT EXISTS (
    SELECT 1
    FROM information_schema.tables
    WHERE table_schema = 'mq'
      AND table_name = 'mq_inbox'
  ) THEN
    ALTER TABLE public.mq_inbox SET SCHEMA mq;
  END IF;
END $$;

-- ---------------------------------------------------------------------------
-- mq_outbox
-- Producer-side transactional outbox for central MQ commands/events.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS mq.mq_outbox (
  id TEXT PRIMARY KEY DEFAULT public.gen_nano_id('mq_outbox'),

  request_id TEXT NOT NULL,
  correlation_id TEXT NOT NULL,
  causation_id TEXT NULL,

  event_name TEXT NOT NULL,
  event_version TEXT NOT NULL DEFAULT '1',
  message_type TEXT NOT NULL DEFAULT 'command',

  exchange_name TEXT NULL,
  routing_key TEXT NULL,
  queue_name TEXT NULL,

  source_service TEXT NOT NULL,
  target_service TEXT NULL,
  producer_instance TEXT NULL,
  tenant_id TEXT NULL,
  tenant_code TEXT NULL,
  company_id TEXT NULL,
  user_id TEXT NULL,
  business_object_id TEXT NULL,

  headers JSONB NOT NULL DEFAULT '{}'::jsonb,
  payload JSONB NOT NULL,

  publish_status TEXT NOT NULL DEFAULT 'pending', -- pending / publishing / published / failed / cancelled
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

CREATE INDEX IF NOT EXISTS  idx_mq_outbox_request_id
  ON mq.mq_outbox(request_id);

DROP INDEX IF EXISTS mq.idx_mq_outbox_status_available_at;

CREATE INDEX IF NOT EXISTS idx_mq_outbox_polling
ON mq.mq_outbox (publish_status, available_at, created_at)
WHERE publish_status IN ('pending', 'failed');

CREATE INDEX IF NOT EXISTS idx_mq_outbox_correlation_id
  ON mq.mq_outbox(correlation_id);

CREATE INDEX IF NOT EXISTS idx_mq_outbox_tenant_code_created_at
  ON mq.mq_outbox(tenant_code, created_at DESC);

DROP INDEX IF  EXISTS idx_mq_outbox_pending_only;
 

COMMENT ON TABLE mq.mq_outbox IS
  'Central producer-side transactional outbox for MQ messages.';

-- ---------------------------------------------------------------------------
-- mq_inbox
-- Consumer-side idempotency and processing ledger.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS mq.mq_inbox (
  id TEXT PRIMARY KEY DEFAULT public.gen_nano_id('mq_inbox'),

  consumer_service TEXT NOT NULL,
  consumer_instance TEXT NULL,

  request_id TEXT NOT NULL,
  correlation_id TEXT NOT NULL,
  causation_id TEXT NULL,

  event_name TEXT NOT NULL,
  event_version TEXT NOT NULL DEFAULT '1',
  message_type TEXT NOT NULL DEFAULT 'command',

  exchange_name TEXT NULL,
  routing_key TEXT NULL,
  queue_name TEXT NULL,

  source_service TEXT NULL,
  target_service TEXT NULL,
  tenant_id TEXT NULL,
  tenant_code TEXT NULL,
  company_id TEXT NULL,
  user_id TEXT NULL,
  business_object_id TEXT NULL,

  headers JSONB NOT NULL DEFAULT '{}'::jsonb,
  request_payload JSONB NULL,
  response_payload JSONB NULL,

  process_status TEXT NOT NULL DEFAULT 'received', -- received / processing / succeeded / failed / ignored
  ack_status TEXT NOT NULL DEFAULT 'pending',      -- pending / acked / nacked / requeued
  retry_count INT NOT NULL DEFAULT 0,

  first_received_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_received_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ NULL,

  error_code TEXT NULL,
  error_message TEXT NULL,
  error_detail JSONB NULL,
  last_error_at TIMESTAMPTZ NULL,

  created_by TEXT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_by TEXT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_by TEXT NULL,
  deleted_at TIMESTAMPTZ NULL,
  is_deleted BOOLEAN NOT NULL DEFAULT FALSE,

  CONSTRAINT uq_mq_inbox_consumer_request UNIQUE (consumer_service, request_id)
);


CREATE INDEX IF NOT EXISTS idx_mq_inbox_request_id
  ON mq.mq_inbox(request_id);


CREATE INDEX IF NOT EXISTS idx_mq_inbox_process_status_last_received_at
  ON mq.mq_inbox(process_status, last_received_at DESC);

CREATE INDEX IF NOT EXISTS idx_mq_inbox_tenant_code_created_at
  ON mq.mq_inbox(tenant_code, created_at DESC);

COMMENT ON TABLE mq.mq_inbox IS
  'Central consumer-side MQ inbox ledger for idempotency and processing state.';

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

DROP TRIGGER IF EXISTS trg_mq_outbox_set_updated_at ON mq.mq_outbox;
CREATE TRIGGER trg_mq_outbox_set_updated_at
BEFORE UPDATE ON mq.mq_outbox
FOR EACH ROW
EXECUTE FUNCTION mq.set_updated_at();

DROP TRIGGER IF EXISTS trg_mq_inbox_set_updated_at ON mq.mq_inbox;
CREATE TRIGGER trg_mq_inbox_set_updated_at
BEFORE UPDATE ON mq.mq_inbox
FOR EACH ROW
EXECUTE FUNCTION mq.set_updated_at();

DO $$
BEGIN
  RAISE NOTICE '✓ 089_mq_outbox_inbox.sql completed successfully';
END $$;

-- 1️⃣ Rename column: status → publish_status（安全版）
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'mq'
      AND table_name = 'mq_outbox'
      AND column_name = 'status'
  )
  AND NOT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'mq'
      AND table_name = 'mq_outbox'
      AND column_name = 'publish_status'
  )
  THEN
    ALTER TABLE mq.mq_outbox
      RENAME COLUMN status TO publish_status;
  END IF;
END $$;

-- 2️⃣ 確保 publish_status 存在（防止新 DB）
ALTER TABLE mq.mq_outbox
  ADD COLUMN IF NOT EXISTS publish_status TEXT;

-- 3️⃣ 設定 default（如果未設定）
ALTER TABLE mq.mq_outbox
  ALTER COLUMN publish_status SET DEFAULT 'pending';

-- 4️⃣ backfill（舊資料）
UPDATE mq.mq_outbox
SET publish_status = 'pending'
WHERE publish_status IS NULL;

-- ============================================
-- 5️⃣ INDEX 調整
-- ============================================

-- 刪除舊 index（如果存在）
DROP INDEX IF EXISTS mq.idx_mq_outbox_status_available_at;

-- 建立新 polling index（最重要🔥）
CREATE INDEX IF NOT EXISTS idx_mq_outbox_polling
ON mq.mq_outbox (publish_status, available_at, created_at)
WHERE publish_status IN ('pending', 'failed');

-- request_id index（保留）
CREATE INDEX IF NOT EXISTS idx_mq_outbox_request_id
ON mq.mq_outbox(request_id);

-- correlation index（保留）
CREATE INDEX IF NOT EXISTS idx_mq_outbox_correlation_id
ON mq.mq_outbox(correlation_id);

-- tenant timeline（保留）
CREATE INDEX IF NOT EXISTS idx_mq_outbox_tenant_code_created_at
ON mq.mq_outbox(tenant_code, created_at DESC);

-- ============================================
-- DONE
-- ============================================