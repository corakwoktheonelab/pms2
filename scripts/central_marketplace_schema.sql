-- Marketplace schema for central_db
-- Safe to apply multiple times on environments where the base central schema already exists.
-- Assumes existing helper function(s):
--   - gen_nano_id(prefix text)
--   - set_updated_at()

CREATE TABLE IF NOT EXISTS service_catalog_release (
  id VARCHAR(100) PRIMARY KEY
    DEFAULT gen_nano_id('service_catalog_release'),

  source_provider TEXT NOT NULL DEFAULT 'gitea',
  repo_owner TEXT NOT NULL,
  repo_name TEXT NOT NULL,
  repo_full_name TEXT NOT NULL,

  release_external_id TEXT,
  release_tag TEXT NOT NULL,
  release_name TEXT,
  release_body TEXT,
  release_page_url TEXT,
  release_api_url TEXT,
  tarball_url TEXT,
  zipball_url TEXT,

  manifest_path TEXT NOT NULL DEFAULT 'theone-service.manifest.json',
  manifest_status TEXT NOT NULL DEFAULT 'missing',
  manifest_error TEXT,
  manifest_json JSONB NOT NULL DEFAULT '{}'::jsonb,

  service_slug TEXT,
  service_key TEXT,
  display_name_zh TEXT,
  display_name_en TEXT,
  icon_url TEXT,
  auth_mode TEXT,
  kind TEXT,
  route_mode TEXT,
  route_slug TEXT,
  frontend_image TEXT,
  frontend_internal_port INTEGER,
  backend_image TEXT,
  backend_internal_port INTEGER,

  is_prerelease BOOLEAN NOT NULL DEFAULT FALSE,
  is_draft BOOLEAN NOT NULL DEFAULT FALSE,
  published_at TIMESTAMPTZ,
  synced_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  created_by VARCHAR(100),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by VARCHAR(100),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_by VARCHAR(100),
  deleted_at TIMESTAMPTZ,
  is_deleted BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_service_catalog_release_source_repo_tag_active
  ON service_catalog_release (source_provider, repo_full_name, release_tag)
  WHERE is_deleted = FALSE;

CREATE INDEX IF NOT EXISTS idx_service_catalog_release_slug_active
  ON service_catalog_release (service_slug, published_at DESC)
  WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS service_installation (
  id VARCHAR(100) PRIMARY KEY
    DEFAULT gen_nano_id('service_installation'),

  environment_code TEXT NOT NULL,
  service_slug TEXT NOT NULL,
  app_id TEXT,
  service_key TEXT,
  catalog_release_id VARCHAR(100),

  desired_state TEXT NOT NULL DEFAULT 'installed',
  install_status TEXT NOT NULL DEFAULT 'draft',
  planned_launch_url TEXT,
  install_values JSONB NOT NULL DEFAULT '{}'::jsonb,
  notes TEXT,
  last_error TEXT,

  created_by VARCHAR(100),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by VARCHAR(100),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_by VARCHAR(100),
  deleted_at TIMESTAMPTZ,
  is_deleted BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE INDEX IF NOT EXISTS idx_service_installation_env_slug_active
  ON service_installation (environment_code, service_slug, created_at DESC)
  WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_service_installation_status_active
  ON service_installation (install_status, desired_state)
  WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS service_runtime_allocation (
  id VARCHAR(100) PRIMARY KEY
    DEFAULT gen_nano_id('service_runtime_allocation'),

  installation_id VARCHAR(100),
  component TEXT NOT NULL,
  runtime_name TEXT,
  container_name TEXT,
  internal_port INTEGER,
  host_port INTEGER,
  health_url TEXT,
  health_status TEXT NOT NULL DEFAULT 'unknown',
  runtime_metadata JSONB NOT NULL DEFAULT '{}'::jsonb,

  created_by VARCHAR(100),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by VARCHAR(100),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_by VARCHAR(100),
  deleted_at TIMESTAMPTZ,
  is_deleted BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE INDEX IF NOT EXISTS idx_service_runtime_allocation_installation_active
  ON service_runtime_allocation (installation_id, component)
  WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS service_route_binding (
  id VARCHAR(100) PRIMARY KEY
    DEFAULT gen_nano_id('service_route_binding'),

  installation_id VARCHAR(100) NOT NULL,
  route_mode TEXT NOT NULL DEFAULT 'port',
  route_host TEXT,
  route_path TEXT,
  public_url TEXT,
  ingress_provider TEXT,
  binding_metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,

  created_by VARCHAR(100),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by VARCHAR(100),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_by VARCHAR(100),
  deleted_at TIMESTAMPTZ,
  is_deleted BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE INDEX IF NOT EXISTS idx_service_route_binding_installation_active
  ON service_route_binding (installation_id, route_mode)
  WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS service_install_operation (
  id VARCHAR(100) PRIMARY KEY
    DEFAULT gen_nano_id('service_install_operation'),

  installation_id VARCHAR(100),
  operation_type TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'queued',
  progress_percent INTEGER NOT NULL DEFAULT 0,
  current_step TEXT,

  started_at TIMESTAMPTZ,
  finished_at TIMESTAMPTZ,
  error_code TEXT,
  error_message TEXT,
  recovery_hint TEXT,

  rollback_status TEXT NOT NULL DEFAULT 'not_required',
  rollback_plan JSONB NOT NULL DEFAULT '{}'::jsonb,
  rollback_completed_at TIMESTAMPTZ,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,

  created_by VARCHAR(100),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by VARCHAR(100),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_by VARCHAR(100),
  deleted_at TIMESTAMPTZ,
  is_deleted BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE INDEX IF NOT EXISTS idx_service_install_operation_installation_active
  ON service_install_operation (installation_id, created_at DESC)
  WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_service_install_operation_status_active
  ON service_install_operation (status, rollback_status, created_at DESC)
  WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS service_install_operation_log (
  id VARCHAR(100) PRIMARY KEY
    DEFAULT gen_nano_id('service_install_operation_log'),

  operation_id VARCHAR(100) NOT NULL,
  log_order INTEGER NOT NULL DEFAULT 1,
  level TEXT NOT NULL DEFAULT 'info',
  phase TEXT,
  message TEXT NOT NULL,
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  occurred_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  created_by VARCHAR(100),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by VARCHAR(100),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_by VARCHAR(100),
  deleted_at TIMESTAMPTZ,
  is_deleted BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE INDEX IF NOT EXISTS idx_service_install_operation_log_operation_active
  ON service_install_operation_log (operation_id, log_order, occurred_at)
  WHERE deleted_at IS NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'fk_service_catalog_release_created_by'
  ) THEN
    ALTER TABLE service_catalog_release
      ADD CONSTRAINT fk_service_catalog_release_created_by
        FOREIGN KEY (created_by) REFERENCES central_user(id) ON DELETE SET NULL,
      ADD CONSTRAINT fk_service_catalog_release_updated_by
        FOREIGN KEY (updated_by) REFERENCES central_user(id) ON DELETE SET NULL,
      ADD CONSTRAINT fk_service_catalog_release_deleted_by
        FOREIGN KEY (deleted_by) REFERENCES central_user(id) ON DELETE SET NULL;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'fk_service_installation_catalog_release_id'
  ) THEN
    ALTER TABLE service_installation
      ADD CONSTRAINT fk_service_installation_catalog_release_id
        FOREIGN KEY (catalog_release_id) REFERENCES service_catalog_release(id) ON DELETE SET NULL,
      ADD CONSTRAINT fk_service_installation_created_by
        FOREIGN KEY (created_by) REFERENCES central_user(id) ON DELETE SET NULL,
      ADD CONSTRAINT fk_service_installation_updated_by
        FOREIGN KEY (updated_by) REFERENCES central_user(id) ON DELETE SET NULL,
      ADD CONSTRAINT fk_service_installation_deleted_by
        FOREIGN KEY (deleted_by) REFERENCES central_user(id) ON DELETE SET NULL;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'fk_service_runtime_allocation_installation_id'
  ) THEN
    ALTER TABLE service_runtime_allocation
      ADD CONSTRAINT fk_service_runtime_allocation_installation_id
        FOREIGN KEY (installation_id) REFERENCES service_installation(id) ON DELETE CASCADE,
      ADD CONSTRAINT fk_service_runtime_allocation_created_by
        FOREIGN KEY (created_by) REFERENCES central_user(id) ON DELETE SET NULL,
      ADD CONSTRAINT fk_service_runtime_allocation_updated_by
        FOREIGN KEY (updated_by) REFERENCES central_user(id) ON DELETE SET NULL,
      ADD CONSTRAINT fk_service_runtime_allocation_deleted_by
        FOREIGN KEY (deleted_by) REFERENCES central_user(id) ON DELETE SET NULL;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'fk_service_route_binding_installation_id'
  ) THEN
    ALTER TABLE service_route_binding
      ADD CONSTRAINT fk_service_route_binding_installation_id
        FOREIGN KEY (installation_id) REFERENCES service_installation(id) ON DELETE CASCADE,
      ADD CONSTRAINT fk_service_route_binding_created_by
        FOREIGN KEY (created_by) REFERENCES central_user(id) ON DELETE SET NULL,
      ADD CONSTRAINT fk_service_route_binding_updated_by
        FOREIGN KEY (updated_by) REFERENCES central_user(id) ON DELETE SET NULL,
      ADD CONSTRAINT fk_service_route_binding_deleted_by
        FOREIGN KEY (deleted_by) REFERENCES central_user(id) ON DELETE SET NULL;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'fk_service_install_operation_installation_id'
  ) THEN
    ALTER TABLE service_install_operation
      ADD CONSTRAINT fk_service_install_operation_installation_id
        FOREIGN KEY (installation_id) REFERENCES service_installation(id) ON DELETE CASCADE,
      ADD CONSTRAINT fk_service_install_operation_created_by
        FOREIGN KEY (created_by) REFERENCES central_user(id) ON DELETE SET NULL,
      ADD CONSTRAINT fk_service_install_operation_updated_by
        FOREIGN KEY (updated_by) REFERENCES central_user(id) ON DELETE SET NULL,
      ADD CONSTRAINT fk_service_install_operation_deleted_by
        FOREIGN KEY (deleted_by) REFERENCES central_user(id) ON DELETE SET NULL;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'fk_service_install_operation_log_operation_id'
  ) THEN
    ALTER TABLE service_install_operation_log
      ADD CONSTRAINT fk_service_install_operation_log_operation_id
        FOREIGN KEY (operation_id) REFERENCES service_install_operation(id) ON DELETE CASCADE,
      ADD CONSTRAINT fk_service_install_operation_log_created_by
        FOREIGN KEY (created_by) REFERENCES central_user(id) ON DELETE SET NULL,
      ADD CONSTRAINT fk_service_install_operation_log_updated_by
        FOREIGN KEY (updated_by) REFERENCES central_user(id) ON DELETE SET NULL,
      ADD CONSTRAINT fk_service_install_operation_log_deleted_by
        FOREIGN KEY (deleted_by) REFERENCES central_user(id) ON DELETE SET NULL;
  END IF;
END $$;

DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'service_catalog_release',
    'service_installation',
    'service_runtime_allocation',
    'service_route_binding',
    'service_install_operation',
    'service_install_operation_log'
  ]
  LOOP
    IF NOT EXISTS (
      SELECT 1
      FROM pg_trigger
      WHERE tgname = 'trg_set_updated_at_' || tbl
    ) THEN
      EXECUTE format(
        'CREATE TRIGGER %I
           BEFORE UPDATE ON %I
           FOR EACH ROW
           EXECUTE FUNCTION set_updated_at()',
        'trg_set_updated_at_' || tbl,
        tbl
      );
    END IF;
  END LOOP;
END $$;
