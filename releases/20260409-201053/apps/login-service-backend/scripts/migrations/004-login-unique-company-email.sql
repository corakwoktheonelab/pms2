-- Make login email unique per company_code instead of globally unique email

BEGIN;

-- Remove old global email uniqueness if present.
ALTER TABLE login DROP CONSTRAINT IF EXISTS login_email_key;

-- Add company+email uniqueness (idempotent).
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'login_company_code_email_key'
      AND conrelid = 'login'::regclass
  ) THEN
    ALTER TABLE login
      ADD CONSTRAINT login_company_code_email_key UNIQUE (company_code, email);
  END IF;
END $$;

COMMIT;

-- Verification query (optional):
-- SELECT conname, pg_get_constraintdef(oid)
-- FROM pg_constraint
-- WHERE conrelid = 'login'::regclass
-- ORDER BY conname;
