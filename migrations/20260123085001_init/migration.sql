-- =========================================================
-- Tenant-local ID generator (Prisma shadow DB safe)
-- =========================================================

CREATE TABLE IF NOT EXISTS id_sequence_tracker (
  scope TEXT NOT NULL,
  seq_date DATE NOT NULL,
  last_seq INTEGER NOT NULL,
  CONSTRAINT pk_id_sequence_tracker PRIMARY KEY (scope, seq_date)
);

CREATE OR REPLACE FUNCTION gen_nano_id(p_scope TEXT)
RETURNS TEXT
LANGUAGE plpgsql
AS $$
DECLARE
  v_scope TEXT := p_scope;
  v_date  DATE := CAST(now() AS DATE);
  v_next  INTEGER;
BEGIN
  LOOP
    UPDATE id_sequence_tracker
    SET last_seq = last_seq + 1
    WHERE scope = v_scope
      AND seq_date = v_date
    RETURNING last_seq INTO v_next;

    IF FOUND THEN
      EXIT;
    END IF;

    BEGIN
      INSERT INTO id_sequence_tracker (scope, seq_date, last_seq)
      VALUES (v_scope, v_date, 1)
      RETURNING last_seq INTO v_next;
      EXIT;
    EXCEPTION
      WHEN unique_violation THEN
        -- retry
    END;
  END LOOP;

  RETURN
    v_scope || '_' ||
    to_char(v_date, 'YYYYMMDD') || '_' ||
    lpad(v_next::TEXT, 5, '0');
END;
$$;



-- CreateEnum
CREATE TYPE "LoginStatus" AS ENUM ('active', 'locked', 'failed', 'disabled', 'expried');

-- CreateEnum
CREATE TYPE "AccountType" AS ENUM ('central_admin', 'tenant_admin', 'tenant_user', 'tenant_client');

-- CreateEnum
CREATE TYPE "MfaMethod" AS ENUM ('email', 'totp', 'sms');

-- CreateEnum
CREATE TYPE "UserType" AS ENUM ('superadmin', 'clientAdmin', 'client');

-- CreateEnum
CREATE TYPE "CentralUserRole" AS ENUM ('superadmin', 'admin', 'auditor', 'operator');

-- CreateEnum
CREATE TYPE "CentralUserStatus" AS ENUM ('active', 'inactive', 'locked');

-- CreateEnum
CREATE TYPE "TenantSchemaMigrationStatus" AS ENUM ('applied', 'failed', 'pending');

-- CreateEnum
CREATE TYPE "TenantStatus" AS ENUM ('active', 'suspended', 'provisioning', 'terminated');

-- CreateEnum
CREATE TYPE "TenantLicenseStatus" AS ENUM ('active', 'expired', 'revoked');

-- CreateTable

CREATE TABLE "login" (
    "id" TEXT NOT NULL DEFAULT gen_nano_id('login'),
    "company_code" TEXT NOT NULL,
    "account_type" "AccountType" NOT NULL,
    "email" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "status" "LoginStatus" NOT NULL DEFAULT 'active',
    "mfa_skip" BOOLEAN NOT NULL DEFAULT false,
    "mfa_skip_reason" TEXT,
    "mfa_method" "MfaMethod" DEFAULT 'email',
    "last_login_at" TIMESTAMP(3),
    "failed_attempts" INTEGER NOT NULL DEFAULT 0,
    "locked_at" TIMESTAMP(3),
    "created_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "login_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "mfa_token" (
    "id" TEXT NOT NULL DEFAULT gen_nano_id('mfa_token'),
    "_id" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "used" BOOLEAN NOT NULL DEFAULT false,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_by" TEXT,

    CONSTRAINT "mfa_token_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "login_history" (
    "id" TEXT NOT NULL DEFAULT gen_nano_id('login_history'),
    "auth_account_id" TEXT,
    "ip_address" TEXT,
    "user_agent" TEXT,
    "login_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "login_history_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_log" (
    "id" TEXT NOT NULL DEFAULT gen_nano_id('audit_log'),
    "user_id" TEXT,
    "action" TEXT NOT NULL,
    "table_name" TEXT NOT NULL,
    "event_type" TEXT NOT NULL,
    "event_detail" JSONB,
    "ip_address" TEXT,
    "user_agent" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_log_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "central_user" (
    "id" TEXT NOT NULL DEFAULT gen_nano_id('central_user','central'),
    "username" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "display_name" TEXT,
    "password_hash" TEXT NOT NULL,
    "mfa_enabled" BOOLEAN NOT NULL DEFAULT false,
    "role" "CentralUserRole" NOT NULL DEFAULT 'superadmin',
    "failed_attempts" INTEGER NOT NULL DEFAULT 0,
    "locked_at" TIMESTAMP(3),
    "status" "CentralUserStatus" NOT NULL DEFAULT 'active',
    "created_by" TEXT,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
    "updated_by" TEXT,
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
    "deleted_by" TEXT,
    "deleted_at" TIMESTAMPTZ,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "central_user_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "central_login_history" (
    "id" TEXT NOT NULL DEFAULT gen_nano_id('central_login_history'),
    "central_user_id" TEXT,
    "ip_address" TEXT,
    "user_agent" TEXT,
    "login_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
    "success" BOOLEAN NOT NULL,
    "failure_reason" TEXT,
    "created_by" TEXT,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),

    CONSTRAINT "central_login_history_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "company" (
    "id" TEXT NOT NULL DEFAULT gen_nano_id('company','central'),
    "company_name" TEXT NOT NULL,
    "company_code" TEXT NOT NULL,
    "contact_email" TEXT,
    "created_by" TEXT,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
    "updated_by" TEXT,
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
    "deleted_by" TEXT,
    "deleted_at" TIMESTAMPTZ,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "company_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tenant_registry" (
    "id" TEXT NOT NULL DEFAULT gen_nano_id('tenant_registry','central'),
    "company_id" TEXT NOT NULL,
    "tenant_code" TEXT NOT NULL,
    "db_name" TEXT NOT NULL,
    "db_host" TEXT,
    "db_user" TEXT,
    "db_password" TEXT,
    "storage_bucket" TEXT,
    "plan" TEXT,
    "max_accounts" INTEGER NOT NULL DEFAULT 100,
    "features" JSONB NOT NULL DEFAULT '{}',
    "status" "TenantStatus" NOT NULL DEFAULT 'active',
    "last_health_check" TIMESTAMP(3),
    "last_notified_at" TIMESTAMP(3),
    "provisioned_at" TIMESTAMP(3) NOT NULL DEFAULT now(),
    "created_by" TEXT,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
    "updated_by" TEXT,
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
    "deleted_by" TEXT,
    "deleted_at" TIMESTAMPTZ,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "tenant_registry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tenant_license" (
    "id" TEXT NOT NULL DEFAULT gen_nano_id('tenant_license','central'),
    "tenant_id" TEXT NOT NULL,
 
    "issued_at" TIMESTAMPTZ NOT NULL,
    "expires_at" TIMESTAMPTZ NOT NULL,
    "status" "TenantLicenseStatus" NOT NULL DEFAULT 'active',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT now(),

    CONSTRAINT "tenant_license_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tenant_schema_migration" (
    "id" VARCHAR(100) NOT NULL DEFAULT gen_nano_id('tenant_schema_migration','central'),
-- "tenant_id" TEXT NOT NULL , it was removedd, since not in central.sql
    "tenant_code" TEXT NOT NULL,
    "migration_name" TEXT NOT NULL,
    "migration_file" TEXT,
    "applied_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
    "applied_by" TEXT,
    "notes" TEXT,
    -- "checksum" TEXT,
    "status" "TenantSchemaMigrationStatus" NOT NULL DEFAULT 'pending',
    "created_by" VARCHAR(100),
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
    "updated_by" VARCHAR(100),
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
    "deleted_by" VARCHAR(100),
    "deleted_at" TIMESTAMPTZ,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "tenant_schema_migration_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "central_audit_logs" (
    "id" VARCHAR(100) NOT NULL DEFAULT gen_nano_id('central_audit_logs','central'),
    "tenant_id" TEXT,
    "action" TEXT NOT NULL,
    "table_name" TEXT NOT NULL,
    "record_id" TEXT,
    "old_data" JSONB,
    "new_data" JSONB,
    "description" TEXT,
    "performed_by" TEXT,
    "performed_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
    "ip_address" TEXT,
    "user_agent" TEXT,
    "created_by" VARCHAR(100),
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
    "updated_by" VARCHAR(100),
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
    "deleted_by" VARCHAR(100),
    "deleted_at" TIMESTAMPTZ,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "central_audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "login_email_key" ON "login"("email");

-- CreateIndex
CREATE INDEX "mfa_token__id_idx" ON "mfa_token"("_id");

-- CreateIndex
CREATE INDEX "mfa_token_token_idx" ON "mfa_token"("token");

-- CreateIndex
CREATE INDEX "mfa_token_used_idx" ON "mfa_token"("used");

-- CreateIndex
CREATE UNIQUE INDEX "central_user_username_key" ON "central_user"("username");

-- CreateIndex
CREATE UNIQUE INDEX "central_user_email_key" ON "central_user"("email");

-- CreateIndex
CREATE INDEX "central_login_history_central_user_id_idx" ON "central_login_history"("central_user_id");

-- CreateIndex
CREATE INDEX "central_login_history_login_at_idx" ON "central_login_history"("login_at");

-- CreateIndex
CREATE UNIQUE INDEX "company_company_code_key" ON "company"("company_code");

-- CreateIndex
CREATE UNIQUE INDEX "tenant_registry_tenant_code_key" ON "tenant_registry"("tenant_code");

-- CreateIndex
CREATE UNIQUE INDEX "tenant_registry_db_name_key" ON "tenant_registry"("db_name");

-- CreateIndex
CREATE UNIQUE INDEX "tenant_license_license_key_key" ON "tenant_license"("license_key");

-- CreateIndex
CREATE INDEX "central_audit_logs_tenant_id_idx" ON "central_audit_logs"("tenant_id");

-- CreateIndex
CREATE INDEX "central_audit_logs_performed_at_idx" ON "central_audit_logs"("performed_at");

-- AddForeignKey
ALTER TABLE "mfa_token" ADD CONSTRAINT "mfa_token__id_fkey" FOREIGN KEY ("_id") REFERENCES "login"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "login_history" ADD CONSTRAINT "login_history_auth_account_id_fkey" FOREIGN KEY ("auth_account_id") REFERENCES "login"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "central_login_history" ADD CONSTRAINT "central_login_history_central_user_id_fkey" FOREIGN KEY ("central_user_id") REFERENCES "central_user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tenant_registry" ADD CONSTRAINT "tenant_registry_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tenant_license" ADD CONSTRAINT "tenant_license_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenant_registry"("id") ON DELETE CASCADE ON UPDATE CASCADE;
