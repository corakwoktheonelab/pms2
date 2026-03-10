-- Add tenant_registry.tenant_seq and switch provider-managed database naming
-- to the central tenant sequence tracker.
-- Safe/idempotent for repeated runs.

BEGIN;

ALTER TABLE tenant_registries
  ADD COLUMN IF NOT EXISTS tenant_seq BIGINT;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'tenant_registry_tenant_seq_key'
      AND conrelid = 'tenant_registries'::regclass
  ) THEN
    ALTER TABLE tenant_registries
      ADD CONSTRAINT tenant_registry_tenant_seq_key UNIQUE (tenant_seq);
  END IF;
END $$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'id_sequence_trackers'
      AND column_name = 'company_code'
  ) THEN
    INSERT INTO id_sequence_trackers (table_name, company_code, current_seq, updated_at)
    SELECT 'tenant', NULL, 0, NOW()
    WHERE NOT EXISTS (
      SELECT 1
      FROM id_sequence_trackers
      WHERE table_name = 'tenant'
        AND company_code IS NULL
    );
  ELSE
    INSERT INTO id_sequence_trackers (table_name, current_seq, updated_at)
    SELECT 'tenant', 0, NOW()
    WHERE NOT EXISTS (
      SELECT 1
      FROM id_sequence_trackers
      WHERE table_name = 'tenant'
    );
  END IF;
END $$;

WITH base AS (
  SELECT COALESCE(MAX(tenant_seq), 0) AS max_seq
  FROM tenant_registries
),
missing AS (
  SELECT
    id,
    ROW_NUMBER() OVER (
      ORDER BY
        COALESCE(created_at, provisioned_at, NOW()) ASC,
        company_code ASC,
        id ASC
    ) AS row_num
  FROM tenant_registries
  WHERE tenant_seq IS NULL
)
UPDATE tenant_registries tr
SET tenant_seq = base.max_seq + missing.row_num
FROM missing
CROSS JOIN base
WHERE tr.id = missing.id;

DO $$
DECLARE
  has_database_hosting_type BOOLEAN;
  has_database_connection_details BOOLEAN;
  provider_filter TEXT;
  update_suffix TEXT := '';
BEGIN
  SELECT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'tenant_registries'
      AND column_name = 'database_hosting_type'
  ) INTO has_database_hosting_type;

  SELECT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'tenant_registries'
      AND column_name = 'database_connection_details'
  ) INTO has_database_connection_details;

  IF has_database_hosting_type THEN
    provider_filter := 'COALESCE(database_hosting_type, ''service-provider'') = ''service-provider''';
  ELSE
    provider_filter := 'db_name ~ ''^tenant_[a-z0-9_]+_db$'' OR db_name ~ ''^tenant_[0-9]{5}$''';
  END IF;

  IF has_database_connection_details THEN
    update_suffix := $json$
      , database_connection_details =
          jsonb_set(
            jsonb_set(
              jsonb_set(
                COALESCE(database_connection_details, '{}'::jsonb),
                '{tenantSeq}',
                to_jsonb(tenant_seq),
                true
              ),
              '{databaseName}',
              to_jsonb('tenant_' || LPAD(tenant_seq::text, 5, '0')),
              true
            ),
            '{dbName}',
            to_jsonb('tenant_' || LPAD(tenant_seq::text, 5, '0')),
            true
          )
    $json$;
  END IF;

  EXECUTE format(
    $sql$
      UPDATE tenant_registries
      SET
        db_name = 'tenant_' || LPAD(tenant_seq::text, 5, '0'),
        updated_at = NOW()
        %s
      WHERE tenant_seq IS NOT NULL
        AND (%s)
        AND db_name IS DISTINCT FROM 'tenant_' || LPAD(tenant_seq::text, 5, '0')
    $sql$,
    update_suffix,
    provider_filter
  );
END $$;

DO $$
DECLARE
  max_seq BIGINT;
BEGIN
  SELECT COALESCE(MAX(tenant_seq), 0)
  INTO max_seq
  FROM tenant_registries;

  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'id_sequence_trackers'
      AND column_name = 'company_code'
  ) THEN
    UPDATE id_sequence_trackers
    SET current_seq = GREATEST(current_seq, max_seq),
        updated_at = NOW()
    WHERE table_name = 'tenant'
      AND company_code IS NULL;
  ELSE
    UPDATE id_sequence_trackers
    SET current_seq = GREATEST(current_seq, max_seq),
        updated_at = NOW()
    WHERE table_name = 'tenant';
  END IF;
END $$;

COMMIT;

-- Verification:
-- SELECT company_code, tenant_seq, db_name FROM tenant_registries ORDER BY tenant_seq;
-- SELECT table_name, current_seq FROM id_sequence_trackers WHERE table_name = 'tenant';
