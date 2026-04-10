-- Create essential authentication tables for central database

-- Create enums
CREATE TYPE IF NOT EXISTS "LoginStatus" AS ENUM ('active', 'locked', 'failed', 'disabled', 'expried');
CREATE TYPE IF NOT EXISTS "AccountType" AS ENUM ('central_admin', 'tenant_admin', 'tenant_user', 'tenant_client');
CREATE TYPE IF NOT EXISTS "MfaMethod" AS ENUM ('email', 'totp', 'sms');

ALTER TYPE "AccountType" ADD VALUE IF NOT EXISTS 'tenant_client';

-- Create Company table
CREATE TABLE IF NOT EXISTS "company" (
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

-- Create unique index on company_code
CREATE UNIQUE INDEX IF NOT EXISTS "company_company_code_key" ON "company"("company_code");

-- Create Login table
CREATE TABLE IF NOT EXISTS "login" (
    "id" TEXT NOT NULL DEFAULT gen_nano_id('login'),
    "company_code" TEXT NOT NULL,
    "account_type" "AccountType" NOT NULL,
    "email" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "status" "LoginStatus" NOT NULL DEFAULT 'active',
    "mfa_skip" BOOLEAN NOT NULL DEFAULT false,
    "mfa_skip_reason" TEXT,
    "mfa_method" "MfaMethod" DEFAULT 'email',
    "last_login_at" TIMESTAMPTZ,
    "failed_attempts" INTEGER NOT NULL DEFAULT 0,
    "locked_at" TIMESTAMPTZ,
    "created_by" TEXT,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT "login_pkey" PRIMARY KEY ("id")
);

-- Create unique index on email
CREATE UNIQUE INDEX IF NOT EXISTS "login_email_key" ON "login"("email");

-- Create MfaToken table
CREATE TABLE IF NOT EXISTS "mfa_token" (
    "id" TEXT NOT NULL DEFAULT gen_nano_id('mfa_token'),
    "_id" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "used" BOOLEAN NOT NULL DEFAULT false,
    "expires_at" TIMESTAMPTZ NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
    "created_by" TEXT,
    CONSTRAINT "mfa_token_pkey" PRIMARY KEY ("id")
);

-- Create indexes for mfa_token
CREATE INDEX IF NOT EXISTS "mfa_token__id_idx" ON "mfa_token"("_id");
CREATE INDEX IF NOT EXISTS "mfa_token_token_idx" ON "mfa_token"("token");
CREATE INDEX IF NOT EXISTS "mfa_token_used_idx" ON "mfa_token"("used");

-- Add foreign key constraint
ALTER TABLE "mfa_token" DROP CONSTRAINT IF EXISTS "mfa_token__id_fkey";
ALTER TABLE "mfa_token" ADD CONSTRAINT "mfa_token__id_fkey" FOREIGN KEY ("_id") REFERENCES "login"("id") ON DELETE CASCADE ON UPDATE CASCADE;