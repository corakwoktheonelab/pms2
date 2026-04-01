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
    CREATE TYPE central_user_role_enum AS ENUM ('superadmin','central_admin','tenant_admin','tenant_user');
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

  -- =========================================================
-- Tenant user approval
-- =========================================================
 IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'tenant_user_approval_status_enum') THEN
  CREATE TYPE tenant_user_approval_status_enum AS ENUM ('pending','approved','rejected');
 END IF;
-- =========================================================
-- Tenant subscription plan
-- =========================================================
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'tenant_plan_enum') THEN
    CREATE TYPE tenant_plan_enum AS ENUM (
    'starter',
    'professional',
    'enterprise'
);
  END IF;
-- =========================================================
-- Database ownership
-- =========================================================
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'db_ownership_enum') THEN
    CREATE TYPE db_ownership_enum AS ENUM ('provider','client');
  END IF;
-- =========================================================
-- Database architecture
-- =========================================================
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'db_architecture_enum') THEN
    CREATE TYPE db_architecture_enum AS ENUM (
    'standard',
    'external'
  );
  END IF;

-- =========================================================
-- Tenant DB provisioning
-- =========================================================
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'tenant_provision_status_enum') THEN
    CREATE TYPE tenant_provision_status_enum AS ENUM (
      'pending',
      'provisioning',
      'ready',
      'failed',
      'suspended'
  );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'provision_method_enum') THEN
    CREATE TYPE provision_method_enum AS ENUM (
    'automated',
    'manual'
  );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'db_ssl_mode_enum') THEN
    CREATE TYPE db_ssl_mode_enum AS ENUM (
      'disable',
      'require',
      'verify_ca',
      'verify_full'
    );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'tls_min_version_enum') THEN
    CREATE TYPE tls_min_version_enum AS ENUM (
      'tlsv1_2',
      'tlsv1_3'
    );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'tenant_db_endpoint_status_enum') THEN
    CREATE TYPE tenant_db_endpoint_status_enum AS ENUM (
      'active',
      'draining',
      'disabled'
    );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'tenant_provision_saga_status_enum') THEN
    CREATE TYPE tenant_provision_saga_status_enum AS ENUM (
      'running',
      'completed',
      'failed',
      'cancelled'
    );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'tenant_provision_saga_step_status_enum') THEN
    CREATE TYPE tenant_provision_saga_step_status_enum AS ENUM (
      'pending',
      'processing',
      'completed',
      'failed',
      'skipped'
    );
  END IF;
END;
$$;
