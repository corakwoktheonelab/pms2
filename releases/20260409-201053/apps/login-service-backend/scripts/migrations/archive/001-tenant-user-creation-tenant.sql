-- ARCHIVED: legacy migration for an older tenant-user-creation tenant schema.
-- Do not run on the current tenant template; it diverges from
-- `docker/init/tenant_template_final/`.
-- =============================================================
-- =============================================================
-- TENANT USER CREATION SYSTEM - TENANT DATABASE MIGRATION
-- Purpose: Add/update tables for tenant user creation system
-- Version: 1.0.0
-- Compatible: PostgreSQL 18 / tenant schema
-- =============================================================

DO $
BEGIN
  RAISE NOTICE '▶ Applying tenant-user-creation tenant database migration...';
END $;

-- ---------------------------------------------------------------
-- 1. UPDATE PERSONAL TABLE
-- ---------------------------------------------------------------

DO $
BEGIN
  -- Add enhanced fields for tenant-user-creation spec
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'personal' AND column_name = 'full_name') THEN
    ALTER TABLE personal ADD COLUMN full_name VARCHAR(50);
    UPDATE personal SET full_name = COALESCE(first_name || ' ' || last_name, first_name, display_name) WHERE full_name IS NULL;
    RAISE NOTICE '✓ Added full_name column to personal';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'personal' AND column_name = 'contact_email') THEN
    ALTER TABLE personal ADD COLUMN contact_email VARCHAR(255) UNIQUE;
    RAISE NOTICE '✓ Added contact_email column to personal';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'personal' AND column_name = 'phone_number') THEN
    ALTER TABLE personal ADD COLUMN phone_number VARCHAR(20);
    RAISE NOTICE '✓ Added phone_number column to personal';
  END IF;

  -- Make tenant_user_id nullable for new workflow
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'personal' AND column_name = 'tenant_user_id' AND is_nullable = 'NO') THEN
    ALTER TABLE personal ALTER COLUMN tenant_user_id DROP NOT NULL;
    RAISE NOTICE '✓ Made tenant_user_id nullable in personal table';
  END IF;
END $;

-- ---------------------------------------------------------------
-- 2. UPDATE TENANT_USER TABLE
-- ---------------------------------------------------------------

DO $
BEGIN
  -- Add enhanced fields for tenant-user-creation spec
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'tenant_user' AND column_name = 'personal_id') THEN
    ALTER TABLE tenant_user ADD COLUMN personal_id VARCHAR(50) UNIQUE;
    RAISE NOTICE '✓ Added personal_id column to tenant_user';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'tenant_user' AND column_name = 'username') THEN
    ALTER TABLE tenant_user ADD COLUMN username VARCHAR(50) UNIQUE;
    RAISE NOTICE '✓ Added username column to tenant_user';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'tenant_user' AND column_name = 'password_hash') THEN
    ALTER TABLE tenant_user ADD COLUMN password_hash VARCHAR(255);
    RAISE NOTICE '✓ Added password_hash column to tenant_user';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'tenant_user' AND column_name = 'is_active') THEN
    ALTER TABLE tenant_user ADD COLUMN is_active BOOLEAN DEFAULT FALSE;
    RAISE NOTICE '✓ Added is_active column to tenant_user';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'tenant_user' AND column_name = 'first_login') THEN
    ALTER TABLE tenant_user ADD COLUMN first_login BOOLEAN DEFAULT TRUE;
    RAISE NOTICE '✓ Added first_login column to tenant_user';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'tenant_user' AND column_name = 'created_by') THEN
    ALTER TABLE tenant_user ADD COLUMN created_by VARCHAR(50) NOT NULL DEFAULT 'system';
    RAISE NOTICE '✓ Added created_by column to tenant_user';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'tenant_user' AND column_name = 'updated_by') THEN
    ALTER TABLE tenant_user ADD COLUMN updated_by VARCHAR(50);
    RAISE NOTICE '✓ Added updated_by column to tenant_user';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'tenant_user' AND column_name = 'updated_at') THEN
    ALTER TABLE tenant_user ADD COLUMN updated_at TIMESTAMPTZ;
    RAISE NOTICE '✓ Added updated_at column to tenant_user';
  END IF;

  -- Make existing columns nullable for backward compatibility
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'tenant_user' AND column_name = 'central_user_id' AND is_nullable = 'NO') THEN
    ALTER TABLE tenant_user ALTER COLUMN central_user_id DROP NOT NULL;
    RAISE NOTICE '✓ Made central_user_id nullable in tenant_user table';
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'tenant_user' AND column_name = 'role' AND is_nullable = 'NO') THEN
    ALTER TABLE tenant_user ALTER COLUMN role DROP NOT NULL;
    RAISE NOTICE '✓ Made role nullable in tenant_user table';
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'tenant_user' AND column_name = 'status' AND is_nullable = 'NO') THEN
    ALTER TABLE tenant_user ALTER COLUMN status DROP NOT NULL;
    RAISE NOTICE '✓ Made status nullable in tenant_user table';
  END IF;
END $;

-- ---------------------------------------------------------------
-- 3. UPDATE USER_ROLE TABLE
-- ---------------------------------------------------------------

DO $
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'user_role' AND column_name = 'role_name') THEN
    ALTER TABLE user_role ADD COLUMN role_name VARCHAR(50);
    RAISE NOTICE '✓ Added role_name column to user_role';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'user_role' AND column_name = 'assigned_by') THEN
    ALTER TABLE user_role ADD COLUMN assigned_by VARCHAR(50);
    RAISE NOTICE '✓ Added assigned_by column to user_role';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'user_role' AND column_name = 'assigned_at') THEN
    ALTER TABLE user_role ADD COLUMN assigned_at TIMESTAMPTZ DEFAULT NOW();
    RAISE NOTICE '✓ Added assigned_at column to user_role';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'user_role' AND column_name = 'is_active') THEN
    ALTER TABLE user_role ADD COLUMN is_active BOOLEAN DEFAULT TRUE;
    RAISE NOTICE '✓ Added is_active column to user_role';
  END IF;
END $;

-- ---------------------------------------------------------------
-- 4. CREATE USER_PERMISSION TABLE
-- ---------------------------------------------------------------

CREATE TABLE IF NOT EXISTS user_permission (
  id VARCHAR(50) PRIMARY KEY DEFAULT gen_nano_id('user_permission'),
  personal_id VARCHAR(50) NOT NULL,
  permission_name VARCHAR(50) NOT NULL,
  granted_by VARCHAR(50) NOT NULL,
  granted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  
  -- Audit fields
  created_by VARCHAR(50),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  
  -- Constraints
  UNIQUE(personal_id, permission_name),
  FOREIGN KEY (personal_id) REFERENCES personal(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_user_permission_personal_id ON user_permission(personal_id);
CREATE INDEX IF NOT EXISTS idx_user_permission_name ON user_permission(permission_name);
CREATE INDEX IF NOT EXISTS idx_user_permission_active ON user_permission(is_active);

DO $
BEGIN
  RAISE NOTICE '✓ Created user_permission table';
END $;

-- ---------------------------------------------------------------
-- 5. UPDATE TENANT_AUDIT_LOGS TABLE
-- ---------------------------------------------------------------

DO $
BEGIN
  -- Add enhanced audit fields
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'tenant_audit_logs' AND column_name = 'entity_type') THEN
    ALTER TABLE tenant_audit_logs ADD COLUMN entity_type VARCHAR(50);
    UPDATE tenant_audit_logs SET entity_type = entity WHERE entity_type IS NULL;
    RAISE NOTICE '✓ Added entity_type column to tenant_audit_logs';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'tenant_audit_logs' AND column_name = 'entity_id') THEN
    ALTER TABLE tenant_audit_logs ADD COLUMN entity_id VARCHAR(50);
    UPDATE tenant_audit_logs SET entity_id = entityId WHERE entity_id IS NULL;
    RAISE NOTICE '✓ Added entity_id column to tenant_audit_logs';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'tenant_audit_logs' AND column_name = 'details') THEN
    ALTER TABLE tenant_audit_logs ADD COLUMN details JSONB;
    UPDATE tenant_audit_logs SET details = detail WHERE details IS NULL;
    RAISE NOTICE '✓ Added details column to tenant_audit_logs';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'tenant_audit_logs' AND column_name = 'ip_address') THEN
    ALTER TABLE tenant_audit_logs ADD COLUMN ip_address VARCHAR(50);
    RAISE NOTICE '✓ Added ip_address column to tenant_audit_logs';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'tenant_audit_logs' AND column_name = 'user_agent') THEN
    ALTER TABLE tenant_audit_logs ADD COLUMN user_agent TEXT;
    RAISE NOTICE '✓ Added user_agent column to tenant_audit_logs';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'tenant_audit_logs' AND column_name = 'session_id') THEN
    ALTER TABLE tenant_audit_logs ADD COLUMN session_id VARCHAR(255);
    RAISE NOTICE '✓ Added session_id column to tenant_audit_logs';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'tenant_audit_logs' AND column_name = 'timestamp') THEN
    ALTER TABLE tenant_audit_logs ADD COLUMN timestamp TIMESTAMPTZ DEFAULT NOW();
    UPDATE tenant_audit_logs SET timestamp = created_at WHERE timestamp IS NULL;
    RAISE NOTICE '✓ Added timestamp column to tenant_audit_logs';
  END IF;

  -- Rename user_id column for clarity
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'tenant_audit_logs' AND column_name = 'actor_user_id') THEN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'tenant_audit_logs' AND column_name = 'user_id') THEN
      ALTER TABLE tenant_audit_logs RENAME COLUMN actor_user_id TO user_id;
      RAISE NOTICE '✓ Renamed actor_user_id to user_id in tenant_audit_logs';
    END IF;
  END IF;
END $;

-- ---------------------------------------------------------------
-- 6. CREATE INDEXES FOR PERFORMANCE
-- ---------------------------------------------------------------

CREATE INDEX IF NOT EXISTS idx_personal_contact_email ON personal(contact_email);
CREATE INDEX IF NOT EXISTS idx_personal_phone_number ON personal(phone_number);
CREATE INDEX IF NOT EXISTS idx_tenant_user_personal_id ON tenant_user(personal_id);
CREATE INDEX IF NOT EXISTS idx_tenant_user_username ON tenant_user(username);
CREATE INDEX IF NOT EXISTS idx_tenant_user_active ON tenant_user(is_active);
CREATE INDEX IF NOT EXISTS idx_user_role_assigned_by ON user_role(assigned_by);
CREATE INDEX IF NOT EXISTS idx_user_role_active ON user_role(is_active);
CREATE INDEX IF NOT EXISTS idx_tenant_audit_entity_type ON tenant_audit_logs(entity_type);
CREATE INDEX IF NOT EXISTS idx_tenant_audit_session_id ON tenant_audit_logs(session_id);

-- ---------------------------------------------------------------
-- 7. ADD FOREIGN KEY CONSTRAINTS
-- ---------------------------------------------------------------

DO $
BEGIN
  -- Add FK constraint for tenant_user.personal_id
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'fk_tenant_user_personal_id'
  ) THEN
    ALTER TABLE tenant_user
    ADD CONSTRAINT fk_tenant_user_personal_id
    FOREIGN KEY (personal_id)
    REFERENCES personal(id)
    ON DELETE SET NULL;
    RAISE NOTICE '✓ Added FK constraint for tenant_user.personal_id';
  END IF;
END $;

-- ---------------------------------------------------------------
-- 8. UPDATE TRIGGERS FOR AUDIT LOGGING
-- ---------------------------------------------------------------

-- Create enhanced audit trigger function for tenant database
CREATE OR REPLACE FUNCTION tenant_trg_insert_audit_log()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $
DECLARE
  v_event_type TEXT;
  v_actor TEXT;
  v_record_id TEXT;
BEGIN
  -- Resolve event type
  IF TG_OP = 'INSERT' THEN
    v_event_type := 'INSERT';
    v_record_id := NEW.id::TEXT;
  ELSIF TG_OP = 'UPDATE' THEN
    v_event_type := 'UPDATE';
    v_record_id := NEW.id::TEXT;
  ELSIF TG_OP = 'DELETE' THEN
    v_event_type := 'DELETE';
    v_record_id := OLD.id::TEXT;
  END IF;

  -- Resolve actor
  v_actor := COALESCE(
    current_setting('app.user_id', true),
    current_setting('app.login_id', true),
    'system'
  );

  INSERT INTO tenant_audit_logs (
    user_id,
    action,
    entity_type,
    entity_id,
    details,
    ip_address,
    user_agent,
    session_id,
    timestamp,
    created_at
  ) VALUES (
    v_actor,
    v_event_type,
    TG_TABLE_NAME,
    v_record_id,
    jsonb_build_object(
      'table', TG_TABLE_NAME,
      'operation', TG_OP,
      'old', CASE WHEN TG_OP IN ('UPDATE','DELETE') THEN to_jsonb(OLD) ELSE NULL END,
      'new', CASE WHEN TG_OP IN ('INSERT','UPDATE') THEN to_jsonb(NEW) ELSE NULL END
    ),
    current_setting('app.ip_address', true),
    current_setting('app.user_agent', true),
    current_setting('app.session_id', true),
    now(),
    now()
  );

  RETURN NULL;
END;
$;

-- Apply audit triggers to key tables
DROP TRIGGER IF EXISTS trg_personal_audit ON personal;
CREATE TRIGGER trg_personal_audit
  AFTER INSERT OR UPDATE OR DELETE ON personal
  FOR EACH ROW EXECUTE FUNCTION tenant_trg_insert_audit_log();

DROP TRIGGER IF EXISTS trg_tenant_user_audit ON tenant_user;
CREATE TRIGGER trg_tenant_user_audit
  AFTER INSERT OR UPDATE OR DELETE ON tenant_user
  FOR EACH ROW EXECUTE FUNCTION tenant_trg_insert_audit_log();

DROP TRIGGER IF EXISTS trg_user_role_audit ON user_role;
CREATE TRIGGER trg_user_role_audit
  AFTER INSERT OR UPDATE OR DELETE ON user_role
  FOR EACH ROW EXECUTE FUNCTION tenant_trg_insert_audit_log();

DROP TRIGGER IF EXISTS trg_user_permission_audit ON user_permission;
CREATE TRIGGER trg_user_permission_audit
  AFTER INSERT OR UPDATE OR DELETE ON user_permission
  FOR EACH ROW EXECUTE FUNCTION tenant_trg_insert_audit_log();

-- ---------------------------------------------------------------
-- Completion Message
-- ---------------------------------------------------------------

DO $
BEGIN
  RAISE NOTICE '✅ Tenant user creation tenant database migration completed successfully.';
END $;
