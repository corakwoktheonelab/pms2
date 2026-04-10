-- =============================================================
-- 088_os_event_log.sql
-- Purpose:
--   Add os_event_log table to tenant DB.
--   Used by OsEventLogService to track user activity events
--   (app-open, auth, console, error, registry) per personal.
-- Notes:
--   - Safe to run on existing tenant DBs with data
--   - Idempotent: all DDL guarded by IF NOT EXISTS
--   - personal_id is a soft FK for multi-tenant isolation;
--     no hard FK since personal may be soft-deleted
-- =============================================================

DO $$
BEGIN
  RAISE NOTICE '▶ Starting 088_os_event_log.sql';
END $$;

-- ---------------------------------------------------------------------------
-- 1. Table
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.os_event_log (
  id            TEXT        NOT NULL DEFAULT gen_nano_id('os_event_log') PRIMARY KEY,
  personal_id   TEXT        NULL,                          -- soft ref to personal.id
  level         TEXT        NOT NULL,                      -- 'info' | 'warn' | 'error'
  category      TEXT        NOT NULL,                      -- 'registry' | 'app-open' | 'auth' | 'console' | 'error'
  message       TEXT        NOT NULL,
  detail        JSONB       NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------------------------------------------------------------------------
-- 2. Indexes
-- ---------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_os_event_log_personal_created_at
  ON public.os_event_log(personal_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_os_event_log_level_created_at
  ON public.os_event_log(level, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_os_event_log_category_created_at
  ON public.os_event_log(category, created_at DESC);

-- ---------------------------------------------------------------------------
-- 3. Soft FK index (no hard constraint — personal may be soft-deleted)
-- ---------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_os_event_log_personal_id
  ON public.os_event_log(personal_id)
  WHERE personal_id IS NOT NULL;

-- ---------------------------------------------------------------------------
-- 4. Retention hint: old logs can be purged by created_at
-- ---------------------------------------------------------------------------
COMMENT ON TABLE public.os_event_log IS
  'OS shell user-activity event log. Scoped per personal (tenant user). '
  'Backed by OsEventLogService. Retention: purge rows older than 90 days as needed.';

DO $$
BEGIN
  RAISE NOTICE '✓ Completed 088_os_event_log.sql';
END $$;
