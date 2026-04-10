-- Align central_user table with the current Prisma schema and service code.
-- This patch is for existing central_db instances created from older init SQL.
-- Safe to run multiple times.

BEGIN;

ALTER TABLE central_user
  ADD COLUMN IF NOT EXISTS company_code TEXT,
  ADD COLUMN IF NOT EXISTS full_name TEXT,
  ADD COLUMN IF NOT EXISTS phone_number TEXT,
  ADD COLUMN IF NOT EXISTS tenant_id VARCHAR(100),
  ADD COLUMN IF NOT EXISTS mfa_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS failed_attempts INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS locked_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS administrative_privileges JSONB,
  ADD COLUMN IF NOT EXISTS notes TEXT;

DO $$
DECLARE
  has_login_id BOOLEAN;
BEGIN
  SELECT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'central_user'
      AND column_name = 'login_id'
  ) INTO has_login_id;

  IF has_login_id THEN
    UPDATE central_user cu
    SET company_code = l.company_code
    FROM login l
    WHERE cu.login_id = l.id
      AND (cu.company_code IS NULL OR BTRIM(cu.company_code) = '');
  END IF;

  UPDATE central_user
  SET company_code = 'GLOBAL'
  WHERE company_code IS NULL OR BTRIM(company_code) = '';
END $$;

ALTER TABLE central_user
  ALTER COLUMN company_code SET NOT NULL;

ALTER TABLE central_user
  DROP CONSTRAINT IF EXISTS central_user_email_key;

DROP INDEX IF EXISTS central_user_email_key;
DROP INDEX IF EXISTS idx_central_user_email;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'central_user_company_code_email_key'
      AND conrelid = 'central_user'::regclass
  ) THEN
    ALTER TABLE central_user
      ADD CONSTRAINT central_user_company_code_email_key UNIQUE (company_code, email);
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_central_user_company_email
  ON central_user (company_code, email);

COMMIT;
