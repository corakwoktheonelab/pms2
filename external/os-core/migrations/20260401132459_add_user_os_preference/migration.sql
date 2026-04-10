-- Migration: add user_os_preference table
-- Stores per-user OS shell preferences (recently used apps) keyed by central_user_id.

CREATE TABLE IF NOT EXISTS "user_os_preference" (
    "id"              TEXT NOT NULL DEFAULT gen_nano_id('user_os_pref'),
    "central_user_id" TEXT NOT NULL,
    "recent_app_ids"  JSONB NOT NULL DEFAULT '[]',
    "updated_at"      TIMESTAMPTZ NOT NULL DEFAULT now(),

    CONSTRAINT "user_os_preference_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "user_os_preference_central_user_id_key"
    ON "user_os_preference" ("central_user_id");
