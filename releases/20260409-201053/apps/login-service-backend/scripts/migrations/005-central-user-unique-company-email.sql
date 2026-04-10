-- Make central_user uniqueness scoped by (company_code, email)
-- so the same email can exist across different companies.
-- Safe/idempotent for repeated runs.

BEGIN;

ALTER TABLE central_user
  ADD COLUMN IF NOT EXISTS company_code text;

DO $$
DECLARE
  has_login_id boolean;
BEGIN
  SELECT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'central_user'
      AND column_name = 'login_id'
  ) INTO has_login_id;

  -- Backfill company_code from linked login row when available.
  IF has_login_id THEN
    UPDATE central_user cu
    SET company_code = l.company_code
    FROM login l
    WHERE cu.login_id = l.id
      AND (cu.company_code IS NULL OR btrim(cu.company_code) = '');
  END IF;

  -- Any remaining rows become GLOBAL to satisfy NOT NULL + uniqueness key.
  UPDATE central_user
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
      FROM central_user
      GROUP BY 1, 2
      HAVING COUNT(*) > 1
    ) d
  ) THEN
    RAISE EXCEPTION 'Duplicate central_user rows exist for (company_code, email). Resolve duplicates before applying central_user_company_code_email_key.';
  END IF;
END $$;

-- Remove legacy global email uniqueness.
ALTER TABLE central_user DROP CONSTRAINT IF EXISTS central_user_email_key;
DROP INDEX IF EXISTS central_user_email_key;

-- Add new composite uniqueness.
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

DROP INDEX IF EXISTS idx_central_user_email;
CREATE INDEX IF NOT EXISTS idx_central_user_company_email ON central_user(company_code, email);

ALTER TABLE central_user
  ALTER COLUMN company_code SET NOT NULL;

COMMIT;

-- Verification:
-- SELECT conname, pg_get_constraintdef(oid)
-- FROM pg_constraint
-- WHERE conrelid = 'central_user'::regclass
-- ORDER BY conname;
