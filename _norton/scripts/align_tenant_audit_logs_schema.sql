-- ============================================================================
-- Align tenant_audit_logs with Prisma / V0.6 schema
-- Safe to run multiple times.
-- Target: PostgreSQL tenant schema (public)
-- ============================================================================

BEGIN;

DO $$
BEGIN
  IF to_regclass('public.tenant_audit_logs') IS NULL THEN
    RETURN;
  END IF;

  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'tenant_audit_logs'
      AND column_name = 'table_name'
  ) THEN
    ALTER TABLE public.tenant_audit_logs
      ADD COLUMN IF NOT EXISTS actor_user_id VARCHAR(255),
      ADD COLUMN IF NOT EXISTS entity VARCHAR(255),
      ADD COLUMN IF NOT EXISTS entity_id VARCHAR(255),
      ADD COLUMN IF NOT EXISTS detail JSONB;

    UPDATE public.tenant_audit_logs
    SET
      actor_user_id = COALESCE(actor_user_id, performed_by, created_by, 'system'),
      entity = COALESCE(entity, table_name),
      entity_id = COALESCE(entity_id, record_id),
      detail = COALESCE(
        detail,
        jsonb_strip_nulls(
          jsonb_build_object(
            'oldData', old_data,
            'newData', new_data,
            'ipAddress', ip_address,
            'userAgent', user_agent,
            'description', description,
            'performedAt', performed_at
          )
        )
      ),
      created_at = COALESCE(created_at, performed_at, now());

    ALTER TABLE public.tenant_audit_logs
      ALTER COLUMN actor_user_id SET NOT NULL,
      ALTER COLUMN entity SET NOT NULL,
      ALTER COLUMN action TYPE VARCHAR(255) USING action::text,
      DROP COLUMN IF EXISTS table_name,
      DROP COLUMN IF EXISTS record_id,
      DROP COLUMN IF EXISTS old_data,
      DROP COLUMN IF EXISTS new_data,
      DROP COLUMN IF EXISTS ip_address,
      DROP COLUMN IF EXISTS user_agent,
      DROP COLUMN IF EXISTS description,
      DROP COLUMN IF EXISTS performed_by,
      DROP COLUMN IF EXISTS performed_at,
      DROP COLUMN IF EXISTS created_by;
  END IF;

  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'tenant_audit_logs'
      AND column_name = 'actor_user_id'
  ) THEN
    ALTER TABLE public.tenant_audit_logs
      ALTER COLUMN id SET DEFAULT gen_nano_id('tenant_audit_logs'),
      ALTER COLUMN action TYPE VARCHAR(255) USING action::text,
      ALTER COLUMN created_at TYPE TIMESTAMPTZ USING created_at::timestamptz;
  END IF;

  CREATE INDEX IF NOT EXISTS idx_tenant_audit_logs_actor
    ON public.tenant_audit_logs(actor_user_id);

  CREATE INDEX IF NOT EXISTS idx_tenant_audit_logs_entity
    ON public.tenant_audit_logs(entity, entity_id);

  DROP INDEX IF EXISTS public.idx_tenant_audit_logs_table;
  DROP INDEX IF EXISTS public.idx_tenant_audit_logs_record;
  DROP INDEX IF EXISTS public.idx_tenant_audit_logs_performed_time;
END
$$;

COMMIT;