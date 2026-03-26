DO $$
BEGIN
  RAISE NOTICE '▶ Starting 084_mq_request_log.sql';
END $$;

CREATE SCHEMA IF NOT EXISTS mq;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.tables
    WHERE table_schema = 'public'
      AND table_name = 'mq_request_log'
  ) AND NOT EXISTS (
    SELECT 1
    FROM information_schema.tables
    WHERE table_schema = 'mq'
      AND table_name = 'mq_request_log'
  ) THEN
    ALTER TABLE public.mq_request_log SET SCHEMA mq;
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS mq.mq_request_log (
  request_id TEXT PRIMARY KEY,

  -- routing / trace
  tenant_code TEXT,
  correlation_id TEXT,

  -- MQ metadata
  topic TEXT,
  action TEXT,

  -- status
  status TEXT NOT NULL,

  -- payload
  request_payload JSONB NULL,
  response_payload JSONB NULL,

  -- error handling
  error_message TEXT NULL,
  retry_count INT DEFAULT 0,

  -- timing
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DO $$
BEGIN
  RAISE NOTICE '✓ 084_mq_request_log.sql completed successfully';
END $$;
