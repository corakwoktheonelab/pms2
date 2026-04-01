/*
 * 089_mq_outbox_inbox.sql (FIXED VERSION)
 */

DO $$
BEGIN
  RAISE NOTICE '▶ Starting 089_mq_outbox_inbox.sql (FIXED)';
END $$;

-- ============================================
-- 1️⃣ Ensure schema
-- ============================================

CREATE SCHEMA IF NOT EXISTS mq;

-- ============================================
-- 2️⃣ Move tables (public → mq)
-- ============================================

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'mq_outbox'
  ) AND NOT EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'mq' AND table_name = 'mq_outbox'
  ) THEN
    ALTER TABLE public.mq_outbox SET SCHEMA mq;
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'mq_inbox'
  ) AND NOT EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'mq' AND table_name = 'mq_inbox'
  ) THEN
    ALTER TABLE public.mq_inbox SET SCHEMA mq;
  END IF;
END $$;

-- ============================================
-- 3️⃣ Create table (safe)
-- ============================================

CREATE TABLE IF NOT EXISTS mq.mq_outbox (
  id TEXT PRIMARY KEY DEFAULT public.gen_nano_id('mq_outbox'),

  request_id TEXT NOT NULL,
  correlation_id TEXT NOT NULL,

  event_name TEXT NOT NULL,
  payload JSONB NOT NULL,

  publish_status TEXT NOT NULL DEFAULT 'pending',
  retry_count INT NOT NULL DEFAULT 0,

  available_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================
-- 4️⃣ 🔥 CRITICAL: Ensure column FIRST
-- ============================================

-- rename old column (status → publish_status)
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'mq'
      AND table_name = 'mq_outbox'
      AND column_name = 'status'
  )
  AND NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'mq'
      AND table_name = 'mq_outbox'
      AND column_name = 'publish_status'
  )
  THEN
    ALTER TABLE mq.mq_outbox
      RENAME COLUMN status TO publish_status;
  END IF;
END $$;

-- ensure column exists
ALTER TABLE mq.mq_outbox
ADD COLUMN IF NOT EXISTS publish_status TEXT;

-- ensure default
ALTER TABLE mq.mq_outbox
ALTER COLUMN publish_status SET DEFAULT 'pending';

-- backfill
UPDATE mq.mq_outbox
SET publish_status = 'pending'
WHERE publish_status IS NULL;

-- ============================================
-- 5️⃣ Index (AFTER column exists)
-- ============================================

-- remove old broken index
DROP INDEX IF EXISTS mq.idx_mq_outbox_status_available_at;
DROP INDEX IF EXISTS mq.idx_mq_outbox_polling;

-- correct polling index
CREATE INDEX IF NOT EXISTS idx_mq_outbox_polling
ON mq.mq_outbox (publish_status, available_at, created_at)
WHERE publish_status IN ('pending', 'failed');

-- other indexes
CREATE INDEX IF NOT EXISTS idx_mq_outbox_request_id
ON mq.mq_outbox(request_id);

CREATE INDEX IF NOT EXISTS idx_mq_outbox_correlation_id
ON mq.mq_outbox(correlation_id);

-- ============================================
-- 6️⃣ Inbox (safe)
-- ============================================

CREATE TABLE IF NOT EXISTS mq.mq_inbox (
  id TEXT PRIMARY KEY DEFAULT public.gen_nano_id('mq_inbox'),

  consumer_service TEXT NOT NULL,
  request_id TEXT NOT NULL,

  process_status TEXT NOT NULL DEFAULT 'received',

  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT uq_mq_inbox UNIQUE (consumer_service, request_id)
);

CREATE INDEX IF NOT EXISTS idx_mq_inbox_request_id
ON mq.mq_inbox(request_id);

-- ============================================
-- DONE
-- ============================================

DO $$
BEGIN
  RAISE NOTICE '✓ 089 FIXED migration completed';
END $$;