-- =============================================================
-- TENANT SCHEMA MIGRATION TEMPLATE
-- Purpose: Template for creating new tenant databases with tenant-user-creation support
-- Version: 1.0.0
-- Compatible: PostgreSQL 18
-- Usage: Replace {{COMPANY_CODE}} with actual tenant company code
-- =============================================================

-- This script should be executed on a new tenant database
-- It includes all necessary tables and functions for the tenant-user-creation system

CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS citext;

-- =====================================================================
-- ID SEQUENCE TRACKER (SHARED STANDARD)
-- =====================================================================

CREATE TABLE IF NOT EXISTS id_sequence_trackers (
  id SERIAL PRIMARY KEY,
  table_name TEXT NOT NULL,
  company_code TEXT,
  current_seq BIGINT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (table_name, company_code)
);

CREATE INDEX IF NOT EXISTS idx_idseqtracker_table ON id_sequence_trackers(table_name);

-- =====================================================================
-- ID GENERATION FUNCTION
-- =====================================================================

CREATE OR REPLACE FUNCTION gen_nano_id(
    tbl TEXT,
    company_code_param TEXT DEFAULT '{{COMPANY_CODE}}'
) RETURNS TEXT
LANGUAGE plpgsql
AS $$
DECLARE
  seq_val BIGINT;
  last_reset_date DATE;
  today TEXT := to_char(now(), 'YYYYMMDD');
  padded_seq TEXT;
BEGIN
  SELECT current_seq, date_trunc('day', updated_at)::date
  INTO seq_val, last_reset_date
  FROM id_sequence_trackers
  WHERE table_name = tbl
    AND (company_code IS NOT DISTINCT FROM company_code_param);

  IF NOT FOUND THEN
    seq_val := 1;
    INSERT INTO id_sequence_trackers (table_name, company_code, current_seq, updated_at)
    VALUES (tbl, company_code_param, seq_val, now());
  ELSE
    IF last_reset_date < CURRENT_DATE THEN
      seq_val := 1;
    ELSE
      seq_val := seq_val + 1;
    END IF;

    UPDATE id_sequence_trackers
       SET current_seq = seq_val, updated_at = now()
     WHERE table_name = tbl
       AND (company_code IS NOT DISTINCT FROM company_code_param);
  END IF;

  padded_seq := LPAD(seq_val::TEXT, 5, '0');

  IF company_code_param IS NOT NULL THEN
    RETURN company_code_param || '_' || tbl || '_' || today || '_' || padded_seq;
  ELSE
    RETURN tbl || '_' || today || '_' || padded_seq;
  END IF;
END;
$$;

-- =====================================================================
-- ENUMS
-- =====================================================================

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'personal_status_enum') THEN
    CREATE TYPE personal_status_enum AS ENUM ('active','inactive');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'role_type_enum') THEN
    CREATE TYPE role_type_enum AS ENUM ('system','custom');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'role_status_enum') THEN
    CREATE TYPE role_status_enum AS ENUM ('active','inactive');
  END IF;
END;
$$;

-- =====================================================================
-- CORE TABLES FOR TENANT-USER-CREATION
-- =====================================================================

-- Personal table (real identity information)
CREATE TABLE IF NOT EXISTS persons (
  id VARCHAR(50) PRIMARY KEY DEFAULT gen_nano_id('persons'),
  
  -- Enhanced fields for tenant-user-creation spec
  full_name VARCHAR(50) NOT NULL,
  contact_email VARCHAR(255) UNIQUE NOT NULL,
  phone_number VARCHAR(20) NOT NULL,
  
  -- Legacy fields for backward compatibility
  tenant_user_id VARCHAR(50) UNIQUE,
  first_name VARCHAR(50),
  last_name VARCHAR(50),
  display_name VARCHAR(100),
  
  status personal_status_enum NOT NULL DEFAULT 'active',
  
  -- Audit fields
  created_by VARCHAR(50),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by VARCHAR(50),
  updated_at TIMESTAMPTZ,
  deleted_by VARCHAR(50),
  deleted_at TIMESTAMPTZ,
  is_deleted BOOLEAN NOT NULL DEFAULT FALSE
);

-- Tenant User table (system account wrapper)
CREATE TABLE IF NOT EXISTS tenant_users (
  id VARCHAR(50) PRIMARY KEY DEFAULT gen_nano_id('tenant_users'),
  
  -- Enhanced fields for tenant-user-creation spec
  personal_id VARCHAR(50) UNIQUE,
  username VARCHAR(50) UNIQUE,
  password_hash VARCHAR(255),
  is_active BOOLEAN NOT NULL DEFAULT FALSE,
  first_login BOOLEAN NOT NULL DEFAULT TRUE,
  
  -- Legacy fields for backward compatibility
  central_user_id VARCHAR(50) UNIQUE,
  role role_type_enum,
  status personal_status_enum,
  
  created_by VARCHAR(50) NOT NULL DEFAULT 'system',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by VARCHAR(50),
  updated_at TIMESTAMPTZ,
  
  -- Foreign key constraints
  FOREIGN KEY (personal_id) REFERENCES persons(id) ON DELETE SET NULL
);

-- Role table
CREATE TABLE IF NOT EXISTS roles (
  id VARCHAR(50) PRIMARY KEY DEFAULT gen_nano_id('roles'),
  role_name VARCHAR(100) NOT NULL,
  role_type role_type_enum NOT NULL DEFAULT 'custom',
  status role_status_enum NOT NULL DEFAULT 'active',
  
  -- Audit fields
  created_by VARCHAR(50),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by VARCHAR(50),
  updated_at TIMESTAMPTZ,
  deleted_by VARCHAR(50),
  deleted_at TIMESTAMPTZ,
  is_deleted BOOLEAN NOT NULL DEFAULT FALSE
);

-- User Role table (role assignments)
CREATE TABLE IF NOT EXISTS user_roles (
  id VARCHAR(50) PRIMARY KEY DEFAULT gen_nano_id('user_roles'),
  personal_id VARCHAR(50) NOT NULL,
  role_id VARCHAR(50) NOT NULL,
  
  -- Enhanced fields for tenant-user-creation spec
  role_name VARCHAR(50),
  assigned_by VARCHAR(50),
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  
  -- Audit fields
  created_by VARCHAR(50),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  
  -- Constraints
  UNIQUE(personal_id, role_id),
  FOREIGN KEY (personal_id) REFERENCES persons(id) ON DELETE CASCADE,
  FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE
);

-- User Permission table (individual permissions)
CREATE TABLE IF NOT EXISTS user_permissions (
  id VARCHAR(50) PRIMARY KEY DEFAULT gen_nano_id('user_permissions'),
  personal_id VARCHAR(50) NOT NULL,
  permission_name VARCHAR(50) NOT NULL,
  granted_by VARCHAR(50) NOT NULL,
  granted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  
  -- Audit fields
  created_by VARCHAR(50),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  
  -- Constraints
  UNIQUE(personal_id, permission_name),
  FOREIGN KEY (personal_id) REFERENCES persons(id) ON DELETE CASCADE
);

-- Tenant Audit Logs table
CREATE TABLE IF NOT EXISTS tenant_audit_logs (
  id VARCHAR(50) PRIMARY KEY DEFAULT gen_nano_id('tenant_audit_logs'),
  
  -- Enhanced audit fields for tenant-user-creation spec
  user_id VARCHAR(100) NOT NULL, -- centralUserId or tenantUserId
  action VARCHAR(50) NOT NULL,
  entity_type VARCHAR(50) NOT NULL,
  entity_id VARCHAR(50),
  
  -- Legacy fields for backward compatibility
  actor_user_id VARCHAR(100), -- centralUserId
  entity VARCHAR(50),
  
  details JSONB,
  timestamp TIMESTAMPTZ NOT NULL DEFAULT now(),
  
  -- Enhanced metadata for compliance
  ip_address VARCHAR(50),
  user_agent TEXT,
  session_id VARCHAR(255),
  
  -- Legacy field
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- =====================================================================
-- INDEXES FOR PERFORMANCE
-- =====================================================================

CREATE INDEX IF NOT EXISTS idx_personal_contact_email ON persons(contact_email);
CREATE INDEX IF NOT EXISTS idx_personal_phone_number ON persons(phone_number);
CREATE INDEX IF NOT EXISTS idx_personal_full_name ON persons(full_name);
CREATE INDEX IF NOT EXISTS idx_personal_status ON persons(status);

CREATE INDEX IF NOT EXISTS idx_tenant_user_personal_id ON tenant_users(personal_id);
CREATE INDEX IF NOT EXISTS idx_tenant_user_username ON tenant_users(username);
CREATE INDEX IF NOT EXISTS idx_tenant_user_active ON tenant_users(is_active);

CREATE INDEX IF NOT EXISTS idx_user_role_personal_id ON user_roles(personal_id);
CREATE INDEX IF NOT EXISTS idx_user_role_role_id ON user_roles(role_id);
CREATE INDEX IF NOT EXISTS idx_user_role_assigned_by ON user_roles(assigned_by);
CREATE INDEX IF NOT EXISTS idx_user_role_active ON user_roles(is_active);

CREATE INDEX IF NOT EXISTS idx_user_permission_personal_id ON user_permissions(personal_id);
CREATE INDEX IF NOT EXISTS idx_user_permission_name ON user_permissions(permission_name);
CREATE INDEX IF NOT EXISTS idx_user_permission_active ON user_permissions(is_active);

CREATE INDEX IF NOT EXISTS idx_tenant_audit_user_id ON tenant_audit_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_tenant_audit_timestamp ON tenant_audit_logs(timestamp);
CREATE INDEX IF NOT EXISTS idx_tenant_audit_action ON tenant_audit_logs(action);
CREATE INDEX IF NOT EXISTS idx_tenant_audit_entity_type ON tenant_audit_logs(entity_type);
CREATE INDEX IF NOT EXISTS idx_tenant_audit_session_id ON tenant_audit_logs(session_id);

-- =====================================================================
-- AUDIT TRIGGER FUNCTION
-- =====================================================================

CREATE OR REPLACE FUNCTION tenant_trg_insert_audit_log()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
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
$$;

-- =====================================================================
-- AUDIT TRIGGERS
-- =====================================================================

-- Apply audit triggers to key tables
DROP TRIGGER IF EXISTS trg_personal_audit ON persons;
CREATE TRIGGER trg_personal_audit
  AFTER INSERT OR UPDATE OR DELETE ON persons
  FOR EACH ROW EXECUTE FUNCTION tenant_trg_insert_audit_log();

DROP TRIGGER IF EXISTS trg_tenant_user_audit ON tenant_users;
CREATE TRIGGER trg_tenant_user_audit
  AFTER INSERT OR UPDATE OR DELETE ON tenant_users
  FOR EACH ROW EXECUTE FUNCTION tenant_trg_insert_audit_log();

DROP TRIGGER IF EXISTS trg_user_role_audit ON user_roles;
CREATE TRIGGER trg_user_role_audit
  AFTER INSERT OR UPDATE OR DELETE ON user_roles
  FOR EACH ROW EXECUTE FUNCTION tenant_trg_insert_audit_log();

DROP TRIGGER IF EXISTS trg_user_permission_audit ON user_permissions;
CREATE TRIGGER trg_user_permission_audit
  AFTER INSERT OR UPDATE OR DELETE ON user_permissions
  FOR EACH ROW EXECUTE FUNCTION tenant_trg_insert_audit_log();

-- =====================================================================
-- SEED DATA
-- =====================================================================

-- Insert default roles
INSERT INTO roles (role_name, role_type, status, created_by, created_at) VALUES
('tenant_users', 'system', 'active', 'system', now()),
('tenant_admin', 'system', 'active', 'system', now()),
('viewer', 'custom', 'active', 'system', now()),
('editor', 'custom', 'active', 'system', now())
ON CONFLICT DO NOTHING;

-- =====================================================================
-- COMPLETION MESSAGE
-- =====================================================================

DO $$
BEGIN
  RAISE NOTICE '✅ Tenant schema migration template applied successfully for company: {{COMPANY_CODE}}';
  RAISE NOTICE '📋 Created tables: personal, tenant_user, role, user_role, user_permission, tenant_audit_logs';
  RAISE NOTICE '📋 Created indexes and triggers for audit logging';
  RAISE NOTICE '📋 Seeded default roles: tenant_user, tenant_admin, viewer, editor';
END $$;
