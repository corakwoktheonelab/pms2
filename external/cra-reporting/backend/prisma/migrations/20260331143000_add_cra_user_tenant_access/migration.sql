CREATE TABLE IF NOT EXISTS "cra_user_tenant_access" (
    "id" TEXT NOT NULL,
    "user_email" TEXT NOT NULL,
    "user_sub" TEXT,
    "source_company_code" TEXT,
    "account_type" TEXT,
    "target_company_code" TEXT NOT NULL,
    "access_role" TEXT,
    "is_default" BOOLEAN NOT NULL DEFAULT FALSE,
    "status" TEXT NOT NULL DEFAULT 'active',
    "notes" TEXT,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "cra_user_tenant_access_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "cra_user_tenant_access_user_email_target_company_code_key"
ON "cra_user_tenant_access"("user_email", "target_company_code");

CREATE INDEX IF NOT EXISTS "cra_user_tenant_access_user_email_status_idx"
ON "cra_user_tenant_access"("user_email", "status");

CREATE INDEX IF NOT EXISTS "cra_user_tenant_access_user_sub_status_idx"
ON "cra_user_tenant_access"("user_sub", "status");

CREATE INDEX IF NOT EXISTS "cra_user_tenant_access_target_company_code_status_idx"
ON "cra_user_tenant_access"("target_company_code", "status");

CREATE UNIQUE INDEX IF NOT EXISTS "cra_user_tenant_access_default_user_idx"
ON "cra_user_tenant_access"("user_email")
WHERE "is_default" = TRUE AND "status" = 'active';
