-- =============================================================
-- 085_auth_company_email_alignment.sql
-- Purpose:
--   Enforce the repo's canonical auth uniqueness model:
--   - login:        UNIQUE (company_code, email)
--   - central_user: UNIQUE (company_code, email)
-- Notes:
--   - Safe to run multiple times
--   - Drops legacy/global email uniqueness if present
--   - Refuses to proceed if duplicate (company_code, email) rows exist
-- =============================================================

DO $$
BEGIN
  RAISE NOTICE '▶ Starting 085_auth_company_email_alignment.sql';
END $$;

BEGIN;

-- =============================================================
-- 1. login uniqueness: company_code + email
-- =============================================================

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM (
      SELECT UPPER(company_code), LOWER(email::text), COUNT(*) AS cnt
      FROM public.login
      GROUP BY 1, 2
      HAVING COUNT(*) > 1
    ) dup
  ) THEN
    RAISE EXCEPTION
      'Duplicate login rows exist for (company_code, email). Resolve duplicates before applying login_company_code_email_key.';
  END IF;
END $$;

ALTER TABLE public.login
  DROP CONSTRAINT IF EXISTS login_email_key;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'login_company_code_email_key'
      AND conrelid = 'public.login'::regclass
  ) THEN
    ALTER TABLE public.login
      ADD CONSTRAINT login_company_code_email_key UNIQUE (company_code, email);

    RAISE NOTICE '✓ Added login_company_code_email_key';
  ELSE
    RAISE NOTICE '↺ login_company_code_email_key already exists';
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_login_company_code_email
  ON public.login USING btree (company_code, email);

-- =============================================================
-- 2. central_user schema + uniqueness: company_code + email
-- =============================================================

ALTER TABLE public.central_user
  ADD COLUMN IF NOT EXISTS company_code text,
  ADD COLUMN IF NOT EXISTS full_name text,
  ADD COLUMN IF NOT EXISTS phone_number text,
  ADD COLUMN IF NOT EXISTS tenant_id character varying(100),
  ADD COLUMN IF NOT EXISTS mfa_enabled boolean DEFAULT false NOT NULL,
  ADD COLUMN IF NOT EXISTS failed_attempts integer DEFAULT 0 NOT NULL,
  ADD COLUMN IF NOT EXISTS locked_at timestamp with time zone,
  ADD COLUMN IF NOT EXISTS administrative_privileges jsonb,
  ADD COLUMN IF NOT EXISTS notes text;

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

  IF has_login_id THEN
    UPDATE public.central_user cu
    SET company_code = l.company_code
    FROM public.login l
    WHERE cu.login_id = l.id
      AND (cu.company_code IS NULL OR btrim(cu.company_code) = '');
  END IF;

  UPDATE public.central_user
  SET company_code = 'GLOBAL'
  WHERE company_code IS NULL OR btrim(company_code) = '';
END $$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM (
      SELECT UPPER(company_code), LOWER(email), COUNT(*) AS cnt
      FROM public.central_user
      GROUP BY 1, 2
      HAVING COUNT(*) > 1
    ) dup
  ) THEN
    RAISE EXCEPTION
      'Duplicate central_user rows exist for (company_code, email). Resolve duplicates before applying central_user_company_code_email_key.';
  END IF;
END $$;

ALTER TABLE public.central_user
  DROP CONSTRAINT IF EXISTS central_user_email_key;

DROP INDEX IF EXISTS public.central_user_email_key;
DROP INDEX IF EXISTS public.idx_central_user_email;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'central_user_company_code_email_key'
      AND conrelid = 'public.central_user'::regclass
  ) THEN
    ALTER TABLE public.central_user
      ADD CONSTRAINT central_user_company_code_email_key UNIQUE (company_code, email);

    RAISE NOTICE '✓ Added central_user_company_code_email_key';
  ELSE
    RAISE NOTICE '↺ central_user_company_code_email_key already exists';
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_central_user_company_email
  ON public.central_user USING btree (company_code, email);

ALTER TABLE public.central_user
  ALTER COLUMN company_code SET NOT NULL;

COMMIT;
