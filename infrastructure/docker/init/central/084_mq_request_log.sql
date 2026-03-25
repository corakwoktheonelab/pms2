CREATE TABLE public.mq_request_log (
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
