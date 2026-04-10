/* 
 * Migration Script: 087_mq_request_log.sql
 * Description: Create mq.mq_request_log table for MQ request logging
 */
DO $$
BEGIN
  RAISE NOTICE '▶ Starting 087_mq_request_log.sql';
END $$;

-- 1️⃣ Schema
CREATE SCHEMA IF NOT EXISTS mq;

-- 2️⃣ ENUM（idempotent + future-proof）
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_type WHERE typname = 'mq_status'
  ) THEN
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

-- 3️⃣ Table（先建）
CREATE TABLE IF NOT EXISTS mq.mq_request_log (
  request_id TEXT PRIMARY KEY DEFAULT gen_nano_id('mq_req'),

  tenant_code TEXT,
  correlation_id TEXT,

  topic TEXT,
  action TEXT,

  status mq_status NOT NULL,

  request_payload JSONB,
  response_payload JSONB,

  error_message TEXT,
  retry_count INT DEFAULT 0,

  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE IF EXISTS mq.mq_request_log
  ALTER COLUMN request_id SET DEFAULT public.gen_nano_id('mq_req');

-- 4️⃣ Migration（safe column mapping🔥）
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public'
      AND table_name = 'mq_request_log'
  ) AND NOT EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'mq'
      AND table_name = 'mq_request_log'
  ) THEN

    INSERT INTO mq.mq_request_log (
      request_id,
      tenant_code,
      status,
      response_payload,
      created_at,
      updated_at
    )
    SELECT
      request_id,
      NULL,                -- 舊表無 tenant_code
      status::mq_status,   -- cast ENUM（重要🔥）
      response_payload,
      created_at,
      updated_at
    FROM public.mq_request_log;

    DROP TABLE public.mq_request_log;
  END IF;
END $$;

-- 5️⃣ Index
CREATE INDEX IF NOT EXISTS idx_mq_request_log_tenant_code
ON mq.mq_request_log (tenant_code);

CREATE INDEX IF NOT EXISTS idx_mq_request_log_status
ON mq.mq_request_log (status);

CREATE INDEX IF NOT EXISTS idx_mq_request_log_created_at
ON mq.mq_request_log (created_at);

CREATE INDEX IF NOT EXISTS idx_mq_request_log_correlation_id
ON mq.mq_request_log (correlation_id);

-- 6️⃣ updated_at trigger function
CREATE OR REPLACE FUNCTION mq.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 7️⃣ Trigger（schema-safe）
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger t
    JOIN pg_class c ON t.tgrelid = c.oid
    JOIN pg_namespace n ON c.relnamespace = n.oid
    WHERE t.tgname = 'trg_mq_request_log_updated_at'
      AND n.nspname = 'mq'
  ) THEN
    CREATE TRIGGER trg_mq_request_log_updated_at
    BEFORE UPDATE ON mq.mq_request_log
    FOR EACH ROW
    EXECUTE FUNCTION mq.set_updated_at();
  END IF;
END $$;

DO $$
BEGIN
  RAISE NOTICE '✓ 087_mq_request_log.sql completed successfully';
END $$;
