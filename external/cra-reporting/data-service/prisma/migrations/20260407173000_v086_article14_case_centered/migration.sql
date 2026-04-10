ALTER TABLE "security_case"
  ADD COLUMN IF NOT EXISTS "case_title" TEXT,
  ADD COLUMN IF NOT EXISTS "case_summary" TEXT,
  ADD COLUMN IF NOT EXISTS "intake_source_type" TEXT,
  ADD COLUMN IF NOT EXISTS "intake_received_at" TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS "intake_reference_id" TEXT,
  ADD COLUMN IF NOT EXISTS "source_contact" TEXT,
  ADD COLUMN IF NOT EXISTS "source_summary" TEXT,
  ADD COLUMN IF NOT EXISTS "evidence_confidence" TEXT,
  ADD COLUMN IF NOT EXISTS "qualification_state" TEXT NOT NULL DEFAULT 'ASSESSMENT',
  ADD COLUMN IF NOT EXISTS "reporting_path_type" TEXT NOT NULL DEFAULT 'NONE',
  ADD COLUMN IF NOT EXISTS "current_lane_type" TEXT,
  ADD COLUMN IF NOT EXISTS "current_owner_user_id" TEXT,
  ADD COLUMN IF NOT EXISTS "psirt_owner_user_id" TEXT,
  ADD COLUMN IF NOT EXISTS "product_owner_user_id" TEXT,
  ADD COLUMN IF NOT EXISTS "compliance_owner_user_id" TEXT,
  ADD COLUMN IF NOT EXISTS "next_deadline_rule" TEXT,
  ADD COLUMN IF NOT EXISTS "reclassified_flag" BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS "reclassification_reason" TEXT;

ALTER TABLE "case_cra_decision"
  ADD COLUMN IF NOT EXISTS "qualification_state" TEXT,
  ADD COLUMN IF NOT EXISTS "reporting_path_type" TEXT,
  ADD COLUMN IF NOT EXISTS "evidence_basis" TEXT,
  ADD COLUMN IF NOT EXISTS "reclassified_from" TEXT,
  ADD COLUMN IF NOT EXISTS "reclassified_to" TEXT,
  ADD COLUMN IF NOT EXISTS "reclassification_reason" TEXT,
  ADD COLUMN IF NOT EXISTS "decided_by_user_id" TEXT;

ALTER TABLE "case_reporting_clock"
  ADD COLUMN IF NOT EXISTS "lane_state" TEXT,
  ADD COLUMN IF NOT EXISTS "editable_now" BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS "current_package_id" TEXT,
  ADD COLUMN IF NOT EXISTS "sequence_order" INTEGER NOT NULL DEFAULT 0;

ALTER TABLE "case_user_notification"
  ADD COLUMN IF NOT EXISTS "notice_package_id" TEXT,
  ADD COLUMN IF NOT EXISTS "approval_state" TEXT,
  ADD COLUMN IF NOT EXISTS "publish_state" TEXT,
  ADD COLUMN IF NOT EXISTS "published_at" TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS "published_by_user_id" TEXT,
  ADD COLUMN IF NOT EXISTS "owner_user_id" TEXT;

ALTER TABLE "report_artifact"
  ADD COLUMN IF NOT EXISTS "lane_type" TEXT,
  ADD COLUMN IF NOT EXISTS "package_role" TEXT NOT NULL DEFAULT 'STATUTORY_REPORT',
  ADD COLUMN IF NOT EXISTS "package_revision" INTEGER NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS "is_current_revision" BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS "supersedes_report_artifact_id" TEXT,
  ADD COLUMN IF NOT EXISTS "approved_by_user_id" TEXT,
  ADD COLUMN IF NOT EXISTS "approval_note" TEXT,
  ADD COLUMN IF NOT EXISTS "submitted_snapshot_locked" BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE "submission_log"
  ADD COLUMN IF NOT EXISTS "lane_type" TEXT,
  ADD COLUMN IF NOT EXISTS "package_revision" INTEGER,
  ADD COLUMN IF NOT EXISTS "recorded_by_user_id" TEXT;

ALTER TABLE "report_export_job"
  ADD COLUMN IF NOT EXISTS "package_revision" INTEGER;

ALTER TABLE "report_export_file"
  ADD COLUMN IF NOT EXISTS "package_revision" INTEGER,
  ADD COLUMN IF NOT EXISTS "is_current_for_revision" BOOLEAN NOT NULL DEFAULT TRUE;

UPDATE "security_case"
SET
  "qualification_state" = CASE
    WHEN "case_type" IN ('ACTIVELY_EXPLOITED_VULNERABILITY', 'SEVERE_INCIDENT') THEN 'REPORTABLE'
    ELSE 'ASSESSMENT'
  END,
  "reporting_path_type" = CASE
    WHEN "case_type" = 'ACTIVELY_EXPLOITED_VULNERABILITY' THEN 'AEV'
    WHEN "case_type" = 'SEVERE_INCIDENT' THEN 'SEVERE_INCIDENT'
    ELSE 'NONE'
  END,
  "intake_source_type" = COALESCE("intake_source_type", "discovery_source"),
  "current_owner_user_id" = COALESCE("current_owner_user_id", "owner_team"),
  "psirt_owner_user_id" = COALESCE("psirt_owner_user_id", "owner_team"),
  "case_title" = COALESCE("case_title", "vulnerability_id", "case_key"),
  "case_summary" = COALESCE("case_summary", "awareness_basis"),
  "source_summary" = COALESCE("source_summary", "awareness_basis"),
  "current_lane_type" = COALESCE(
    "current_lane_type",
    CASE
      WHEN "status" = 'FINAL_REPORT_SUBMITTED' THEN 'FINAL_REPORT'
      WHEN "status" = 'NOTIFICATION_SUBMITTED' THEN 'FINAL_REPORT'
      WHEN "status" = 'EARLY_WARNING_SUBMITTED' THEN 'NOTIFICATION_72H'
      WHEN "case_type" IN ('ACTIVELY_EXPLOITED_VULNERABILITY', 'SEVERE_INCIDENT') THEN 'EARLY_WARNING_24H'
      ELSE NULL
    END
  ),
  "next_deadline_rule" = COALESCE(
    "next_deadline_rule",
    CASE
      WHEN "case_type" = 'ACTIVELY_EXPLOITED_VULNERABILITY' THEN '24h -> 72h -> final report due 14 days after corrective or mitigating measure availability'
      WHEN "case_type" = 'SEVERE_INCIDENT' THEN '24h -> 72h -> final report due 1 month after 72h incident notification submission'
      ELSE 'Assessment review only until PSIRT confirms a CRA Article 14 path'
    END
  );

UPDATE "case_cra_decision" AS decision
SET
  "qualification_state" = COALESCE(
    decision."qualification_state",
    CASE
      WHEN decision."reportable" THEN 'REPORTABLE'
      ELSE 'ASSESSMENT'
    END
  ),
  "reporting_path_type" = COALESCE(
    decision."reporting_path_type",
    CASE
      WHEN security."case_type" = 'ACTIVELY_EXPLOITED_VULNERABILITY' THEN 'AEV'
      WHEN security."case_type" = 'SEVERE_INCIDENT' THEN 'SEVERE_INCIDENT'
      ELSE 'NONE'
    END
  ),
  "evidence_basis" = COALESCE(decision."evidence_basis", decision."evidence"),
  "decided_by_user_id" = COALESCE(decision."decided_by_user_id", decision."approved_by")
FROM "security_case" AS security
WHERE security."id" = decision."security_case_id";

UPDATE "case_reporting_clock"
SET
  "lane_state" = COALESCE(
    "lane_state",
    CASE
      WHEN "submitted_at" IS NOT NULL THEN 'SUBMITTED'
      WHEN "completed_at" IS NOT NULL THEN 'READ_ONLY'
      WHEN "state" = 'ACTIVE' THEN 'READY'
      WHEN "state" = 'PENDING' THEN 'LOCKED'
      WHEN "state" = 'DONE' THEN 'READ_ONLY'
      WHEN "state" = 'NOT_NEEDED' THEN 'NOT_REQUIRED'
      ELSE 'LOCKED'
    END
  ),
  "editable_now" = COALESCE("editable_now", "state" = 'ACTIVE'),
  "sequence_order" = COALESCE(
    "sequence_order",
    CASE
      WHEN "clock_type" = 'EARLY_WARNING_24H' THEN 10
      WHEN "clock_type" = 'NOTIFICATION_72H' THEN 20
      WHEN "clock_type" = 'FINAL_REPORT' THEN 30
      ELSE 0
    END
  );

UPDATE "case_user_notification"
SET
  "approval_state" = COALESCE(
    "approval_state",
    CASE
      WHEN "approved_by" IS NOT NULL THEN 'APPROVED'
      ELSE 'DRAFT'
    END
  ),
  "publish_state" = COALESCE(
    "publish_state",
    CASE
      WHEN "completed_at" IS NOT NULL THEN 'PUBLISHED'
      ELSE 'DRAFT'
    END
  ),
  "owner_user_id" = COALESCE("owner_user_id", "owner");

UPDATE "report_artifact"
SET
  "lane_type" = COALESCE(
    "lane_type",
    CASE
      WHEN "report_type" = 'EARLY_WARNING_24H' THEN 'EARLY_WARNING_24H'
      WHEN "report_type" = 'NOTIFICATION_72H' THEN 'NOTIFICATION_72H'
      WHEN "report_type" = 'FINAL_REPORT' THEN 'FINAL_REPORT'
      WHEN "report_type" = 'USER_NOTIFICATION_DRAFT' THEN 'USER_NOTICE'
      ELSE NULL
    END
  ),
  "approved_by_user_id" = COALESCE("approved_by_user_id", "owner");

UPDATE "submission_log"
SET
  "lane_type" = COALESCE(
    "lane_type",
    CASE
      WHEN "artefact_type" = 'EARLY_WARNING_24H' THEN 'EARLY_WARNING_24H'
      WHEN "artefact_type" = 'NOTIFICATION_72H' THEN 'NOTIFICATION_72H'
      WHEN "artefact_type" = 'FINAL_REPORT' THEN 'FINAL_REPORT'
      WHEN "artefact_type" = 'USER_NOTIFICATION_DRAFT' THEN 'USER_NOTICE'
      ELSE NULL
    END
  ),
  "recorded_by_user_id" = COALESCE("recorded_by_user_id", "owner");

CREATE TABLE IF NOT EXISTS "case_decision_history" (
  "id" TEXT NOT NULL,
  "tenant_id" TEXT NOT NULL,
  "security_case_id" TEXT NOT NULL,
  "from_qualification_state" TEXT,
  "to_qualification_state" TEXT NOT NULL,
  "from_reporting_path_type" TEXT,
  "to_reporting_path_type" TEXT NOT NULL,
  "reason" TEXT,
  "evidence_basis" TEXT,
  "decided_by_user_id" TEXT,
  "decided_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "case_decision_history_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "case_decision_history_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "case_decision_history_security_case_id_fkey" FOREIGN KEY ("security_case_id") REFERENCES "security_case"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS "lane_draft_state" (
  "id" TEXT NOT NULL,
  "tenant_id" TEXT NOT NULL,
  "security_case_id" TEXT NOT NULL,
  "lane_type" TEXT NOT NULL,
  "draft_json" JSONB NOT NULL,
  "updated_by_user_id" TEXT,
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "lane_draft_state_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "lane_draft_state_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "lane_draft_state_security_case_id_fkey" FOREIGN KEY ("security_case_id") REFERENCES "security_case"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS "user_notice_delivery_log" (
  "id" TEXT NOT NULL,
  "tenant_id" TEXT NOT NULL,
  "security_case_id" TEXT NOT NULL,
  "report_artifact_id" TEXT,
  "delivery_channel" TEXT NOT NULL,
  "delivery_target" TEXT NOT NULL,
  "published_at" TIMESTAMPTZ,
  "published_by_user_id" TEXT,
  "status" TEXT NOT NULL,
  "notes" TEXT,
  CONSTRAINT "user_notice_delivery_log_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "user_notice_delivery_log_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "user_notice_delivery_log_security_case_id_fkey" FOREIGN KEY ("security_case_id") REFERENCES "security_case"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "user_notice_delivery_log_report_artifact_id_fkey" FOREIGN KEY ("report_artifact_id") REFERENCES "report_artifact"("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "security_case_tenant_id_qualification_state_updated_at_idx"
  ON "security_case"("tenant_id", "qualification_state", "updated_at" DESC);
CREATE INDEX IF NOT EXISTS "security_case_tenant_id_reporting_path_type_next_due_at_idx"
  ON "security_case"("tenant_id", "reporting_path_type", "next_due_at");
CREATE INDEX IF NOT EXISTS "security_case_tenant_id_current_lane_type_next_due_at_idx"
  ON "security_case"("tenant_id", "current_lane_type", "next_due_at");

CREATE INDEX IF NOT EXISTS "case_reporting_clock_tenant_id_security_case_id_sequence_order_idx"
  ON "case_reporting_clock"("tenant_id", "security_case_id", "sequence_order");
CREATE INDEX IF NOT EXISTS "case_reporting_clock_tenant_id_lane_state_due_at_idx"
  ON "case_reporting_clock"("tenant_id", "lane_state", "due_at");
CREATE INDEX IF NOT EXISTS "case_reporting_clock_tenant_id_editable_now_due_at_idx"
  ON "case_reporting_clock"("tenant_id", "editable_now", "due_at");

CREATE INDEX IF NOT EXISTS "case_user_notification_tenant_id_publish_state_due_at_idx"
  ON "case_user_notification"("tenant_id", "publish_state", "due_at");

CREATE INDEX IF NOT EXISTS "report_artifact_tenant_id_security_case_id_lane_type_current_idx"
  ON "report_artifact"("tenant_id", "security_case_id", "lane_type", "is_current_revision");
CREATE INDEX IF NOT EXISTS "report_artifact_tenant_id_report_type_status_created_at_idx"
  ON "report_artifact"("tenant_id", "report_type", "status", "created_at" DESC);
CREATE INDEX IF NOT EXISTS "report_artifact_tenant_id_package_role_current_idx"
  ON "report_artifact"("tenant_id", "package_role", "is_current_revision");

CREATE INDEX IF NOT EXISTS "submission_log_tenant_id_security_case_id_lane_type_submitted_at_idx"
  ON "submission_log"("tenant_id", "security_case_id", "lane_type", "submitted_at" DESC);
CREATE INDEX IF NOT EXISTS "submission_log_tenant_id_report_artifact_id_submitted_at_idx"
  ON "submission_log"("tenant_id", "report_artifact_id", "submitted_at" DESC);

CREATE INDEX IF NOT EXISTS "case_decision_history_tenant_id_security_case_id_decided_at_idx"
  ON "case_decision_history"("tenant_id", "security_case_id", "decided_at" DESC);
CREATE UNIQUE INDEX IF NOT EXISTS "lane_draft_state_tenant_id_security_case_id_lane_type_key"
  ON "lane_draft_state"("tenant_id", "security_case_id", "lane_type");
CREATE INDEX IF NOT EXISTS "lane_draft_state_tenant_id_updated_at_idx"
  ON "lane_draft_state"("tenant_id", "updated_at" DESC);
CREATE INDEX IF NOT EXISTS "user_notice_delivery_log_tenant_id_security_case_id_published_at_idx"
  ON "user_notice_delivery_log"("tenant_id", "security_case_id", "published_at" DESC);
