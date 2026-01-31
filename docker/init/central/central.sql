-- =============================================================
-- CENTRAL DATABASE SCHEMA v5.1 (Standardized)
-- Compatible with PostgreSQL 18 / Docker
-- organization = "HQ"
-- account = admin@central.com
-- password = Admin123!
-- =============================================================
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS citext;

-- =====================================================================
-- FINAL ID SEQUENCE TRACKER (CENTRAL + TENANT SHARED STANDARD)
-- =====================================================================

DROP TABLE IF EXISTS id_sequence_tracker;

CREATE TABLE id_sequence_tracker (
  id SERIAL PRIMARY KEY,
  table_name TEXT NOT NULL,
  company_code TEXT,
  current_seq BIGINT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  -- Each table has its own daily sequence per company code
  UNIQUE (table_name, company_code)
);

CREATE INDEX idx_idseqtracker_table ON id_sequence_tracker(table_name);


-- -------------------------------------------------------------
-- 1. FUNCTIONS
-- -------------------------------------------------------------
-- Standardized for CENTRAL & TENANT (with explicit LPAD)
-- =====================================================================
-- FINAL gen_nano_id() - companycode first for readability
-- =====================================================================

CREATE OR REPLACE FUNCTION gen_nano_id(
    tbl TEXT,
    company_code_param TEXT DEFAULT NULL
) RETURNS TEXT
LANGUAGE plpgsql
AS $$
DECLARE
  seq_val BIGINT;
  last_reset_date DATE;
  today TEXT := to_char(now(), 'YYYYMMDD');
  padded_seq TEXT;
BEGIN
  -- Fetch tracker row
  SELECT current_seq, date_trunc('day', updated_at)::date
  INTO seq_val, last_reset_date
  FROM id_sequence_tracker
  WHERE table_name = tbl
    AND (company_code IS NOT DISTINCT FROM company_code_param);

  IF NOT FOUND THEN
    seq_val := 1;

    INSERT INTO id_sequence_tracker (table_name, company_code, current_seq, updated_at)
    VALUES (tbl, company_code_param, seq_val, now());

  ELSE
    IF last_reset_date < CURRENT_DATE THEN
      seq_val := 1;
    ELSE
      seq_val := seq_val + 1;
    END IF;

    UPDATE id_sequence_tracker
       SET current_seq = seq_val, updated_at = now()
     WHERE table_name = tbl
       AND (company_code IS NOT DISTINCT FROM company_code_param);
  END IF;

  padded_seq := LPAD(seq_val::TEXT, 5, '0');

 

  
    RETURN tbl || '_' || today || '_' || padded_seq;

END;
$$;


-- Audit trigger
CREATE OR REPLACE FUNCTION central_trg_insert_audit_log()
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

  -- 🔑 Resolve actor ONCE (same rule as tenant DB)
  v_actor := COALESCE(
    current_setting('app.login_id', true),
    'system'
  );

  INSERT INTO central_audit_logs (
    event_type,
    summary,
    metadata,
    created_by,
    created_at
  )
  VALUES (
    v_event_type,
    format('%s on %s (id=%s)', v_event_type, TG_TABLE_NAME, v_record_id),
    jsonb_build_object(
      'table', TG_TABLE_NAME,
      'operation', TG_OP,
      'old', CASE WHEN TG_OP IN ('UPDATE','DELETE') THEN to_jsonb(OLD) ELSE NULL END,
      'new', CASE WHEN TG_OP IN ('INSERT','UPDATE') THEN to_jsonb(NEW) ELSE NULL END
    ),
    v_actor,
    now()
  );

  RETURN NULL;
END;
$$;



-- Soft delete trigger
CREATE OR REPLACE FUNCTION trg_set_deleted_flags()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF OLD.deleted_at IS NULL AND NEW.deleted_at IS NOT NULL THEN
    IF NEW.deleted_by IS NULL THEN
      NEW.deleted_by := current_setting('app.login_id', true);
    END IF;
    -- flip is_deleted if column exists
    BEGIN
      PERFORM 1
      FROM information_schema.columns
      WHERE table_schema = 'public'
        AND table_name = TG_TABLE_NAME
        AND column_name = 'is_deleted';

      IF FOUND THEN
        NEW.is_deleted := TRUE;
      END IF;
    EXCEPTION WHEN others THEN
      -- ignore if is_deleted does not exist or is not writable
    END;
  END IF;
  RETURN NEW;
END;
$$;

-- =============================================================
-- 1. AUDIT USER TRIGGER FUNCTION (MISSING)
-- =============================================================
-- Used by multiple BEFORE INSERT / UPDATE triggers
-- Safe: no FK, nullable, system-friendly
-- -------------------------------------------------------------

CREATE OR REPLACE FUNCTION trg_set_audit_user()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.created_by IS NULL THEN
      NEW.created_by := current_setting('app.login_id', true);
    END IF;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    NEW.updated_by := current_setting('app.login_id', true);
  END IF;

  RETURN NEW;
END;
$$;


-- -------------------------------------------------------------
-- 2. ENUMS
-- -------------------------------------------------------------
DO $$

BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'login_status_enum') THEN
    CREATE TYPE login_status_enum AS ENUM ('active','inactive','locked','failed','disabled','expried');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'account_type_enum') THEN
    CREATE TYPE account_type_enum AS ENUM ('central_admin','tenant_admin','tenant_user');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'mfa_method_enum') THEN
    CREATE TYPE mfa_method_enum AS ENUM ('email','sms','totp');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'central_user_role_enum') THEN
    CREATE TYPE central_user_role_enum AS ENUM ('superadmin','admin','auditor','developer');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'tenant_license_status_enum') THEN
    CREATE TYPE tenant_license_status_enum AS ENUM ('active','expired','revoked');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'tenant_schema_migration_status_enum') THEN
    CREATE TYPE tenant_schema_migration_status_enum AS ENUM ('applied','failed','pending');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'tenant_status_enum') THEN
    CREATE TYPE tenant_status_enum AS ENUM ('active','suspended','terminated');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'central_user_status_enum') THEN
    CREATE TYPE central_user_status_enum AS ENUM ('active','inactive','locked');
  END IF;

END;
$$;

-- -------------------------------------------------------------
-- 3. CORE TABLES
-- -------------------------------------------------------------
CREATE TABLE login (
  -- -------------------------------------------------------------------------
  -- Identity
  -- -------------------------------------------------------------------------
  id              VARCHAR(50) PRIMARY KEY
                    DEFAULT gen_nano_id('login'),
  company_code   TEXT NOT NULL,
  account_type   account_type_enum NOT NULL,
  email           CITEXT NOT NULL UNIQUE,
  password_hash   TEXT   NOT NULL,

  status          login_status_enum NOT NULL DEFAULT 'active',

  -- -------------------------------------------------------------------------
  -- MFA
  -- -------------------------------------------------------------------------
  mfa_skip         BOOLEAN NOT NULL DEFAULT FALSE,
  mfa_skip_reason  TEXT,
  mfa_method       mfa_method_enum DEFAULT 'email',

  -- -------------------------------------------------------------------------
  -- Security / access control
  -- -------------------------------------------------------------------------
  last_login_at    TIMESTAMPTZ,
  failed_attempts  INTEGER NOT NULL DEFAULT 0,
  locked_at        TIMESTAMPTZ,

  -- -------------------------------------------------------------------------
  -- Audit (NO foreign keys by design)
  -- -------------------------------------------------------------------------
  created_by       VARCHAR(50),
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_login_company_account_type
  ON login (company_code, email, account_type);
  -- -------------------------------------------------------------------------
  -- Login History
  -- -------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS central_login_history (
  id VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('central_login_history'),
  login_id VARCHAR(100),
  ip_address VARCHAR(50),
  central_user_id VARCHAR(100),
  user_agent TEXT,
  login_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  success BOOLEAN NOT NULL,
  failure_reason TEXT,
  created_by VARCHAR(100),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()

);

CREATE TABLE IF NOT EXISTS mfa_token (
  id TEXT PRIMARY KEY DEFAULT gen_nano_id('mfa_token'),

  _id TEXT NOT NULL
    REFERENCES login(id) ON DELETE CASCADE,

  token TEXT NOT NULL,
  used BOOLEAN NOT NULL DEFAULT FALSE,
  expires_at TIMESTAMPTZ NOT NULL,

  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by TEXT
);

CREATE INDEX IF NOT EXISTS idx_mfa_token_login_id ON mfa_token(_id);
CREATE INDEX IF NOT EXISTS idx_mfa_token_token ON mfa_token(token);
CREATE INDEX IF NOT EXISTS idx_mfa_token_used ON mfa_token(used);
-- =======================================================

-- Central Users
CREATE TABLE central_user (
  id            VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('central_user','central'),
  login_id      VARCHAR(100) UNIQUE,
  -- Identity / governance
  username      TEXT UNIQUE NOT NULL,
  email         TEXT UNIQUE NOT NULL,
  display_name  TEXT,
  role          central_user_role_enum NOT NULL DEFAULT 'superadmin',
  status        central_user_status_enum NOT NULL DEFAULT 'active',

  -- Audit
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at    TIMESTAMPTZ,
  created_by    VARCHAR(100),
  updated_by    VARCHAR(100),
  deleted_by    VARCHAR(100),

  is_deleted    BOOLEAN NOT NULL DEFAULT FALSE
);

-- =======================================================

-- Company registry
CREATE TABLE IF NOT EXISTS company (
  id VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('company'),
  company_name TEXT NOT NULL,
  company_code TEXT UNIQUE NOT NULL,
  contact_email TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ,
  created_by VARCHAR(100),
  updated_by VARCHAR(100),
  deleted_by VARCHAR(100),
  is_deleted    BOOLEAN NOT NULL DEFAULT FALSE
);

-- Tenant registry
CREATE TABLE IF NOT EXISTS tenant_registry (
  id VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('tenant_registry'),
  company_id VARCHAR(100) REFERENCES company(id) ON DELETE CASCADE,
  tenant_code TEXT NOT NULL,
  db_name TEXT NOT NULL UNIQUE,
  db_host TEXT,
  db_user TEXT,
  db_password TEXT,
  storage_bucket TEXT,
  plan TEXT,
  max_accounts INTEGER DEFAULT 100,
  features JSONB DEFAULT '{}'::jsonb,
  status tenant_status_enum NOT NULL DEFAULT 'active',
  last_health_check TIMESTAMPTZ,
  last_notified_at TIMESTAMPTZ,
  provisioned_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ,
  created_by VARCHAR(100),
  updated_by VARCHAR(100),
  deleted_by VARCHAR(100),
  is_deleted    BOOLEAN NOT NULL DEFAULT FALSE
);

-- License table
CREATE TABLE IF NOT EXISTS tenant_license (
  id VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('tenant_license'),
  tenant_id VARCHAR(100) REFERENCES tenant_registry(id) ON DELETE CASCADE,
  max_users INTEGER DEFAULT 100,
  modules JSONB DEFAULT '[]'::jsonb,
  expires_at TIMESTAMPTZ,
  issued_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  status tenant_license_status_enum NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ,
  created_by VARCHAR(100),
  updated_by VARCHAR(100),
  deleted_by VARCHAR(100),
  is_deleted BOOLEAN NOT NULL DEFAULT FALSE
);

-- =======================================================
-- Tenant Schema Migration Tracking
-- =======================================================
DROP TABLE IF EXISTS tenant_schema_migration CASCADE;

-- Schema migration table
CREATE TABLE IF NOT EXISTS tenant_schema_migration (
  id VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('tenant_schema_migration'),
  tenant_id VARCHAR(100) NOT NULL,
  tenant_code TEXT NOT NULL,
  migration_name   TEXT NOT NULL,
  migration_file   TEXT,
  status tenant_schema_migration_status_enum NOT NULL DEFAULT 'applied',
  applied_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  notes TEXT,
  applied_by VARCHAR(100),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ,
  created_by VARCHAR(100),
  updated_by VARCHAR(100),
  deleted_by VARCHAR(100)
);

CREATE UNIQUE INDEX idx_tenant_migration_unique
  ON tenant_schema_migration (tenant_code, migration_name);

COMMENT ON TABLE tenant_schema_migration IS
  'Tracks applied schema migrations for each tenant database. Maintained centrally in the central_db.';

-- Audit log
CREATE TABLE IF NOT EXISTS central_audit_logs (
  id           VARCHAR(100) PRIMARY KEY
                 DEFAULT gen_nano_id('central_audit_logs'),

  tenant_id    VARCHAR(100)
                 REFERENCES tenant_registry(id) ON DELETE SET NULL,

  event_type   TEXT NOT NULL,
  summary      TEXT,
  event_time   TIMESTAMPTZ NOT NULL DEFAULT now(),

  metadata     JSONB DEFAULT '{}'::jsonb,

  -- immutable audit metadata
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by   VARCHAR(100)
);



-- =============================================================
-- central_alter_constraints_fix.sql
-- Purpose: Add missing foreign key constraints and fix duplicates
-- Version: 2025-11-06
-- Compatible: PostgreSQL 18 / central_v5.1 schema
-- =============================================================

DO $$
BEGIN
  RAISE NOTICE 'Applying central_alter_constraints_fix.sql...';
END $$;

-- -------------------------------------------------------------
-- 1. central_user (self-referencing audit FK)
-- -------------------------------------------------------------
DO $$
BEGIN
 ALTER TABLE central_user
  ALTER COLUMN login_id TYPE VARCHAR(100);

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'fk_central_user_login'
  ) THEN
    ALTER TABLE central_user
      ADD CONSTRAINT fk_central_user_login
        FOREIGN KEY (login_id)
        REFERENCES login(id)
        ON DELETE SET NULL,
        ADD CONSTRAINT fk_central_user_created_by
        FOREIGN KEY (created_by)
        REFERENCES central_user(id)
        ON DELETE SET NULL,
        ADD CONSTRAINT fk_central_user_updated_by
        FOREIGN KEY (updated_by)
        REFERENCES central_user(id)
        ON DELETE SET NULL,
        ADD CONSTRAINT fk_central_user_deleted_by
        FOREIGN KEY (deleted_by)
        REFERENCES central_user(id)
        ON DELETE SET NULL;
    RAISE NOTICE '✓ Added FK central_user → login';
  ELSE
    RAISE NOTICE '↺ central_user.login_id FK already exists, skipping';
  END IF;
END $$;





-- -------------------------------------------------------------
-- 2. company → central_user (audit columns)
-- -------------------------------------------------------------


DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'fk_company_created_by'
  ) THEN
    ALTER TABLE company
      ADD CONSTRAINT fk_company_created_by
        FOREIGN KEY (created_by) REFERENCES central_user(id) ON DELETE SET NULL,
      ADD CONSTRAINT fk_company_updated_by
        FOREIGN KEY (updated_by) REFERENCES central_user(id) ON DELETE SET NULL,
      ADD CONSTRAINT fk_company_deleted_by
        FOREIGN KEY (deleted_by) REFERENCES central_user(id) ON DELETE SET NULL;
    RAISE NOTICE '✓ Added FKs for company (→ central_user)';
  ELSE
    RAISE NOTICE '↺ company FKs already exist, skipping.';
  END IF;
END $$;


-- -------------------------------------------------------------
-- 3. tenant_registry → central_user (audit columns)
-- -------------------------------------------------------------
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes
    WHERE indexname = 'idx_tenant_registry_tenant_code_active'
  ) THEN
    CREATE UNIQUE INDEX idx_tenant_registry_tenant_code_active
      ON tenant_registry (tenant_code)
      WHERE deleted_at IS NULL;
    RAISE NOTICE '✓ Added UNIQUE index on tenant_registry.tenant_code';
  ELSE
    RAISE NOTICE '↺ tenant_registry.tenant_code index already exists, skipping';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'fk_tenant_registry_created_by'
  ) THEN
    ALTER TABLE tenant_registry
      ADD CONSTRAINT fk_tenant_registry_created_by
        FOREIGN KEY (created_by) REFERENCES central_user(id) ON DELETE SET NULL,
      ADD CONSTRAINT fk_tenant_registry_updated_by
        FOREIGN KEY (updated_by) REFERENCES central_user(id) ON DELETE SET NULL,
      ADD CONSTRAINT fk_tenant_registry_deleted_by
        FOREIGN KEY (deleted_by) REFERENCES central_user(id) ON DELETE SET NULL;
    RAISE NOTICE '✓ Added FKs for tenant_registry (→ central_user)';
  ELSE
    RAISE NOTICE '↺ tenant_registry FKs already exist, skipping.';
  END IF;
END $$;


-- -------------------------------------------------------------
-- 4. tenant_license → central_user (audit) and tenant_registry (ownership)
-- -------------------------------------------------------------
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'fk_tenant_license_created_by'
  ) THEN
    ALTER TABLE tenant_license
      ADD CONSTRAINT fk_tenant_license_created_by
        FOREIGN KEY (created_by) REFERENCES central_user(id) ON DELETE SET NULL,
      ADD CONSTRAINT fk_tenant_license_updated_by
        FOREIGN KEY (updated_by) REFERENCES central_user(id) ON DELETE SET NULL,
      ADD CONSTRAINT fk_tenant_license_deleted_by
        FOREIGN KEY (deleted_by) REFERENCES central_user(id) ON DELETE SET NULL;
    RAISE NOTICE '✓ Added FKs for tenant_license audit (→ central_user)';
  ELSE
    RAISE NOTICE '↺ tenant_license audit FKs already exist, skipping.';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'fk_tenant_license_tenant_id'
  ) THEN
    ALTER TABLE tenant_license
      ADD CONSTRAINT fk_tenant_license_tenant_id
        FOREIGN KEY (tenant_id) REFERENCES tenant_registry(id) ON DELETE CASCADE;
    RAISE NOTICE '✓ Added FK tenant_license → tenant_registry';
  ELSE
    RAISE NOTICE '↺ tenant_license.tenant_id FK already exists, skipping.';
  END IF;
END $$;


-- -------------------------------------------------------------
-- 5. central_audit_logs → tenant_registry, central_user
-- -------------------------------------------------------------
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'fk_central_audit_logs_tenant_id'
  ) THEN
    ALTER TABLE central_audit_logs
      ADD CONSTRAINT fk_central_audit_logs_tenant_id
        FOREIGN KEY (tenant_id)
        REFERENCES tenant_registry(id)
        ON DELETE SET NULL;

    RAISE NOTICE '✓ Added FK for central_audit_logs.tenant_id';
  ELSE
    RAISE NOTICE '↺ central_audit_logs tenant FK already exists, skipping.';
  END IF;
END $$;

-- -------------------------------------------------------------
-- 6. schema_migration → central_user (audit)
-- -------------------------------------------------------------
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'fk_tenant_schema_migration_created_by'
  ) THEN
    ALTER TABLE tenant_schema_migration
      ADD CONSTRAINT fk_tenant_schema_migration_tenant_id
        FOREIGN KEY (tenant_id) REFERENCES tenant_registry(id) ON DELETE CASCADE,
      ADD CONSTRAINT fk_tenant_schema_migration_created_by
        FOREIGN KEY (created_by) REFERENCES central_user(id) ON DELETE SET NULL,
      ADD CONSTRAINT fk_tenant_schema_migration_updated_by
        FOREIGN KEY (updated_by) REFERENCES central_user(id) ON DELETE SET NULL,
      ADD CONSTRAINT fk_tenant_schema_migration_deleted_by
        FOREIGN KEY (deleted_by) REFERENCES central_user(id) ON DELETE SET NULL;
    RAISE NOTICE '✓ Added audit FKs for tenant_schema_migration (→ central_user)';
  ELSE
    RAISE NOTICE '↺ tenant_schema_migration FKs already exist, skipping.';
  END IF;
END $$;

-- -------------------------------------------------------------
-- ALTER TABLE ADD COLUMN is_deleted , true -> soft deleted
-- -------------------------------------------------------------
-- CENTRAL



ALTER TABLE central_audit_logs ADD COLUMN IF NOT EXISTS is_deleted Boolean NOT NULL DEFAULT FALSE;
ALTER TABLE tenant_schema_migration ADD COLUMN IF NOT EXISTS is_deleted Boolean NOT NULL DEFAULT FALSE;


-- ---------------------------------------------------
-- LOGIN HISTORY
-- ---------------------------------------------------
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'fk_central_login_history_login'
  ) THEN
    ALTER TABLE central_login_history
      ADD CONSTRAINT fk_central_login_history_login
        FOREIGN KEY (login_id)
        REFERENCES login(id)
        ON DELETE SET NULL,
        ADD CONSTRAINT fk_central_login_history_created_by
        FOREIGN KEY (created_by)
        REFERENCES central_user(id)
        ON DELETE SET NULL;
    RAISE NOTICE '✓ Added FK central_login_history → login';
  ELSE
    RAISE NOTICE '↺ central_login_history FK already exists, skipping';
  END IF;
END $$;


-- -------------------------------------------------------------
-- Completion Message
-- -------------------------------------------------------------
DO $$
BEGIN
  RAISE NOTICE '✅ All foreign key constraints verified or created successfully.';
END $$;
-- =============================================================
-- VIEW: active_tenant_license  
-- Purpose: Simplified view to get active tenant licenses 
-- Compatible: PostgreSQL 18 / central_v5.1 schema
-- =============================================================

CREATE VIEW active_tenant_license AS
SELECT tl.*
FROM tenant_license tl
JOIN tenant_registry tr ON tr.id = tl.tenant_id
WHERE tl.status = 'active'
  AND tl.expires_at > now()
  AND tr.status = 'active';



-- =============================================================
-- central_db_seed_FIXED.sql
-- Purpose: Deterministic, re-runnable seed for central_db
-- Compatible: PostgreSQL 18 / central_v5.1 + central_patch_FINAL.sql
-- =============================================================

DO $$
DECLARE
  -- Login IDs
  login_root_id TEXT;
  login_admin_id TEXT;
  login_user_id TEXT;  

  -- Central user IDs
  root_user_id TEXT;
  admin_user_id TEXT;
 


  -- Company IDs
  hq_company_id TEXT;
  ectest_company_id TEXT;

  -- Tenant IDs
  tenant_ectest_id TEXT;

BEGIN
  RAISE NOTICE '▶ Seeding central_db (FIXED version)';

  -- ============================================================
  -- 0. HQ COMPANY (for central accounts)
  -- ============================================================
  -- 1. central_user
INSERT INTO central_user (
  id, username, email, role, status
)
VALUES (
  gen_nano_id('central_user','central'),
  'hq_root',
  'root@hq.local',
  'superadmin',
  'active'
);

-- 2. login
INSERT INTO login (
  id, company_code, account_type, email, password_hash, mfa_skip
)
VALUES (
  gen_nano_id('login'),
  'HQ',
  'central_admin',
  'root@hq.local',
  crypt('password', gen_salt('bf')),
  true
);

-- 3. link
UPDATE central_user
SET login_id = (SELECT id FROM login WHERE email = 'root@hq.local')
WHERE email = 'root@hq.local';


  -- ============================================================
  -- 1. LOGIN ACCOUNTS (AUTH ONLY)
  -- ============================================================

  -- Root login
  -- ============================================================
-- 1. LOGIN ACCOUNTS (AUTH ONLY)
-- ============================================================

-- central_admin
-- Resolve / create root central user
SELECT id INTO root_user_id
FROM central_user
WHERE email = 'corakwok.ectest@gmail.com';

IF root_user_id IS NULL THEN
  root_user_id := gen_nano_id('central_user','central');
  INSERT INTO central_user (
    id,
    login_id,
    username,
    email,
    display_name,
    role,
    status,
    created_at
  ) VALUES (
    root_user_id,
    login_root_id,
    'cora_root',
    'corakwok.ectest@gmail.com',
    'Cora (Central Admin)',
    'superadmin',
    'active',
    now()
  );
END IF;

-- ✅ SAFE assignment
admin_user_id := root_user_id;

-- tenant_admin
SELECT id INTO login_admin_id FROM login WHERE email = 'corakwok.theonelab@gmail.com';

IF login_admin_id IS NULL THEN
  login_admin_id := gen_nano_id('login');
  INSERT INTO login (
    id,
    company_code,
    account_type,
    email,
    password_hash,
    status
  ) VALUES (
    login_admin_id,
    'ECTEST',
    'tenant_admin',
    'corakwok.theonelab@gmail.com',
    crypt('password', gen_salt('bf')),
    'active'
  );
END IF;



SELECT id INTO login_user_id FROM login WHERE email = 'corakwok@gmail.com';

IF login_user_id IS NULL THEN
  login_user_id := gen_nano_id('login');
  INSERT INTO login (
    id,
    company_code,
    account_type,
    email,
    password_hash,
    status
  ) VALUES (
    login_user_id,
    'ECTEST',
    'tenant_user',
    'corakwok@gmail.com',
    crypt('password', gen_salt('bf')),
    'active'
  );
END IF;






  -- ============================================================
  -- 3. COMPANY: ECTest (DEMO TENANT)
  -- ============================================================

  SELECT id INTO ectest_company_id FROM company WHERE company_code = 'ECTEST';

  IF ectest_company_id IS NULL THEN
    ectest_company_id := gen_nano_id('company','central');
    INSERT INTO company (
      id,
      company_name,
      company_code,
      contact_email,
      created_by,
      created_at
    ) VALUES (
      ectest_company_id,
      'ECTest Demo Laboratory',
      'ECTEST',
      'corakwok.theonelab@gmail.com',
      admin_user_id,
      now()
    );
  END IF;

  INSERT INTO company (
  id,
  company_name,
  company_code,
  contact_email
)
SELECT
  gen_nano_id('company','central'),
  'Headquarters',
  'HQ',
  'admin@hq.local'
WHERE NOT EXISTS (
  SELECT 1 FROM company WHERE company_code = 'HQ'
);

INSERT INTO login (
  id,
  company_code,
  account_type,
  email,
  password_hash,
  status,
  mfa_skip,
  mfa_method,
  last_login_at,
  failed_attempts
)
VALUES (
  gen_nano_id('login'),
  'HQ',
  'central_admin',
  'admin@hq.local',
   crypt('password', gen_salt('bf')),
  'active',
  false,
  'email',
  NULL,
  0
);


-- tenant_admin user for ECTest company
-- 1. central_user
INSERT INTO central_user (
  id, username, email, role, status
)
VALUES (
  gen_nano_id('central_user','central'),
  'ectest_admin',
  'corakwok.theonelab@gmail.com',
  'admin',
  'active'
);

-- 2. login
INSERT INTO login (
  id, company_code, account_type, email, password_hash, mfa_skip
)
VALUES (
  gen_nano_id('login'),
  'ECTEST',
  'tenant_admin',
  'corakwok.ectest@gmail.com',
  crypt('password', gen_salt('bf')),
  true
);

-- 3. link
UPDATE central_user
SET login_id = (SELECT id FROM login WHERE email = 'corakwok.ectest@gmail.com')
WHERE email = 'corakwok.ectest@gmail.com';




 -- ============================================================
-- TENANT: ECTEST
-- ============================================================


  -- 1. Resolve company
  SELECT id INTO ectest_company_id
  FROM company
  WHERE company_code = 'ECTEST';

  IF ectest_company_id IS NULL THEN
    RAISE EXCEPTION 'Company ECTEST does not exist';
  END IF;

  -- 2. Insert tenant_registry if missing
  IF NOT EXISTS (
    SELECT 1 FROM tenant_registry WHERE tenant_code = 'ECTEST'
  ) THEN
    tenant_ectest_id := gen_nano_id('tenant_registry','ECTEST');

    INSERT INTO tenant_registry (
      id,
      company_id,
      tenant_code,
      db_name,
      db_host,
      db_user,
      db_password,
      plan,
      status,
      provisioned_at,
      created_at
    ) VALUES (
      tenant_ectest_id,
      ectest_company_id,
      'ECTEST',
      'tenant_a_db',
      'tenant_a_db',
      'postgres',
      'postgres',
      'premium',
      'active',
      now(),
      now()
    );
  END IF;



-- ============================================================
-- TENANT LICENSE
-- ============================================================

IF NOT EXISTS (
  SELECT 1 FROM tenant_license WHERE tenant_id = tenant_ectest_id
) THEN
  INSERT INTO tenant_license (
    tenant_id,
    max_users,
    modules,
    expires_at,
    status,
    created_by,
    created_at
  ) VALUES (
    tenant_ectest_id,
    200,
    '["core","lims","document"]'::jsonb,
    now() + INTERVAL '365 days',
    'active',
    admin_user_id,
    now()
  );
END IF;


  -- ============================================================
  -- 6. TENANT SCHEMA MIGRATION BASELINE
  -- ============================================================

  IF NOT EXISTS (
    SELECT 1 FROM tenant_schema_migration
    WHERE tenant_code = 'ECTEST'
      AND migration_name = 'init_v1.0.0'
  ) THEN
    INSERT INTO tenant_schema_migration (
      tenant_id,
      tenant_code,
      migration_name,
      notes,
      created_by,
      created_at
    ) VALUES (
      tenant_ectest_id,
      'ECTEST',
      'init_v1.0.0',
      'Initial tenant schema creation',
      admin_user_id,
      now()
    );
  END IF;

  -- ============================================================
  -- 7. CENTRAL AUDIT LOG (DEMO EVENT)
  -- ============================================================

  INSERT INTO central_audit_logs (
    tenant_id,
    event_type,
    summary,
    metadata,
    created_by,
    created_at
  ) VALUES (
    tenant_ectest_id,
    'SYSTEM',
    'Provisioned tenant database',
    jsonb_build_object('db','ectest_demo_db'),
    admin_user_id,
    now()
  );

  

  RAISE NOTICE '✅ central_db seeded successfully (FIXED)';
END $$;


-- -------------------------------------------------------------
-- 5. TRIGGERS
-- -------------------------------------------------------------




CREATE TRIGGER trg_central_user_audit
BEFORE INSERT OR UPDATE ON central_user
FOR EACH ROW EXECUTE FUNCTION trg_set_audit_user();

CREATE TRIGGER trg_central_user_deleted
BEFORE UPDATE ON central_user
FOR EACH ROW
WHEN (old.deleted_at IS NULL AND new.deleted_at IS NOT NULL)
EXECUTE FUNCTION trg_set_deleted_flags();

CREATE TRIGGER trg_company_audit
BEFORE INSERT OR UPDATE ON company
FOR EACH ROW EXECUTE FUNCTION trg_set_audit_user();

CREATE TRIGGER trg_company_deleted
BEFORE UPDATE ON company
FOR EACH ROW
WHEN (old.deleted_at IS NULL AND new.deleted_at IS NOT NULL)
EXECUTE FUNCTION trg_set_deleted_flags();

CREATE TRIGGER trg_tenant_registry_audit
BEFORE INSERT OR UPDATE ON tenant_registry
FOR EACH ROW EXECUTE FUNCTION trg_set_audit_user();

CREATE TRIGGER trg_tenant_registry_deleted
BEFORE UPDATE ON tenant_registry
FOR EACH ROW
WHEN (old.deleted_at IS NULL AND new.deleted_at IS NOT NULL)
EXECUTE FUNCTION trg_set_deleted_flags();

CREATE TRIGGER trg_tenant_license_audit
BEFORE INSERT OR UPDATE ON tenant_license
FOR EACH ROW EXECUTE FUNCTION trg_set_audit_user();

CREATE TRIGGER trg_tenant_license_deleted
BEFORE UPDATE ON tenant_license
FOR EACH ROW
WHEN (old.deleted_at IS NULL AND new.deleted_at IS NOT NULL)
EXECUTE FUNCTION trg_set_deleted_flags();

CREATE TRIGGER trg_tenant_schema_migration_audit
BEFORE INSERT OR UPDATE ON tenant_schema_migration
FOR EACH ROW EXECUTE FUNCTION trg_set_audit_user();

CREATE TRIGGER trg_tenant_schema_migration_deleted
BEFORE UPDATE ON tenant_schema_migration
FOR EACH ROW
WHEN (old.deleted_at IS NULL AND new.deleted_at IS NOT NULL)
EXECUTE FUNCTION trg_set_deleted_flags();

CREATE OR REPLACE VIEW central_login_history_view AS
SELECT
  -- -------------------------------------------------------------------
  -- Login history core
  -- -------------------------------------------------------------------
  clh.id                    AS login_history_id,
  clh.login_at              AS login_at,
  clh.success               AS login_success,
  CASE
    WHEN clh.success THEN 'SUCCESS'
    ELSE 'FAILED'
  END                       AS login_result,
  clh.failure_reason,

  clh.ip_address,
  clh.user_agent,

  -- -------------------------------------------------------------------
  -- Login account info
  -- -------------------------------------------------------------------
  l.id                      AS login_id,
  l.company_code,
  l.account_type,
  l.email                   AS login_email,
  l.status                  AS login_status,

  -- -------------------------------------------------------------------
  -- MFA context (latest token around login time)
  -- -------------------------------------------------------------------
  l.mfa_method,
  l.mfa_skip,
  l.mfa_skip_reason,

  mt.used                   AS mfa_token_used,
  mt.expires_at             AS mfa_token_expires_at,

  CASE
    WHEN l.mfa_skip THEN 'SKIPPED'
    WHEN mt.id IS NULL THEN 'NOT_TRIGGERED'
    WHEN mt.used THEN 'VERIFIED'
    ELSE 'PENDING_OR_EXPIRED'
  END                       AS mfa_status,

  -- -------------------------------------------------------------------
  -- Central user (if exists)
  -- -------------------------------------------------------------------
  cu.id                     AS central_user_id,
  cu.username               AS central_username,
  cu.display_name           AS central_display_name,
  cu.role                   AS central_user_role,
  cu.status                 AS central_user_status,

  -- -------------------------------------------------------------------
  -- Audit
  -- -------------------------------------------------------------------
  clh.created_at            AS record_created_at

FROM central_login_history clh
LEFT JOIN login l
       ON l.id = clh.login_id

LEFT JOIN central_user cu
       ON cu.id = clh.central_user_id
      AND cu.is_deleted = FALSE

-- latest MFA token created before or shortly after login
LEFT JOIN LATERAL (
  SELECT *
  FROM mfa_token mt
  WHERE mt._id = clh.login_id
    AND mt.created_at BETWEEN clh.login_at - INTERVAL '2 minutes'
                          AND clh.login_at + INTERVAL '5 minutes'
  ORDER BY mt.created_at DESC
  LIMIT 1
) mt ON TRUE;
