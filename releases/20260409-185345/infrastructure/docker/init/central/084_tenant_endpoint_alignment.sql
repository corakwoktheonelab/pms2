-- =============================================================
-- 084_tenant_endpoint_alignment.sql
-- Purpose:
--   Align older lims-style central DB instances that still keep
--   tenant_db_endpoint / tenant_db_change_log on tenant_id-based
--   routing with the current tenant_code-based control plane.
-- Notes:
--   - Safe to run multiple times
--   - Preserves legacy tenant_id columns if they still exist
--   - Does NOT touch phased-out tenant_db_connection
--   - Does NOT force auth uniqueness drift from central.sql because
--     current repo Prisma + migrations still use company-scoped email
-- =============================================================

DO $$
BEGIN
  RAISE NOTICE '▶ Starting 084_tenant_endpoint_alignment.sql';
END $$;

BEGIN;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.tables
    WHERE table_schema = 'public'
      AND table_name = 'tenant_db_endpoint'
  ) THEN
    RAISE EXCEPTION 'tenant_db_endpoint does not exist. Run base central schema first.';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.tables
    WHERE table_schema = 'public'
      AND table_name = 'tenant_db_change_log'
  ) THEN
    RAISE EXCEPTION 'tenant_db_change_log does not exist. Run base central schema first.';
  END IF;
END $$;

-- =============================================================
-- 1. Ensure tenant_code columns exist
-- =============================================================

ALTER TABLE public.tenant_db_endpoint
  ADD COLUMN IF NOT EXISTS tenant_code character varying(32);

ALTER TABLE public.tenant_db_change_log
  ADD COLUMN IF NOT EXISTS tenant_code character varying(32);

-- =============================================================
-- 2. Backfill tenant_db_endpoint.tenant_code from tenant_registry
--    when the legacy tenant_id column still exists
-- =============================================================

DO $$
DECLARE
  has_endpoint_tenant_id boolean;
  v_backfilled integer := 0;
BEGIN
  SELECT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'tenant_db_endpoint'
      AND column_name = 'tenant_id'
  ) INTO has_endpoint_tenant_id;

  IF has_endpoint_tenant_id THEN
    EXECUTE $sql$
      UPDATE public.tenant_db_endpoint tde
      SET tenant_code = tr.company_code
      FROM public.tenant_registry tr
      WHERE tde.tenant_id = tr.id
        AND (tde.tenant_code IS NULL OR btrim(tde.tenant_code) = '')
    $sql$;

    GET DIAGNOSTICS v_backfilled = ROW_COUNT;
    RAISE NOTICE '✓ Backfilled tenant_db_endpoint.tenant_code rows = %', v_backfilled;
  ELSE
    RAISE NOTICE '↺ tenant_db_endpoint.tenant_id not present; endpoint backfill skipped';
  END IF;
END $$;

DO $$
DECLARE
  v_missing integer;
  v_duplicate_groups integer;
BEGIN
  SELECT COUNT(*)
  INTO v_missing
  FROM public.tenant_db_endpoint
  WHERE tenant_code IS NULL OR btrim(tenant_code) = '';

  IF v_missing > 0 THEN
    RAISE EXCEPTION
      'Cannot align tenant_db_endpoint: % rows still have NULL/blank tenant_code after backfill.',
      v_missing;
  END IF;

  SELECT COUNT(*)
  INTO v_duplicate_groups
  FROM (
    SELECT tenant_code
    FROM public.tenant_db_endpoint
    GROUP BY tenant_code
    HAVING COUNT(*) > 1
  ) dup;

  IF v_duplicate_groups > 0 THEN
    RAISE EXCEPTION
      'Cannot align tenant_db_endpoint: duplicate tenant_code groups remain (%).',
      v_duplicate_groups;
  END IF;
END $$;

ALTER TABLE public.tenant_db_endpoint
  ALTER COLUMN tenant_code SET NOT NULL;

ALTER TABLE ONLY public.tenant_db_endpoint
  DROP CONSTRAINT IF EXISTS fk_endpoint_tenant_id;

ALTER TABLE ONLY public.tenant_db_endpoint
  DROP CONSTRAINT IF EXISTS uq_tenant_db_endpoint_tenant_id;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'tenant_db_endpoint_pkey'
      AND conrelid = 'public.tenant_db_endpoint'::regclass
  ) THEN
    ALTER TABLE ONLY public.tenant_db_endpoint
      ADD CONSTRAINT tenant_db_endpoint_pkey PRIMARY KEY (tenant_code);

    RAISE NOTICE '✓ Added tenant_db_endpoint_pkey';
  ELSE
    RAISE NOTICE '↺ tenant_db_endpoint_pkey already exists';
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'tenant_db_endpoint_tenant_code_fkey'
      AND conrelid = 'public.tenant_db_endpoint'::regclass
  ) THEN
    ALTER TABLE ONLY public.tenant_db_endpoint
      ADD CONSTRAINT tenant_db_endpoint_tenant_code_fkey
      FOREIGN KEY (tenant_code)
      REFERENCES public.tenant_registry(company_code)
      ON DELETE CASCADE;

    RAISE NOTICE '✓ Added tenant_db_endpoint_tenant_code_fkey';
  ELSE
    RAISE NOTICE '↺ tenant_db_endpoint_tenant_code_fkey already exists';
  END IF;
END $$;

-- =============================================================
-- 3. Backfill tenant_db_change_log.tenant_code
-- =============================================================

DO $$
DECLARE
  has_change_log_tenant_id boolean;
  v_backfilled integer := 0;
BEGIN
  SELECT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'tenant_db_change_log'
      AND column_name = 'tenant_id'
  ) INTO has_change_log_tenant_id;

  IF has_change_log_tenant_id THEN
    EXECUTE $sql$
      UPDATE public.tenant_db_change_log tdc
      SET tenant_code = tr.company_code
      FROM public.tenant_registry tr
      WHERE tdc.tenant_id = tr.id
        AND (tdc.tenant_code IS NULL OR btrim(tdc.tenant_code) = '')
    $sql$;

    GET DIAGNOSTICS v_backfilled = ROW_COUNT;
    RAISE NOTICE '✓ Backfilled tenant_db_change_log.tenant_code from tenant_id rows = %', v_backfilled;
  ELSE
    RAISE NOTICE '↺ tenant_db_change_log.tenant_id not present; FK backfill skipped';
  END IF;
END $$;

UPDATE public.tenant_db_change_log
SET tenant_code = COALESCE(
  NULLIF(after_data ->> 'tenant_code', ''),
  NULLIF(before_data ->> 'tenant_code', '')
)
WHERE (tenant_code IS NULL OR btrim(tenant_code) = '')
  AND (
    NULLIF(after_data ->> 'tenant_code', '') IS NOT NULL
    OR NULLIF(before_data ->> 'tenant_code', '') IS NOT NULL
  );

ALTER TABLE ONLY public.tenant_db_change_log
  DROP CONSTRAINT IF EXISTS fk_change_log_tenant_id;

DROP INDEX IF EXISTS public.idx_tenant_db_change_log_tenant_id_changed_at;

CREATE INDEX IF NOT EXISTS idx_tenant_db_change_log_tenant_changed_at
  ON public.tenant_db_change_log USING btree (tenant_code, changed_at DESC);

DO $$
DECLARE
  v_missing integer;
BEGIN
  SELECT COUNT(*)
  INTO v_missing
  FROM public.tenant_db_change_log
  WHERE tenant_code IS NULL OR btrim(tenant_code) = '';

  IF v_missing = 0 THEN
    ALTER TABLE public.tenant_db_change_log
      ALTER COLUMN tenant_code SET NOT NULL;

    RAISE NOTICE '✓ tenant_db_change_log.tenant_code set to NOT NULL';
  ELSE
    RAISE NOTICE
      '↺ tenant_db_change_log.tenant_code still has % unresolved legacy rows; keeping column nullable for now',
      v_missing;
  END IF;
END $$;

-- =============================================================
-- 4. Align audit trigger function with tenant_code-based logging
-- =============================================================

CREATE OR REPLACE FUNCTION public.fn_tenant_db_endpoint_write_change_log()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO tenant_db_change_log (
      tenant_code,
      version,
      action,
      changed_by,
      before_data,
      after_data
    ) VALUES (
      NEW.tenant_code,
      NEW.version,
      'insert',
      COALESCE(NEW.updated_by, NEW.created_by, 'system'),
      NULL,
      to_jsonb(NEW)
    );

    RETURN NEW;
  ELSIF TG_OP = 'UPDATE' THEN
    INSERT INTO tenant_db_change_log (
      tenant_code,
      version,
      action,
      changed_by,
      before_data,
      after_data
    ) VALUES (
      NEW.tenant_code,
      NEW.version,
      'update',
      COALESCE(NEW.updated_by, OLD.updated_by, 'system'),
      to_jsonb(OLD),
      to_jsonb(NEW)
    );

    RETURN NEW;
  ELSE
    INSERT INTO tenant_db_change_log (
      tenant_code,
      version,
      action,
      changed_by,
      before_data,
      after_data
    ) VALUES (
      OLD.tenant_code,
      OLD.version,
      'delete',
      COALESCE(OLD.updated_by, OLD.created_by, 'system'),
      to_jsonb(OLD),
      NULL
    );

    RETURN OLD;
  END IF;
END;
$$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_trigger
    WHERE tgname = 'trg_tenant_db_endpoint_touch'
  ) THEN
    CREATE TRIGGER trg_tenant_db_endpoint_touch
      BEFORE INSERT OR UPDATE ON public.tenant_db_endpoint
      FOR EACH ROW
      EXECUTE FUNCTION public.fn_tenant_db_endpoint_touch();

    RAISE NOTICE '✓ Created missing trg_tenant_db_endpoint_touch';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_trigger
    WHERE tgname = 'trg_tenant_db_endpoint_audit'
  ) THEN
    CREATE TRIGGER trg_tenant_db_endpoint_audit
      AFTER INSERT OR UPDATE OR DELETE ON public.tenant_db_endpoint
      FOR EACH ROW
      EXECUTE FUNCTION public.fn_tenant_db_endpoint_write_change_log();

    RAISE NOTICE '✓ Created missing trg_tenant_db_endpoint_audit';
  END IF;
END $$;

DO $$
BEGIN
  RAISE NOTICE '✅ 084_tenant_endpoint_alignment.sql completed successfully';
END $$;

COMMIT;
