
> pms-backend@1.0.0 prisma /Users/corakwok/src/lims-multitenant-dockerized/pms-backend
> prisma migrate diff --from-empty --to-schema-datamodel prisma/central.schema.prisma --script

-- CreateEnum
CREATE TYPE "login_status_enum" AS ENUM ('active', 'locked', 'failed', 'disabled', 'expried');

-- CreateEnum
CREATE TYPE "account_type_enum" AS ENUM ('central_admin', 'tenant_admin', 'tenant_user');

-- CreateEnum
CREATE TYPE "mfa_method_enum" AS ENUM ('email', 'totp', 'sms');

-- CreateEnum
CREATE TYPE "user_type_enum" AS ENUM ('superadmin', 'clientAdmin', 'client');

-- CreateEnum
CREATE TYPE "central_user_role_enum" AS ENUM ('superadmin', 'admin', 'auditor', 'operator');

-- CreateEnum
CREATE TYPE "central_user_status_enum" AS ENUM ('active', 'inactive', 'locked');

-- CreateEnum
CREATE TYPE "tenant_schema_migration_status_enum" AS ENUM ('applied', 'failed', 'pending');

-- CreateEnum
CREATE TYPE "tenant_status_enum" AS ENUM ('active', 'suspended', 'provisioning', 'terminated');

-- CreateEnum
CREATE TYPE "tenant_license_status_enum" AS ENUM ('active', 'expired', 'revoked');

-- CreateEnum
CREATE TYPE "tenant_user_approval_status_enum" AS ENUM ('pending', 'approved', 'rejected');

-- CreateEnum
CREATE TYPE "tenant_plan_enum" AS ENUM ('starter', 'professional', 'enterprise');

-- CreateEnum
CREATE TYPE "db_ownership_enum" AS ENUM ('provider', 'client');

-- CreateEnum
CREATE TYPE "db_architecture_enum" AS ENUM ('standard', 'external');

-- CreateEnum
CREATE TYPE "tenant_provision_status_enum" AS ENUM ('pending', 'provisioning', 'ready', 'failed', 'suspended');

-- CreateEnum
CREATE TYPE "provision_method_enum" AS ENUM ('automated', 'manual');

-- CreateTable
CREATE TABLE "login" (
    "id" TEXT NOT NULL DEFAULT gen_nano_id('login'),
    "company_code" TEXT NOT NULL,
    "account_type" "account_type_enum" NOT NULL,
    "email" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "status" "login_status_enum" NOT NULL DEFAULT 'active',
    "mfa_skip" BOOLEAN NOT NULL DEFAULT false,
    "mfa_skip_reason" TEXT,
    "mfa_method" "mfa_method_enum" DEFAULT 'email',
    "lastLoginAt" TIMESTAMP(3),
    "failedAttempts" INTEGER NOT NULL DEFAULT 0,
    "lockedAt" TIMESTAMP(3),
    "createdBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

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
    "id" TEXT NOT NULL DEFAULT gen_nano_id('central_user'),
    "username" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "display_name" TEXT,
    "password_hash" TEXT NOT NULL,
    "mfa_enabled" BOOLEAN NOT NULL DEFAULT false,
    "role" "central_user_role_enum" NOT NULL DEFAULT 'superadmin',
    "failed_attempts" INTEGER NOT NULL DEFAULT 0,
    "locked_at" TIMESTAMP(3),
    "status" "central_user_status_enum" NOT NULL DEFAULT 'active',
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
    "login_id" TEXT,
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
CREATE TABLE "tenant_user_approval_request" (
    "id" TEXT NOT NULL DEFAULT gen_nano_id('tenant_user_approval','central'),
    "tenantId" TEXT NOT NULL,
    "company_code" TEXT NOT NULL,
    "tenantUserId" TEXT NOT NULL,
    "requestedBy" TEXT NOT NULL,
    "reviewedBy" TEXT,
    "payload" JSONB NOT NULL,
    "status" "tenant_user_approval_status_enum" NOT NULL DEFAULT 'pending',
    "reviewedAt" TIMESTAMP(3),
    "reviewComment" TEXT,
    "createdBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedBy" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deletedBy" TEXT,
    "deletedAt" TIMESTAMP(3),
    "isDeleted" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "tenant_user_approval_request_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tenant_registry" (
    "id" TEXT NOT NULL DEFAULT gen_nano_id('tenant_registry'),
    "company_code" TEXT NOT NULL,
    "company_legal_name" TEXT NOT NULL,
    "company_local_name" TEXT,
    "primary_domain" TEXT,
    "country_region" TEXT,
    "business_account_number" TEXT,
    "registered_address" TEXT,
    "contact_person_name" TEXT,
    "contact_position" TEXT,
    "contact_phone_number" TEXT,
    "office_phone" TEXT,
    "office_ext" TEXT,
    "mobile_phone" TEXT,
    "contact_email" TEXT,
    "company_website" TEXT,
    "plan" "tenant_plan_enum" NOT NULL,
    "max_accounts" INTEGER NOT NULL DEFAULT 10,
    "subscription_years" INTEGER NOT NULL,
    "storage_quota_gb" INTEGER NOT NULL,
    "enabled_modules" JSONB NOT NULL DEFAULT '{}',
    "db_architecture" "db_architecture_enum" NOT NULL DEFAULT 'standard',
    "db_ownership" "db_ownership_enum" NOT NULL DEFAULT 'provider',
    "pg_version" TEXT,
    "db_name" TEXT NOT NULL,
    "db_host" TEXT,
    "db_user" TEXT,
    "db_password" TEXT,
    "connection_verified_at" TIMESTAMP(3),
    "status" "tenant_status_enum" NOT NULL DEFAULT 'provisioning',
    "provisioned_at" TIMESTAMP(3) NOT NULL DEFAULT now(),
    "last_health_check" TIMESTAMP(3),
    "last_notified_at" TIMESTAMP(3),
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
    "id" TEXT NOT NULL DEFAULT gen_nano_id('tenant_license'),
    "tenant_id" TEXT NOT NULL,
    "max_users" INTEGER DEFAULT 100,
    "modules" JSONB DEFAULT '[]',
    "issued_at" TIMESTAMPTZ NOT NULL,
    "expires_at" TIMESTAMPTZ,
    "status" "tenant_license_status_enum" NOT NULL DEFAULT 'active',
    "created_by" TEXT,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
    "updated_by" TEXT,
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
    "deleted_by" TEXT,
    "deleted_at" TIMESTAMPTZ,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "tenant_license_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tenant_db_provision" (
    "id" TEXT NOT NULL DEFAULT gen_nano_id('tenant_db_provision','central'),
    "tenant_id" TEXT NOT NULL,
    "company_code" TEXT NOT NULL,
    "db_name" TEXT NOT NULL,
    "db_host" TEXT,
    "provisionMethod" "provision_method_enum" NOT NULL DEFAULT 'automated',
    "status" "tenant_provision_status_enum" NOT NULL DEFAULT 'pending',
    "init_sql_version" TEXT,
    "init_sql_checksum" TEXT,
    "started_at" TIMESTAMP(3),
    "completed_at" TIMESTAMP(3),
    "failed_at" TIMESTAMP(3),
    "failure_reason" TEXT,
    "executed_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT now(),
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT now(),

    CONSTRAINT "tenant_db_provision_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tenant_schema_migration" (
    "id" VARCHAR(100) NOT NULL DEFAULT gen_nano_id('tenant_schema_migration'),
    "company_code" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "migration_name" TEXT NOT NULL,
    "migration_file" TEXT,
    "applied_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
    "applied_by" TEXT,
    "notes" TEXT,
    "status" "tenant_schema_migration_status_enum" NOT NULL DEFAULT 'pending',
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
    "id" VARCHAR(100) NOT NULL DEFAULT gen_nano_id('central_audit_logs'),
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
CREATE INDEX "login_company_code_idx" ON "login"("company_code");

-- CreateIndex
CREATE INDEX "login_email_idx" ON "login"("email");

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
CREATE INDEX "tenant_user_approval_request_status_idx" ON "tenant_user_approval_request"("status");

-- CreateIndex
CREATE INDEX "tenant_user_approval_request_tenantId_idx" ON "tenant_user_approval_request"("tenantId");

-- CreateIndex
CREATE INDEX "tenant_user_approval_request_company_code_idx" ON "tenant_user_approval_request"("company_code");

-- CreateIndex
CREATE UNIQUE INDEX "tenant_registry_company_code_key" ON "tenant_registry"("company_code");

-- CreateIndex
CREATE UNIQUE INDEX "tenant_registry_db_name_key" ON "tenant_registry"("db_name");

-- CreateIndex
CREATE INDEX "tenant_db_provision_status_idx" ON "tenant_db_provision"("status");

-- CreateIndex
CREATE UNIQUE INDEX "tenant_db_provision_tenant_id_key" ON "tenant_db_provision"("tenant_id");

-- CreateIndex
CREATE INDEX "central_audit_logs_tenant_id_idx" ON "central_audit_logs"("tenant_id");

-- CreateIndex
CREATE INDEX "central_audit_logs_performed_at_idx" ON "central_audit_logs"("performed_at");

-- AddForeignKey
ALTER TABLE "mfa_token" ADD CONSTRAINT "mfa_token__id_fkey" FOREIGN KEY ("_id") REFERENCES "login"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "central_login_history" ADD CONSTRAINT "central_login_history_login_id_fkey" FOREIGN KEY ("login_id") REFERENCES "login"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "central_login_history" ADD CONSTRAINT "central_login_history_central_user_id_fkey" FOREIGN KEY ("central_user_id") REFERENCES "central_user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tenant_user_approval_request" ADD CONSTRAINT "tenant_user_approval_request_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenant_registry"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tenant_user_approval_request" ADD CONSTRAINT "tenant_user_approval_request_requestedBy_fkey" FOREIGN KEY ("requestedBy") REFERENCES "central_user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tenant_user_approval_request" ADD CONSTRAINT "tenant_user_approval_request_reviewedBy_fkey" FOREIGN KEY ("reviewedBy") REFERENCES "central_user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tenant_license" ADD CONSTRAINT "tenant_license_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenant_registry"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tenant_db_provision" ADD CONSTRAINT "tenant_db_provision_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenant_registry"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tenant_schema_migration" ADD CONSTRAINT "tenant_schema_migration_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenant_registry"("id") ON DELETE CASCADE ON UPDATE CASCADE;
