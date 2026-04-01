-- 091_upgrade_request_log_to_outbox.sql

DO $$
BEGIN
  RAISE NOTICE '▶ Starting 091_upgrade_request_log_to_outbox.sql';
END $$;

-- ✅ 防 duplicate（用 request_id）
INSERT INTO mq.mq_outbox (
  id,
  request_id,
  correlation_id,
  event_name,
  message_type,
  source_service,
  tenant_code,
  payload,
  publish_status,
  retry_count,
  created_at
)
SELECT
  gen_nano_id('mq_outbox'),
  r.request_id,
  COALESCE(r.correlation_id, r.request_id),

  -- ⚠️ event mapping（建議）
  COALESCE(r.topic, r.action, 'UNKNOWN_EVENT'),

  'event',

  -- ⚠️ default source（避免 NOT NULL 爆）
  'legacy-mq-request-log',

  r.tenant_code,
  r.request_payload,

  CASE
    WHEN r.status = 'queued' THEN 'pending'
    WHEN r.status = 'published' THEN 'published'
    WHEN r.status IN ('failed','timeout') THEN 'failed'
    ELSE 'pending'
  END,

  COALESCE(r.retry_count, 0),
  r.created_at

FROM mq.mq_request_log r

-- ❗避免 duplicate（核心）
WHERE r.request_payload IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM mq.mq_outbox o
    WHERE o.request_id = r.request_id
  );

---

-- ✅ 加 comment（正確）
COMMENT ON TABLE mq.mq_request_log IS
'⚠️ Deprecated for MQ delivery. Use mq_outbox instead.';

---

-- ✅ 真正 attach trigger（防誤用）
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger
    WHERE tgname = 'trg_prevent_request_log_publish'
  ) THEN

    CREATE OR REPLACE FUNCTION mq.prevent_request_log_publish()
    RETURNS TRIGGER AS $fn$
    BEGIN
      RAISE EXCEPTION
      'mq_request_log is deprecated for MQ publishing. Use mq_outbox.';
    END;
    $fn$ LANGUAGE plpgsql;

    CREATE TRIGGER trg_prevent_request_log_publish
    BEFORE INSERT ON mq.mq_request_log
    FOR EACH ROW
    EXECUTE FUNCTION mq.prevent_request_log_publish();

  END IF;
END $$;

DO $$
BEGIN
  RAISE NOTICE '✓ 091_upgrade_request_log_to_outbox.sql completed';
END $$;