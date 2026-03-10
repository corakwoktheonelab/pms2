-- Make central_user uniqueness scoped by (company_code, email)
-- so the same email can exist across different companies.
-- Safe/idempotent for repeated runs.

BEGIN;

ALTER TABLE central_users
  ADD COLUMN IF NOT EXISTS company_code text;

DO $$
DECLARE
  has_login_id boolean;
BEGIN
  SELECT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'central_users'
      AND column_name = 'login_id'
  ) INTO has_login_id;

  -- Backfill company_code from linked login row when available.
  IF has_login_id THEN
    UPDATE central_users cu
    SET company_code = l.company_code
    FROM logins l
    WHERE cu.login_id = l.id
      AND (cu.company_code IS NULL OR btrim(cu.company_code) = '');
  END IF;

  -- Any remaining rows become GLOBAL to satisfy NOT NULL + uniqueness key.
  UPDATE central_users
  SET company_code = 'GLOBAL'
  WHERE company_code IS NULL OR btrim(company_code) = '';
END $$;

-- Stop early if duplicate rows would violate the new composite uniqueness.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM (
      SELECT UPPER(company_code), LOWER(email), COUNT(*) AS cnt
      FROM central_users
      GROUP BY 1, 2
      HAVING COUNT(*) > 1
    ) d
  ) THEN
    RAISE EXCEPTION 'Duplicate central_user rows exist for (company_code, email). Resolve duplicates before applying central_user_company_code_email_key.';
  END IF;
END $$;

-- Remove legacy global email uniqueness.
ALTER TABLE central_users DROP CONSTRAINT IF EXISTS central_user_email_key;
DROP INDEX IF EXISTS central_user_email_key;

-- Add new composite uniqueness.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'central_user_company_code_email_key'
      AND conrelid = 'central_users'::regclass
  ) THEN
    ALTER TABLE central_users
      ADD CONSTRAINT central_user_company_code_email_key UNIQUE (company_code, email);
  END IF;
END $$;

DROP INDEX IF EXISTS idx_central_user_email;
CREATE INDEX IF NOT EXISTS idx_central_user_company_email ON central_users(company_code, email);

ALTER TABLE central_users
  ALTER COLUMN company_code SET NOT NULL;

COMMIT;

-- Verification:
-- SELECT conname, pg_get_constraintdef(oid)
-- FROM pg_constraint
-- WHERE conrelid = 'central_users'::regclass
-- ORDER BY conname;
