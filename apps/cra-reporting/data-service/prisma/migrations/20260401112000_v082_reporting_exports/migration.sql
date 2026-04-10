DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'ReportSubmissionMode') THEN
    CREATE TYPE "ReportSubmissionMode" AS ENUM ('MANUAL_SRP', 'SRP_API');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'ReportExportFormat') THEN
    CREATE TYPE "ReportExportFormat" AS ENUM ('DOCX', 'JSON');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'ReportExportJobStatus') THEN
    CREATE TYPE "ReportExportJobStatus" AS ENUM ('QUEUED', 'PROCESSING', 'READY', 'FAILED');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'ReportExportStorageKind') THEN
    CREATE TYPE "ReportExportStorageKind" AS ENUM ('INLINE_RESPONSE', 'OBJECT_STORAGE');
  END IF;
END
$$;

ALTER TABLE "security_case"
  ADD COLUMN IF NOT EXISTS "awareness_basis" TEXT,
  ADD COLUMN IF NOT EXISTS "awareness_confirmed_at" TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS "awareness_confirmed_by" TEXT,
  ADD COLUMN IF NOT EXISTS "main_establishment_country_code" TEXT,
  ADD COLUMN IF NOT EXISTS "coordinating_csirt_code" TEXT,
  ADD COLUMN IF NOT EXISTS "reporting_route" TEXT,
  ADD COLUMN IF NOT EXISTS "fix_available_at" TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS "incident_notification_submitted_at" TIMESTAMPTZ;

ALTER TABLE "case_reporting_clock"
  ADD COLUMN IF NOT EXISTS "starts_at" TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS "internal_target_at" TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS "submitted_at" TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS "overdue_at" TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS "legal_basis" TEXT;

ALTER TABLE "report_artifact"
  ADD COLUMN IF NOT EXISTS "report_id" TEXT,
  ADD COLUMN IF NOT EXISTS "report_sequence" INTEGER NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS "report_language" TEXT,
  ADD COLUMN IF NOT EXISTS "report_schema_version" TEXT,
  ADD COLUMN IF NOT EXISTS "template_version" TEXT,
  ADD COLUMN IF NOT EXISTS "submission_mode" "ReportSubmissionMode",
  ADD COLUMN IF NOT EXISTS "draft_payload_json" JSONB,
  ADD COLUMN IF NOT EXISTS "canonical_payload_json" JSONB,
  ADD COLUMN IF NOT EXISTS "approved_at" TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS "external_submission_reference" TEXT,
  ADD COLUMN IF NOT EXISTS "receipt_url" TEXT;

ALTER TABLE "submission_log"
  ADD COLUMN IF NOT EXISTS "submission_channel" TEXT,
  ADD COLUMN IF NOT EXISTS "target_endpoint" TEXT,
  ADD COLUMN IF NOT EXISTS "platform_reference" TEXT,
  ADD COLUMN IF NOT EXISTS "receipt_hash" TEXT,
  ADD COLUMN IF NOT EXISTS "response_summary" TEXT;

CREATE TABLE IF NOT EXISTS "report_export_job" (
  "id" TEXT NOT NULL,
  "tenant_id" TEXT NOT NULL,
  "report_artifact_id" TEXT NOT NULL,
  "export_format" "ReportExportFormat" NOT NULL,
  "requested_by_assignment_id" TEXT,
  "status" "ReportExportJobStatus" NOT NULL,
  "template_version" TEXT,
  "payload_hash" TEXT,
  "started_at" TIMESTAMPTZ,
  "completed_at" TIMESTAMPTZ,
  "error_message" TEXT,
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "report_export_job_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "report_export_file" (
  "id" TEXT NOT NULL,
  "tenant_id" TEXT NOT NULL,
  "report_artifact_id" TEXT NOT NULL,
  "report_export_job_id" TEXT NOT NULL,
  "file_format" "ReportExportFormat" NOT NULL,
  "file_name" TEXT NOT NULL,
  "mime_type" TEXT NOT NULL,
  "storage_kind" "ReportExportStorageKind" NOT NULL,
  "bucket_name" TEXT,
  "object_key" TEXT,
  "checksum_sha256" TEXT,
  "size_bytes" INTEGER,
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "report_export_file_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "report_export_job_tenant_id_report_artifact_id_created_at_idx"
  ON "report_export_job"("tenant_id", "report_artifact_id", "created_at");

CREATE INDEX IF NOT EXISTS "report_export_file_tenant_id_report_artifact_id_created_at_idx"
  ON "report_export_file"("tenant_id", "report_artifact_id", "created_at");

CREATE UNIQUE INDEX IF NOT EXISTS "report_artifact_tenant_id_report_id_key"
  ON "report_artifact"("tenant_id", "report_id");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'report_export_job_tenant_id_fkey'
  ) THEN
    ALTER TABLE "report_export_job"
      ADD CONSTRAINT "report_export_job_tenant_id_fkey"
      FOREIGN KEY ("tenant_id") REFERENCES "tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'report_export_job_report_artifact_id_fkey'
  ) THEN
    ALTER TABLE "report_export_job"
      ADD CONSTRAINT "report_export_job_report_artifact_id_fkey"
      FOREIGN KEY ("report_artifact_id") REFERENCES "report_artifact"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'report_export_file_tenant_id_fkey'
  ) THEN
    ALTER TABLE "report_export_file"
      ADD CONSTRAINT "report_export_file_tenant_id_fkey"
      FOREIGN KEY ("tenant_id") REFERENCES "tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'report_export_file_report_artifact_id_fkey'
  ) THEN
    ALTER TABLE "report_export_file"
      ADD CONSTRAINT "report_export_file_report_artifact_id_fkey"
      FOREIGN KEY ("report_artifact_id") REFERENCES "report_artifact"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'report_export_file_report_export_job_id_fkey'
  ) THEN
    ALTER TABLE "report_export_file"
      ADD CONSTRAINT "report_export_file_report_export_job_id_fkey"
      FOREIGN KEY ("report_export_job_id") REFERENCES "report_export_job"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END
$$;
