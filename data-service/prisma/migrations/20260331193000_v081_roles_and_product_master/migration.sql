DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_type
    WHERE typname = 'CraTeamRole'
  ) THEN
    CREATE TYPE "CraTeamRole" AS ENUM (
      'PRODUCT_LINE_MANAGER',
      'PSIRT_MANAGER',
      'COMPLIANCE_MANAGER'
    );
  END IF;
END
$$;

ALTER TABLE "product_release"
  ADD COLUMN IF NOT EXISTS "support_start_month" TEXT,
  ADD COLUMN IF NOT EXISTS "support_end_month" TEXT,
  ADD COLUMN IF NOT EXISTS "intended_use" TEXT,
  ADD COLUMN IF NOT EXISTS "customer_segment" TEXT,
  ADD COLUMN IF NOT EXISTS "expected_use_basis" TEXT,
  ADD COLUMN IF NOT EXISTS "security_support_type" TEXT,
  ADD COLUMN IF NOT EXISTS "reporting_contact_email" TEXT,
  ADD COLUMN IF NOT EXISTS "cvd_policy_url" TEXT,
  ADD COLUMN IF NOT EXISTS "user_update_behavior" TEXT,
  ADD COLUMN IF NOT EXISTS "auto_update_behavior" TEXT,
  ADD COLUMN IF NOT EXISTS "sbom_linkage_id" TEXT,
  ADD COLUMN IF NOT EXISTS "hbom_linkage_id" TEXT;

CREATE TABLE IF NOT EXISTS "cra_team_member" (
  "id" TEXT NOT NULL,
  "tenant_id" TEXT NOT NULL,
  "login_id" TEXT,
  "user_email" TEXT NOT NULL,
  "display_name" TEXT,
  "cra_role" "CraTeamRole" NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'active',
  "notes" TEXT,
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "cra_team_member_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "cra_team_member_tenant_id_fkey"
    FOREIGN KEY ("tenant_id") REFERENCES "tenant"("id")
    ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "cra_team_member_tenant_id_user_email_key"
  ON "cra_team_member"("tenant_id", "user_email");

CREATE INDEX IF NOT EXISTS "cra_team_member_tenant_id_cra_role_status_idx"
  ON "cra_team_member"("tenant_id", "cra_role", "status");

CREATE INDEX IF NOT EXISTS "cra_team_member_tenant_id_login_id_status_idx"
  ON "cra_team_member"("tenant_id", "login_id", "status");
