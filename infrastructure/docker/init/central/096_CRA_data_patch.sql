DO $$
BEGIN
    -- 1. Create table if not exists
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables
        WHERE table_name = 'cra_user_tenant_access'
    ) THEN
        CREATE TABLE "cra_user_tenant_access" (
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
    END IF;

    -- 2. Unique index (user_email + target_company_code)
    IF NOT EXISTS (
        SELECT 1 FROM pg_indexes
        WHERE indexname = 'cra_user_tenant_access_user_email_target_company_code_key'
    ) THEN
        CREATE UNIQUE INDEX "cra_user_tenant_access_user_email_target_company_code_key"
        ON "cra_user_tenant_access"("user_email", "target_company_code");
    END IF;

    -- 3. Indexes
    IF NOT EXISTS (
        SELECT 1 FROM pg_indexes
        WHERE indexname = 'cra_user_tenant_access_user_email_status_idx'
    ) THEN
        CREATE INDEX "cra_user_tenant_access_user_email_status_idx"
        ON "cra_user_tenant_access"("user_email", "status");
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_indexes
        WHERE indexname = 'cra_user_tenant_access_user_sub_status_idx'
    ) THEN
        CREATE INDEX "cra_user_tenant_access_user_sub_status_idx"
        ON "cra_user_tenant_access"("user_sub", "status");
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_indexes
        WHERE indexname = 'cra_user_tenant_access_target_company_code_status_idx'
    ) THEN
        CREATE INDEX "cra_user_tenant_access_target_company_code_status_idx"
        ON "cra_user_tenant_access"("target_company_code", "status");
    END IF;

    -- 4. Partial unique index (default user)
    IF NOT EXISTS (
        SELECT 1 FROM pg_indexes
        WHERE indexname = 'cra_user_tenant_access_default_user_idx'
    ) THEN
        CREATE UNIQUE INDEX "cra_user_tenant_access_default_user_idx"
        ON "cra_user_tenant_access"("user_email")
        WHERE "is_default" = TRUE AND "status" = 'active';
    END IF;

END $$;