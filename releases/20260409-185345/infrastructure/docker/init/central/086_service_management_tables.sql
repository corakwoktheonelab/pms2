-- =============================================================
-- 085_service_management_tables.sql
-- Purpose:
--   Add service management tables that exist in central.sql but are
--   missing from older central DB variants such as lims_central_db.
-- Notes:
--   - Safe to run multiple times
--   - Intentionally does NOT recreate tenant_db_connection
--   - Focuses only on missing tables / constraints / indexes
-- =============================================================

DO $$
BEGIN
  RAISE NOTICE '▶ Starting 085_service_management_tables.sql';
END $$;

BEGIN;

-- =============================================================
-- 1. Base tables
-- =============================================================

CREATE TABLE IF NOT EXISTS public.os_service_registry (
  id character varying(100) DEFAULT public.gen_nano_id('os_service_registry'::text) NOT NULL,
  service_key text,
  app_id text NOT NULL,
  kind text DEFAULT 'micro'::text NOT NULL,
  launch_url text NOT NULL,
  icon_url text,
  auth_mode text DEFAULT 'none'::text NOT NULL,
  sort_order integer DEFAULT 1000 NOT NULL,
  requires_central_admin boolean DEFAULT false NOT NULL,
  allowed_account_types jsonb DEFAULT '[]'::jsonb NOT NULL,
  allowed_display_role_keys jsonb DEFAULT '[]'::jsonb NOT NULL,
  allowed_company_codes jsonb DEFAULT '[]'::jsonb NOT NULL,
  allowed_tenant_role_names jsonb DEFAULT '[]'::jsonb NOT NULL,
  search_keywords jsonb DEFAULT '[]'::jsonb NOT NULL,
  is_enabled boolean DEFAULT true NOT NULL,
  created_by character varying(100),
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_by character varying(100),
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  deleted_by character varying(100),
  deleted_at timestamp with time zone,
  is_deleted boolean DEFAULT false NOT NULL
);

CREATE TABLE IF NOT EXISTS public.os_service_i18n (
  id character varying(100) DEFAULT public.gen_nano_id('os_service_i18n'::text) NOT NULL,
  service_id character varying(100) NOT NULL,
  locale text NOT NULL,
  title text NOT NULL,
  badge text,
  description text,
  search_keywords jsonb DEFAULT '[]'::jsonb NOT NULL,
  created_by character varying(100),
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_by character varying(100),
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  deleted_by character varying(100),
  deleted_at timestamp with time zone,
  is_deleted boolean DEFAULT false NOT NULL
);

CREATE TABLE IF NOT EXISTS public.service_catalog_release (
  id character varying(100) DEFAULT public.gen_nano_id('service_catalog_release'::text) NOT NULL,
  source_provider text DEFAULT 'gitea'::text NOT NULL,
  repo_owner text NOT NULL,
  repo_name text NOT NULL,
  repo_full_name text NOT NULL,
  release_external_id text,
  release_tag text NOT NULL,
  release_name text,
  release_body text,
  release_page_url text,
  release_api_url text,
  tarball_url text,
  zipball_url text,
  manifest_path text DEFAULT 'theone-service.manifest.json'::text NOT NULL,
  manifest_status text DEFAULT 'missing'::text NOT NULL,
  manifest_error text,
  manifest_json jsonb DEFAULT '{}'::jsonb NOT NULL,
  service_slug text,
  service_key text,
  display_name_zh text,
  display_name_en text,
  icon_url text,
  auth_mode text,
  kind text,
  route_mode text,
  route_slug text,
  frontend_image text,
  frontend_internal_port integer,
  backend_image text,
  backend_internal_port integer,
  is_prerelease boolean DEFAULT false NOT NULL,
  is_draft boolean DEFAULT false NOT NULL,
  published_at timestamp with time zone,
  synced_at timestamp with time zone DEFAULT now() NOT NULL,
  created_by character varying(100),
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_by character varying(100),
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  deleted_by character varying(100),
  deleted_at timestamp with time zone,
  is_deleted boolean DEFAULT false NOT NULL
);

CREATE TABLE IF NOT EXISTS public.service_installation (
  id character varying(100) DEFAULT public.gen_nano_id('service_installation'::text) NOT NULL,
  environment_code text NOT NULL,
  service_slug text NOT NULL,
  app_id text,
  service_key text,
  catalog_release_id character varying(100),
  desired_state text DEFAULT 'installed'::text NOT NULL,
  install_status text DEFAULT 'draft'::text NOT NULL,
  planned_launch_url text,
  install_values jsonb DEFAULT '{}'::jsonb NOT NULL,
  notes text,
  last_error text,
  created_by character varying(100),
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_by character varying(100),
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  deleted_by character varying(100),
  deleted_at timestamp with time zone,
  is_deleted boolean DEFAULT false NOT NULL
);

CREATE TABLE IF NOT EXISTS public.service_install_operation (
  id character varying(100) DEFAULT public.gen_nano_id('service_install_operation'::text) NOT NULL,
  installation_id character varying(100),
  operation_type text NOT NULL,
  status text DEFAULT 'queued'::text NOT NULL,
  progress_percent integer DEFAULT 0 NOT NULL,
  current_step text,
  started_at timestamp with time zone,
  finished_at timestamp with time zone,
  error_code text,
  error_message text,
  recovery_hint text,
  rollback_status text DEFAULT 'not_required'::text NOT NULL,
  rollback_plan jsonb DEFAULT '{}'::jsonb NOT NULL,
  rollback_completed_at timestamp with time zone,
  metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
  created_by character varying(100),
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_by character varying(100),
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  deleted_by character varying(100),
  deleted_at timestamp with time zone,
  is_deleted boolean DEFAULT false NOT NULL
);

CREATE TABLE IF NOT EXISTS public.service_install_operation_log (
  id character varying(100) DEFAULT public.gen_nano_id('service_install_operation_log'::text) NOT NULL,
  operation_id character varying(100) NOT NULL,
  log_order integer DEFAULT 1 NOT NULL,
  level text DEFAULT 'info'::text NOT NULL,
  phase text,
  message text NOT NULL,
  details jsonb DEFAULT '{}'::jsonb NOT NULL,
  occurred_at timestamp with time zone DEFAULT now() NOT NULL,
  created_by character varying(100),
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_by character varying(100),
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  deleted_by character varying(100),
  deleted_at timestamp with time zone,
  is_deleted boolean DEFAULT false NOT NULL
);

CREATE TABLE IF NOT EXISTS public.service_route_binding (
  id character varying(100) DEFAULT public.gen_nano_id('service_route_binding'::text) NOT NULL,
  installation_id character varying(100) NOT NULL,
  route_mode text DEFAULT 'port'::text NOT NULL,
  route_host text,
  route_path text,
  public_url text,
  ingress_provider text,
  binding_metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
  is_active boolean DEFAULT true NOT NULL,
  created_by character varying(100),
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_by character varying(100),
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  deleted_by character varying(100),
  deleted_at timestamp with time zone,
  is_deleted boolean DEFAULT false NOT NULL
);

CREATE TABLE IF NOT EXISTS public.service_runtime_allocation (
  id character varying(100) DEFAULT public.gen_nano_id('service_runtime_allocation'::text) NOT NULL,
  installation_id character varying(100),
  component text NOT NULL,
  runtime_name text,
  container_name text,
  internal_port integer,
  host_port integer,
  health_url text,
  health_status text DEFAULT 'unknown'::text NOT NULL,
  runtime_metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
  created_by character varying(100),
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_by character varying(100),
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  deleted_by character varying(100),
  deleted_at timestamp with time zone,
  is_deleted boolean DEFAULT false NOT NULL
);

-- =============================================================
-- 2. Primary keys and unique constraints
-- =============================================================

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.table_constraints
    WHERE table_schema = 'public'
      AND table_name = 'os_service_registry'
      AND constraint_name = 'os_service_registry_pkey'
  ) THEN
    ALTER TABLE ONLY public.os_service_registry
      ADD CONSTRAINT os_service_registry_pkey PRIMARY KEY (id);
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.table_constraints
    WHERE table_schema = 'public'
      AND table_name = 'os_service_registry'
      AND constraint_name = 'os_service_registry_app_id_key'
  ) THEN
    ALTER TABLE ONLY public.os_service_registry
      ADD CONSTRAINT os_service_registry_app_id_key UNIQUE (app_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.table_constraints
    WHERE table_schema = 'public'
      AND table_name = 'os_service_i18n'
      AND constraint_name = 'os_service_i18n_pkey'
  ) THEN
    ALTER TABLE ONLY public.os_service_i18n
      ADD CONSTRAINT os_service_i18n_pkey PRIMARY KEY (id);
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.table_constraints
    WHERE table_schema = 'public'
      AND table_name = 'os_service_i18n'
      AND constraint_name = 'uq_os_service_i18n_active'
  ) THEN
    ALTER TABLE ONLY public.os_service_i18n
      ADD CONSTRAINT uq_os_service_i18n_active UNIQUE (service_id, locale, is_deleted);
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.table_constraints
    WHERE table_schema = 'public'
      AND table_name = 'service_catalog_release'
      AND constraint_name = 'service_catalog_release_pkey'
  ) THEN
    ALTER TABLE ONLY public.service_catalog_release
      ADD CONSTRAINT service_catalog_release_pkey PRIMARY KEY (id);
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.table_constraints
    WHERE table_schema = 'public'
      AND table_name = 'service_installation'
      AND constraint_name = 'service_installation_pkey'
  ) THEN
    ALTER TABLE ONLY public.service_installation
      ADD CONSTRAINT service_installation_pkey PRIMARY KEY (id);
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.table_constraints
    WHERE table_schema = 'public'
      AND table_name = 'service_install_operation'
      AND constraint_name = 'service_install_operation_pkey'
  ) THEN
    ALTER TABLE ONLY public.service_install_operation
      ADD CONSTRAINT service_install_operation_pkey PRIMARY KEY (id);
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.table_constraints
    WHERE table_schema = 'public'
      AND table_name = 'service_install_operation_log'
      AND constraint_name = 'service_install_operation_log_pkey'
  ) THEN
    ALTER TABLE ONLY public.service_install_operation_log
      ADD CONSTRAINT service_install_operation_log_pkey PRIMARY KEY (id);
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.table_constraints
    WHERE table_schema = 'public'
      AND table_name = 'service_route_binding'
      AND constraint_name = 'service_route_binding_pkey'
  ) THEN
    ALTER TABLE ONLY public.service_route_binding
      ADD CONSTRAINT service_route_binding_pkey PRIMARY KEY (id);
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.table_constraints
    WHERE table_schema = 'public'
      AND table_name = 'service_runtime_allocation'
      AND constraint_name = 'service_runtime_allocation_pkey'
  ) THEN
    ALTER TABLE ONLY public.service_runtime_allocation
      ADD CONSTRAINT service_runtime_allocation_pkey PRIMARY KEY (id);
  END IF;
END $$;

-- =============================================================
-- 3. Secondary indexes
-- =============================================================

CREATE INDEX IF NOT EXISTS idx_os_service_i18n_locale_active
  ON public.os_service_i18n USING btree (locale, service_id)
  WHERE (deleted_at IS NULL);

CREATE INDEX IF NOT EXISTS idx_os_service_registry_active
  ON public.os_service_registry USING btree (sort_order, app_id)
  WHERE ((is_enabled = true) AND (deleted_at IS NULL));

CREATE INDEX IF NOT EXISTS idx_os_service_registry_service_key_active
  ON public.os_service_registry USING btree (service_key)
  WHERE ((service_key IS NOT NULL) AND (is_enabled = true) AND (deleted_at IS NULL));

CREATE INDEX IF NOT EXISTS idx_service_catalog_release_slug_active
  ON public.service_catalog_release USING btree (service_slug, published_at DESC)
  WHERE (deleted_at IS NULL);

CREATE UNIQUE INDEX IF NOT EXISTS uq_service_catalog_release_source_repo_tag_active
  ON public.service_catalog_release USING btree (source_provider, repo_full_name, release_tag)
  WHERE (is_deleted = false);

CREATE INDEX IF NOT EXISTS idx_service_installation_env_slug_active
  ON public.service_installation USING btree (environment_code, service_slug, created_at DESC)
  WHERE (deleted_at IS NULL);

CREATE INDEX IF NOT EXISTS idx_service_installation_status_active
  ON public.service_installation USING btree (install_status, desired_state)
  WHERE (deleted_at IS NULL);

CREATE INDEX IF NOT EXISTS idx_service_install_operation_installation_active
  ON public.service_install_operation USING btree (installation_id, created_at DESC)
  WHERE (deleted_at IS NULL);

CREATE INDEX IF NOT EXISTS idx_service_install_operation_status_active
  ON public.service_install_operation USING btree (status, rollback_status, created_at DESC)
  WHERE (deleted_at IS NULL);

CREATE INDEX IF NOT EXISTS idx_service_install_operation_log_operation_active
  ON public.service_install_operation_log USING btree (operation_id, log_order, occurred_at)
  WHERE (deleted_at IS NULL);

CREATE INDEX IF NOT EXISTS idx_service_route_binding_installation_active
  ON public.service_route_binding USING btree (installation_id, route_mode)
  WHERE (deleted_at IS NULL);

CREATE INDEX IF NOT EXISTS idx_service_runtime_allocation_installation_active
  ON public.service_runtime_allocation USING btree (installation_id, component)
  WHERE (deleted_at IS NULL);

-- =============================================================
-- 4. Foreign keys
-- =============================================================

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE table_schema = 'public'
      AND table_name = 'os_service_registry'
      AND constraint_name = 'fk_os_service_registry_created_by'
  ) THEN
    ALTER TABLE ONLY public.os_service_registry
      ADD CONSTRAINT fk_os_service_registry_created_by
        FOREIGN KEY (created_by) REFERENCES public.central_user(id) ON DELETE SET NULL,
      ADD CONSTRAINT fk_os_service_registry_updated_by
        FOREIGN KEY (updated_by) REFERENCES public.central_user(id) ON DELETE SET NULL,
      ADD CONSTRAINT fk_os_service_registry_deleted_by
        FOREIGN KEY (deleted_by) REFERENCES public.central_user(id) ON DELETE SET NULL;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE table_schema = 'public'
      AND table_name = 'os_service_i18n'
      AND constraint_name = 'fk_os_service_i18n_created_by'
  ) THEN
    ALTER TABLE ONLY public.os_service_i18n
      ADD CONSTRAINT fk_os_service_i18n_created_by
        FOREIGN KEY (created_by) REFERENCES public.central_user(id) ON DELETE SET NULL,
      ADD CONSTRAINT fk_os_service_i18n_updated_by
        FOREIGN KEY (updated_by) REFERENCES public.central_user(id) ON DELETE SET NULL,
      ADD CONSTRAINT fk_os_service_i18n_deleted_by
        FOREIGN KEY (deleted_by) REFERENCES public.central_user(id) ON DELETE SET NULL,
      ADD CONSTRAINT fk_os_service_i18n_service_id
        FOREIGN KEY (service_id) REFERENCES public.os_service_registry(id) ON DELETE CASCADE;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE table_schema = 'public'
      AND table_name = 'service_catalog_release'
      AND constraint_name = 'fk_service_catalog_release_created_by'
  ) THEN
    ALTER TABLE ONLY public.service_catalog_release
      ADD CONSTRAINT fk_service_catalog_release_created_by
        FOREIGN KEY (created_by) REFERENCES public.central_user(id) ON DELETE SET NULL,
      ADD CONSTRAINT fk_service_catalog_release_updated_by
        FOREIGN KEY (updated_by) REFERENCES public.central_user(id) ON DELETE SET NULL,
      ADD CONSTRAINT fk_service_catalog_release_deleted_by
        FOREIGN KEY (deleted_by) REFERENCES public.central_user(id) ON DELETE SET NULL;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE table_schema = 'public'
      AND table_name = 'service_installation'
      AND constraint_name = 'fk_service_installation_catalog_release_id'
  ) THEN
    ALTER TABLE ONLY public.service_installation
      ADD CONSTRAINT fk_service_installation_catalog_release_id
        FOREIGN KEY (catalog_release_id) REFERENCES public.service_catalog_release(id) ON DELETE SET NULL,
      ADD CONSTRAINT fk_service_installation_created_by
        FOREIGN KEY (created_by) REFERENCES public.central_user(id) ON DELETE SET NULL,
      ADD CONSTRAINT fk_service_installation_updated_by
        FOREIGN KEY (updated_by) REFERENCES public.central_user(id) ON DELETE SET NULL,
      ADD CONSTRAINT fk_service_installation_deleted_by
        FOREIGN KEY (deleted_by) REFERENCES public.central_user(id) ON DELETE SET NULL;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE table_schema = 'public'
      AND table_name = 'service_install_operation'
      AND constraint_name = 'fk_service_install_operation_installation_id'
  ) THEN
    ALTER TABLE ONLY public.service_install_operation
      ADD CONSTRAINT fk_service_install_operation_installation_id
        FOREIGN KEY (installation_id) REFERENCES public.service_installation(id) ON DELETE CASCADE,
      ADD CONSTRAINT fk_service_install_operation_created_by
        FOREIGN KEY (created_by) REFERENCES public.central_user(id) ON DELETE SET NULL,
      ADD CONSTRAINT fk_service_install_operation_updated_by
        FOREIGN KEY (updated_by) REFERENCES public.central_user(id) ON DELETE SET NULL,
      ADD CONSTRAINT fk_service_install_operation_deleted_by
        FOREIGN KEY (deleted_by) REFERENCES public.central_user(id) ON DELETE SET NULL;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE table_schema = 'public'
      AND table_name = 'service_install_operation_log'
      AND constraint_name = 'fk_service_install_operation_log_operation_id'
  ) THEN
    ALTER TABLE ONLY public.service_install_operation_log
      ADD CONSTRAINT fk_service_install_operation_log_operation_id
        FOREIGN KEY (operation_id) REFERENCES public.service_install_operation(id) ON DELETE CASCADE,
      ADD CONSTRAINT fk_service_install_operation_log_created_by
        FOREIGN KEY (created_by) REFERENCES public.central_user(id) ON DELETE SET NULL,
      ADD CONSTRAINT fk_service_install_operation_log_updated_by
        FOREIGN KEY (updated_by) REFERENCES public.central_user(id) ON DELETE SET NULL,
      ADD CONSTRAINT fk_service_install_operation_log_deleted_by
        FOREIGN KEY (deleted_by) REFERENCES public.central_user(id) ON DELETE SET NULL;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE table_schema = 'public'
      AND table_name = 'service_route_binding'
      AND constraint_name = 'fk_service_route_binding_installation_id'
  ) THEN
    ALTER TABLE ONLY public.service_route_binding
      ADD CONSTRAINT fk_service_route_binding_installation_id
        FOREIGN KEY (installation_id) REFERENCES public.service_installation(id) ON DELETE CASCADE,
      ADD CONSTRAINT fk_service_route_binding_created_by
        FOREIGN KEY (created_by) REFERENCES public.central_user(id) ON DELETE SET NULL,
      ADD CONSTRAINT fk_service_route_binding_updated_by
        FOREIGN KEY (updated_by) REFERENCES public.central_user(id) ON DELETE SET NULL,
      ADD CONSTRAINT fk_service_route_binding_deleted_by
        FOREIGN KEY (deleted_by) REFERENCES public.central_user(id) ON DELETE SET NULL;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE table_schema = 'public'
      AND table_name = 'service_runtime_allocation'
      AND constraint_name = 'fk_service_runtime_allocation_installation_id'
  ) THEN
    ALTER TABLE ONLY public.service_runtime_allocation
      ADD CONSTRAINT fk_service_runtime_allocation_installation_id
        FOREIGN KEY (installation_id) REFERENCES public.service_installation(id) ON DELETE CASCADE,
      ADD CONSTRAINT fk_service_runtime_allocation_created_by
        FOREIGN KEY (created_by) REFERENCES public.central_user(id) ON DELETE SET NULL,
      ADD CONSTRAINT fk_service_runtime_allocation_updated_by
        FOREIGN KEY (updated_by) REFERENCES public.central_user(id) ON DELETE SET NULL,
      ADD CONSTRAINT fk_service_runtime_allocation_deleted_by
        FOREIGN KEY (deleted_by) REFERENCES public.central_user(id) ON DELETE SET NULL;
  END IF;
END $$;

COMMIT;

DO $$
BEGIN
  RAISE NOTICE '✓ Completed 083_service_management_tables.sql';
END $$;
