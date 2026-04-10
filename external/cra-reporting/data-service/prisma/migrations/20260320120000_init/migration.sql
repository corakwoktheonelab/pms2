-- CreateEnum
CREATE TYPE "Tone" AS ENUM ('NAVY', 'TEAL', 'ROSE', 'AMBER', 'GREEN');

-- CreateEnum
CREATE TYPE "WorkflowState" AS ENUM ('DONE', 'ACTIVE', 'PENDING', 'NOT_NEEDED');

-- CreateEnum
CREATE TYPE "ProductMaintenanceLogType" AS ENUM ('SCAN', 'TRIAGE', 'MITIGATION', 'SUBMISSION', 'CUSTOMER_NOTICE', 'ADVISORY');

-- CreateEnum
CREATE TYPE "BomType" AS ENUM ('SBOM', 'HBOM');

-- CreateEnum
CREATE TYPE "BomDocumentStorageKind" AS ENUM ('INLINE_JSON', 'INLINE_TEXT', 'EXTERNAL_URL', 'OBJECT_STORAGE');

-- CreateEnum
CREATE TYPE "CaseSeverity" AS ENUM ('CRITICAL', 'HIGH', 'MEDIUM');

-- CreateEnum
CREATE TYPE "CaseType" AS ENUM ('ACTIVELY_EXPLOITED_VULNERABILITY', 'SEVERE_INCIDENT', 'OTHER_VULNERABILITY');

-- CreateEnum
CREATE TYPE "ReportingClockType" AS ENUM ('EARLY_WARNING_24H', 'NOTIFICATION_72H', 'FINAL_REPORT');

-- CreateEnum
CREATE TYPE "ReportArtifactType" AS ENUM ('EARLY_WARNING_24H', 'NOTIFICATION_72H', 'FINAL_REPORT', 'USER_NOTIFICATION_DRAFT');

-- CreateTable
CREATE TABLE "tenant" (
    "id" TEXT NOT NULL,
    "company_code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "tenant_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "product_family" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "owner_team" TEXT,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "product_family_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "product_release" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "product_family_id" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "variant" TEXT NOT NULL,
    "release_version" TEXT NOT NULL,
    "support_status" TEXT NOT NULL,
    "region" TEXT,
    "owner_team" TEXT,
    "customer_deployments_count" INTEGER,
    "customer_deployments_text" TEXT,
    "exposure_summary" TEXT,
    "evidence_readiness_percent" INTEGER,
    "notes" TEXT,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "product_release_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "product_maintenance_log" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "product_release_id" TEXT NOT NULL,
    "logged_at" TIMESTAMPTZ NOT NULL,
    "log_type" "ProductMaintenanceLogType" NOT NULL,
    "title" TEXT NOT NULL,
    "detail" TEXT NOT NULL,
    "owner" TEXT NOT NULL,
    "tone" "Tone" NOT NULL,

    CONSTRAINT "product_maintenance_log_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "product_timeline_event" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "product_release_id" TEXT NOT NULL,
    "event_at" TIMESTAMPTZ NOT NULL,
    "title" TEXT NOT NULL,
    "detail" TEXT NOT NULL,
    "tone" "Tone" NOT NULL,

    CONSTRAINT "product_timeline_event_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bom_baseline" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "product_family_id" TEXT NOT NULL,
    "baseline_type" "BomType" NOT NULL,
    "name" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "mapping_quality" TEXT NOT NULL,
    "coverage_summary" TEXT,
    "last_upload_at" TIMESTAMPTZ,
    "last_scan_at" TIMESTAMPTZ,
    "owner_team" TEXT,
    "notes" TEXT,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "bom_baseline_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bom_baseline_release" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "bom_baseline_id" TEXT NOT NULL,
    "product_release_id" TEXT NOT NULL,

    CONSTRAINT "bom_baseline_release_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bom_baseline_component" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "bom_baseline_id" TEXT NOT NULL,
    "component_name" TEXT NOT NULL,
    "component_version" TEXT,
    "component_type" TEXT,

    CONSTRAINT "bom_baseline_component_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bom_baseline_exception" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "bom_baseline_id" TEXT NOT NULL,
    "exception_type" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "owner" TEXT,
    "opened_at" TIMESTAMPTZ,
    "closed_at" TIMESTAMPTZ,

    CONSTRAINT "bom_baseline_exception_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bom_scan_log" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "bom_baseline_id" TEXT NOT NULL,
    "scanned_at" TIMESTAMPTZ NOT NULL,
    "status" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "tone" "Tone" NOT NULL,

    CONSTRAINT "bom_scan_log_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bom_document" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "product_release_id" TEXT,
    "bom_baseline_id" TEXT,
    "document_kind" "BomType" NOT NULL,
    "storage_kind" "BomDocumentStorageKind" NOT NULL,
    "file_name" TEXT,
    "content_type" TEXT,
    "document_format" TEXT,
    "raw_json" JSONB,
    "raw_text" TEXT,
    "source_url" TEXT,
    "checksum_sha256" TEXT,
    "size_bytes" INTEGER,
    "external_reference" TEXT,
    "scanner_status" TEXT,
    "scanner_summary" TEXT,
    "last_scanned_at" TIMESTAMPTZ,
    "notes" TEXT,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "bom_document_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bom_document_scan_run" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "bom_document_id" TEXT NOT NULL,
    "requested_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completed_at" TIMESTAMPTZ,
    "status" TEXT NOT NULL,
    "scanner_base_url" TEXT,
    "response_payload" JSONB,
    "error_message" TEXT,

    CONSTRAINT "bom_document_scan_run_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "security_case" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "product_family_id" TEXT,
    "case_key" TEXT NOT NULL,
    "vulnerability_id" TEXT,
    "severity" "CaseSeverity" NOT NULL,
    "status" TEXT NOT NULL,
    "reportability_status" TEXT NOT NULL,
    "awareness_at" TIMESTAMPTZ,
    "awareness_locked_at" TIMESTAMPTZ,
    "triage_at" TIMESTAMPTZ,
    "next_statutory_deadline_text" TEXT,
    "owner_team" TEXT,
    "case_type" "CaseType" NOT NULL,
    "discovery_source" TEXT,
    "exploitability_summary" TEXT,
    "customer_impact_summary" TEXT,
    "mitigation_plan" TEXT,
    "workaround" TEXT,
    "communication_status" TEXT,
    "authority_status" TEXT,
    "evidence_status" TEXT,
    "next_action" TEXT,
    "next_due_at" TIMESTAMPTZ,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "security_case_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "case_product_release" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "security_case_id" TEXT NOT NULL,
    "product_release_id" TEXT NOT NULL,

    CONSTRAINT "case_product_release_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "case_bom_baseline" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "security_case_id" TEXT NOT NULL,
    "bom_baseline_id" TEXT NOT NULL,

    CONSTRAINT "case_bom_baseline_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "case_reference" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "security_case_id" TEXT NOT NULL,
    "reference_text" TEXT NOT NULL,
    "reference_url" TEXT,

    CONSTRAINT "case_reference_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "case_cra_decision" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "security_case_id" TEXT NOT NULL,
    "classification" TEXT NOT NULL,
    "reportable" BOOLEAN NOT NULL,
    "rationale" TEXT NOT NULL,
    "evidence" TEXT NOT NULL,
    "approved_by" TEXT,
    "decided_at" TIMESTAMPTZ,
    "awareness_locked_at" TIMESTAMPTZ,

    CONSTRAINT "case_cra_decision_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "case_reporting_clock" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "security_case_id" TEXT NOT NULL,
    "clock_type" "ReportingClockType" NOT NULL,
    "state" "WorkflowState" NOT NULL,
    "owner" TEXT NOT NULL,
    "due_at" TIMESTAMPTZ,
    "due_text" TEXT,
    "completed_at" TIMESTAMPTZ,
    "detail" TEXT NOT NULL,

    CONSTRAINT "case_reporting_clock_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "case_user_notification" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "security_case_id" TEXT NOT NULL,
    "state" "WorkflowState" NOT NULL,
    "owner" TEXT NOT NULL,
    "target" TEXT NOT NULL,
    "channel" TEXT NOT NULL,
    "due_at" TIMESTAMPTZ,
    "due_text" TEXT,
    "completed_at" TIMESTAMPTZ,
    "approved_by" TEXT,
    "detail" TEXT NOT NULL,

    CONSTRAINT "case_user_notification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "case_public_advisory" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "security_case_id" TEXT NOT NULL,
    "state" "WorkflowState" NOT NULL,
    "owner" TEXT NOT NULL,
    "audience" TEXT NOT NULL,
    "channel" TEXT NOT NULL,
    "target_release" TEXT,
    "published_at" TIMESTAMPTZ,
    "published_text" TEXT,
    "rollout_status" TEXT,
    "detail" TEXT NOT NULL,

    CONSTRAINT "case_public_advisory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "case_workflow_stage" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "security_case_id" TEXT NOT NULL,
    "stage_key" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "state" "WorkflowState" NOT NULL,
    "owner" TEXT NOT NULL,
    "detail" TEXT NOT NULL,
    "due_text" TEXT,
    "completed_at" TIMESTAMPTZ,
    "evidence" TEXT,
    "sort_order" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "case_workflow_stage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "case_timeline_event" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "security_case_id" TEXT NOT NULL,
    "event_at" TIMESTAMPTZ NOT NULL,
    "title" TEXT NOT NULL,
    "detail" TEXT NOT NULL,
    "tone" "Tone" NOT NULL,

    CONSTRAINT "case_timeline_event_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "report_artifact" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "security_case_id" TEXT NOT NULL,
    "report_type" "ReportArtifactType" NOT NULL,
    "status" TEXT NOT NULL,
    "deadline_text" TEXT,
    "deadline_at" TIMESTAMPTZ,
    "authority_scope" TEXT,
    "owner" TEXT NOT NULL,
    "package_readiness" TEXT,
    "summary" TEXT,
    "submitted_at" TIMESTAMPTZ,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "report_artifact_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "report_required_field" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "report_artifact_id" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "required" BOOLEAN NOT NULL DEFAULT true,
    "sort_order" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "report_required_field_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "report_narrative_block" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "report_artifact_id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "report_narrative_block_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "report_timeline_event" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "report_artifact_id" TEXT NOT NULL,
    "event_at" TIMESTAMPTZ NOT NULL,
    "title" TEXT NOT NULL,
    "detail" TEXT NOT NULL,
    "tone" "Tone" NOT NULL,

    CONSTRAINT "report_timeline_event_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "evidence_item" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "security_case_id" TEXT NOT NULL,
    "product_release_id" TEXT,
    "title" TEXT NOT NULL,
    "evidence_type" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "owner" TEXT NOT NULL,
    "updated_at" TIMESTAMPTZ NOT NULL,
    "source" TEXT,
    "summary" TEXT,

    CONSTRAINT "evidence_item_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "submission_log" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "security_case_id" TEXT NOT NULL,
    "report_artifact_id" TEXT,
    "artefact_type" TEXT NOT NULL,
    "destination" TEXT NOT NULL,
    "submitted_at" TIMESTAMPTZ,
    "submitted_text" TEXT,
    "acknowledged_at" TIMESTAMPTZ,
    "acknowledged_text" TEXT,
    "receipt_id" TEXT,
    "status" TEXT NOT NULL,
    "owner" TEXT NOT NULL,
    "notes" TEXT,

    CONSTRAINT "submission_log_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "upload_grouping" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "product_family_id" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "owner" TEXT NOT NULL,
    "note" TEXT,

    CONSTRAINT "upload_grouping_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "upload_grouping_release" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "upload_grouping_id" TEXT NOT NULL,
    "product_release_id" TEXT NOT NULL,

    CONSTRAINT "upload_grouping_release_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "upload_product_list" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "owner" TEXT NOT NULL,
    "summary" TEXT,

    CONSTRAINT "upload_product_list_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "upload_product_list_item" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "upload_product_list_id" TEXT NOT NULL,
    "product_release_id" TEXT NOT NULL,

    CONSTRAINT "upload_product_list_item_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "upload_product_list_grouping" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "upload_product_list_id" TEXT NOT NULL,
    "upload_grouping_id" TEXT NOT NULL,

    CONSTRAINT "upload_product_list_grouping_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "upload_job" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "upload_product_list_id" TEXT,
    "upload_grouping_id" TEXT,
    "upload_type" "BomType" NOT NULL,
    "file_name" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "uploaded_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "owner" TEXT NOT NULL,
    "summary" TEXT,

    CONSTRAINT "upload_job_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "workspace_preference" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT,
    "scope" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "value" JSONB NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "workspace_preference_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "tenant_company_code_key" ON "tenant"("company_code");

-- CreateIndex
CREATE UNIQUE INDEX "product_family_tenant_id_code_key" ON "product_family"("tenant_id", "code");

-- CreateIndex
CREATE UNIQUE INDEX "product_release_tenant_id_model_release_version_variant_key" ON "product_release"("tenant_id", "model", "release_version", "variant");

-- CreateIndex
CREATE INDEX "product_maintenance_log_tenant_id_product_release_id_logged_idx" ON "product_maintenance_log"("tenant_id", "product_release_id", "logged_at");

-- CreateIndex
CREATE INDEX "product_timeline_event_tenant_id_product_release_id_event_a_idx" ON "product_timeline_event"("tenant_id", "product_release_id", "event_at");

-- CreateIndex
CREATE INDEX "bom_baseline_tenant_id_product_family_id_idx" ON "bom_baseline"("tenant_id", "product_family_id");

-- CreateIndex
CREATE UNIQUE INDEX "bom_baseline_release_bom_baseline_id_product_release_id_key" ON "bom_baseline_release"("bom_baseline_id", "product_release_id");

-- CreateIndex
CREATE INDEX "bom_baseline_component_tenant_id_bom_baseline_id_idx" ON "bom_baseline_component"("tenant_id", "bom_baseline_id");

-- CreateIndex
CREATE INDEX "bom_baseline_exception_tenant_id_bom_baseline_id_idx" ON "bom_baseline_exception"("tenant_id", "bom_baseline_id");

-- CreateIndex
CREATE INDEX "bom_scan_log_tenant_id_bom_baseline_id_scanned_at_idx" ON "bom_scan_log"("tenant_id", "bom_baseline_id", "scanned_at");

-- CreateIndex
CREATE INDEX "bom_document_tenant_id_document_kind_created_at_idx" ON "bom_document"("tenant_id", "document_kind", "created_at");

-- CreateIndex
CREATE INDEX "bom_document_scan_run_tenant_id_bom_document_id_requested_a_idx" ON "bom_document_scan_run"("tenant_id", "bom_document_id", "requested_at");

-- CreateIndex
CREATE UNIQUE INDEX "security_case_tenant_id_case_key_key" ON "security_case"("tenant_id", "case_key");

-- CreateIndex
CREATE UNIQUE INDEX "case_product_release_security_case_id_product_release_id_key" ON "case_product_release"("security_case_id", "product_release_id");

-- CreateIndex
CREATE UNIQUE INDEX "case_bom_baseline_security_case_id_bom_baseline_id_key" ON "case_bom_baseline"("security_case_id", "bom_baseline_id");

-- CreateIndex
CREATE INDEX "case_reference_tenant_id_security_case_id_idx" ON "case_reference"("tenant_id", "security_case_id");

-- CreateIndex
CREATE UNIQUE INDEX "case_cra_decision_security_case_id_key" ON "case_cra_decision"("security_case_id");

-- CreateIndex
CREATE INDEX "case_reporting_clock_tenant_id_security_case_id_clock_type_idx" ON "case_reporting_clock"("tenant_id", "security_case_id", "clock_type");

-- CreateIndex
CREATE UNIQUE INDEX "case_user_notification_security_case_id_key" ON "case_user_notification"("security_case_id");

-- CreateIndex
CREATE UNIQUE INDEX "case_public_advisory_security_case_id_key" ON "case_public_advisory"("security_case_id");

-- CreateIndex
CREATE INDEX "case_workflow_stage_tenant_id_security_case_id_sort_order_idx" ON "case_workflow_stage"("tenant_id", "security_case_id", "sort_order");

-- CreateIndex
CREATE INDEX "case_timeline_event_tenant_id_security_case_id_event_at_idx" ON "case_timeline_event"("tenant_id", "security_case_id", "event_at");

-- CreateIndex
CREATE INDEX "report_artifact_tenant_id_security_case_id_report_type_idx" ON "report_artifact"("tenant_id", "security_case_id", "report_type");

-- CreateIndex
CREATE INDEX "report_required_field_tenant_id_report_artifact_id_sort_ord_idx" ON "report_required_field"("tenant_id", "report_artifact_id", "sort_order");

-- CreateIndex
CREATE INDEX "report_narrative_block_tenant_id_report_artifact_id_sort_or_idx" ON "report_narrative_block"("tenant_id", "report_artifact_id", "sort_order");

-- CreateIndex
CREATE INDEX "report_timeline_event_tenant_id_report_artifact_id_event_at_idx" ON "report_timeline_event"("tenant_id", "report_artifact_id", "event_at");

-- CreateIndex
CREATE INDEX "evidence_item_tenant_id_security_case_id_updated_at_idx" ON "evidence_item"("tenant_id", "security_case_id", "updated_at");

-- CreateIndex
CREATE INDEX "submission_log_tenant_id_security_case_id_submitted_at_idx" ON "submission_log"("tenant_id", "security_case_id", "submitted_at");

-- CreateIndex
CREATE INDEX "upload_grouping_tenant_id_product_family_id_idx" ON "upload_grouping"("tenant_id", "product_family_id");

-- CreateIndex
CREATE UNIQUE INDEX "upload_grouping_release_upload_grouping_id_product_release__key" ON "upload_grouping_release"("upload_grouping_id", "product_release_id");

-- CreateIndex
CREATE INDEX "upload_product_list_tenant_id_label_idx" ON "upload_product_list"("tenant_id", "label");

-- CreateIndex
CREATE UNIQUE INDEX "upload_product_list_item_upload_product_list_id_product_rel_key" ON "upload_product_list_item"("upload_product_list_id", "product_release_id");

-- CreateIndex
CREATE UNIQUE INDEX "upload_product_list_grouping_upload_product_list_id_upload__key" ON "upload_product_list_grouping"("upload_product_list_id", "upload_grouping_id");

-- CreateIndex
CREATE INDEX "upload_job_tenant_id_uploaded_at_idx" ON "upload_job"("tenant_id", "uploaded_at");

-- CreateIndex
CREATE UNIQUE INDEX "workspace_preference_tenant_id_scope_key_key" ON "workspace_preference"("tenant_id", "scope", "key");

-- AddForeignKey
ALTER TABLE "product_family" ADD CONSTRAINT "product_family_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_release" ADD CONSTRAINT "product_release_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_release" ADD CONSTRAINT "product_release_product_family_id_fkey" FOREIGN KEY ("product_family_id") REFERENCES "product_family"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_maintenance_log" ADD CONSTRAINT "product_maintenance_log_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_maintenance_log" ADD CONSTRAINT "product_maintenance_log_product_release_id_fkey" FOREIGN KEY ("product_release_id") REFERENCES "product_release"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_timeline_event" ADD CONSTRAINT "product_timeline_event_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_timeline_event" ADD CONSTRAINT "product_timeline_event_product_release_id_fkey" FOREIGN KEY ("product_release_id") REFERENCES "product_release"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bom_baseline" ADD CONSTRAINT "bom_baseline_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bom_baseline" ADD CONSTRAINT "bom_baseline_product_family_id_fkey" FOREIGN KEY ("product_family_id") REFERENCES "product_family"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bom_baseline_release" ADD CONSTRAINT "bom_baseline_release_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bom_baseline_release" ADD CONSTRAINT "bom_baseline_release_bom_baseline_id_fkey" FOREIGN KEY ("bom_baseline_id") REFERENCES "bom_baseline"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bom_baseline_release" ADD CONSTRAINT "bom_baseline_release_product_release_id_fkey" FOREIGN KEY ("product_release_id") REFERENCES "product_release"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bom_baseline_component" ADD CONSTRAINT "bom_baseline_component_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bom_baseline_component" ADD CONSTRAINT "bom_baseline_component_bom_baseline_id_fkey" FOREIGN KEY ("bom_baseline_id") REFERENCES "bom_baseline"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bom_baseline_exception" ADD CONSTRAINT "bom_baseline_exception_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bom_baseline_exception" ADD CONSTRAINT "bom_baseline_exception_bom_baseline_id_fkey" FOREIGN KEY ("bom_baseline_id") REFERENCES "bom_baseline"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bom_scan_log" ADD CONSTRAINT "bom_scan_log_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bom_scan_log" ADD CONSTRAINT "bom_scan_log_bom_baseline_id_fkey" FOREIGN KEY ("bom_baseline_id") REFERENCES "bom_baseline"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bom_document" ADD CONSTRAINT "bom_document_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bom_document" ADD CONSTRAINT "bom_document_product_release_id_fkey" FOREIGN KEY ("product_release_id") REFERENCES "product_release"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bom_document" ADD CONSTRAINT "bom_document_bom_baseline_id_fkey" FOREIGN KEY ("bom_baseline_id") REFERENCES "bom_baseline"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bom_document_scan_run" ADD CONSTRAINT "bom_document_scan_run_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bom_document_scan_run" ADD CONSTRAINT "bom_document_scan_run_bom_document_id_fkey" FOREIGN KEY ("bom_document_id") REFERENCES "bom_document"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "security_case" ADD CONSTRAINT "security_case_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "security_case" ADD CONSTRAINT "security_case_product_family_id_fkey" FOREIGN KEY ("product_family_id") REFERENCES "product_family"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "case_product_release" ADD CONSTRAINT "case_product_release_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "case_product_release" ADD CONSTRAINT "case_product_release_security_case_id_fkey" FOREIGN KEY ("security_case_id") REFERENCES "security_case"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "case_product_release" ADD CONSTRAINT "case_product_release_product_release_id_fkey" FOREIGN KEY ("product_release_id") REFERENCES "product_release"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "case_bom_baseline" ADD CONSTRAINT "case_bom_baseline_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "case_bom_baseline" ADD CONSTRAINT "case_bom_baseline_security_case_id_fkey" FOREIGN KEY ("security_case_id") REFERENCES "security_case"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "case_bom_baseline" ADD CONSTRAINT "case_bom_baseline_bom_baseline_id_fkey" FOREIGN KEY ("bom_baseline_id") REFERENCES "bom_baseline"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "case_reference" ADD CONSTRAINT "case_reference_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "case_reference" ADD CONSTRAINT "case_reference_security_case_id_fkey" FOREIGN KEY ("security_case_id") REFERENCES "security_case"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "case_cra_decision" ADD CONSTRAINT "case_cra_decision_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "case_cra_decision" ADD CONSTRAINT "case_cra_decision_security_case_id_fkey" FOREIGN KEY ("security_case_id") REFERENCES "security_case"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "case_reporting_clock" ADD CONSTRAINT "case_reporting_clock_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "case_reporting_clock" ADD CONSTRAINT "case_reporting_clock_security_case_id_fkey" FOREIGN KEY ("security_case_id") REFERENCES "security_case"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "case_user_notification" ADD CONSTRAINT "case_user_notification_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "case_user_notification" ADD CONSTRAINT "case_user_notification_security_case_id_fkey" FOREIGN KEY ("security_case_id") REFERENCES "security_case"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "case_public_advisory" ADD CONSTRAINT "case_public_advisory_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "case_public_advisory" ADD CONSTRAINT "case_public_advisory_security_case_id_fkey" FOREIGN KEY ("security_case_id") REFERENCES "security_case"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "case_workflow_stage" ADD CONSTRAINT "case_workflow_stage_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "case_workflow_stage" ADD CONSTRAINT "case_workflow_stage_security_case_id_fkey" FOREIGN KEY ("security_case_id") REFERENCES "security_case"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "case_timeline_event" ADD CONSTRAINT "case_timeline_event_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "case_timeline_event" ADD CONSTRAINT "case_timeline_event_security_case_id_fkey" FOREIGN KEY ("security_case_id") REFERENCES "security_case"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "report_artifact" ADD CONSTRAINT "report_artifact_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "report_artifact" ADD CONSTRAINT "report_artifact_security_case_id_fkey" FOREIGN KEY ("security_case_id") REFERENCES "security_case"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "report_required_field" ADD CONSTRAINT "report_required_field_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "report_required_field" ADD CONSTRAINT "report_required_field_report_artifact_id_fkey" FOREIGN KEY ("report_artifact_id") REFERENCES "report_artifact"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "report_narrative_block" ADD CONSTRAINT "report_narrative_block_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "report_narrative_block" ADD CONSTRAINT "report_narrative_block_report_artifact_id_fkey" FOREIGN KEY ("report_artifact_id") REFERENCES "report_artifact"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "report_timeline_event" ADD CONSTRAINT "report_timeline_event_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "report_timeline_event" ADD CONSTRAINT "report_timeline_event_report_artifact_id_fkey" FOREIGN KEY ("report_artifact_id") REFERENCES "report_artifact"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "evidence_item" ADD CONSTRAINT "evidence_item_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "evidence_item" ADD CONSTRAINT "evidence_item_security_case_id_fkey" FOREIGN KEY ("security_case_id") REFERENCES "security_case"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "evidence_item" ADD CONSTRAINT "evidence_item_product_release_id_fkey" FOREIGN KEY ("product_release_id") REFERENCES "product_release"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "submission_log" ADD CONSTRAINT "submission_log_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "submission_log" ADD CONSTRAINT "submission_log_security_case_id_fkey" FOREIGN KEY ("security_case_id") REFERENCES "security_case"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "submission_log" ADD CONSTRAINT "submission_log_report_artifact_id_fkey" FOREIGN KEY ("report_artifact_id") REFERENCES "report_artifact"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "upload_grouping" ADD CONSTRAINT "upload_grouping_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "upload_grouping" ADD CONSTRAINT "upload_grouping_product_family_id_fkey" FOREIGN KEY ("product_family_id") REFERENCES "product_family"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "upload_grouping_release" ADD CONSTRAINT "upload_grouping_release_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "upload_grouping_release" ADD CONSTRAINT "upload_grouping_release_upload_grouping_id_fkey" FOREIGN KEY ("upload_grouping_id") REFERENCES "upload_grouping"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "upload_grouping_release" ADD CONSTRAINT "upload_grouping_release_product_release_id_fkey" FOREIGN KEY ("product_release_id") REFERENCES "product_release"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "upload_product_list" ADD CONSTRAINT "upload_product_list_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "upload_product_list_item" ADD CONSTRAINT "upload_product_list_item_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "upload_product_list_item" ADD CONSTRAINT "upload_product_list_item_upload_product_list_id_fkey" FOREIGN KEY ("upload_product_list_id") REFERENCES "upload_product_list"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "upload_product_list_item" ADD CONSTRAINT "upload_product_list_item_product_release_id_fkey" FOREIGN KEY ("product_release_id") REFERENCES "product_release"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "upload_product_list_grouping" ADD CONSTRAINT "upload_product_list_grouping_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "upload_product_list_grouping" ADD CONSTRAINT "upload_product_list_grouping_upload_product_list_id_fkey" FOREIGN KEY ("upload_product_list_id") REFERENCES "upload_product_list"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "upload_product_list_grouping" ADD CONSTRAINT "upload_product_list_grouping_upload_grouping_id_fkey" FOREIGN KEY ("upload_grouping_id") REFERENCES "upload_grouping"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "upload_job" ADD CONSTRAINT "upload_job_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "upload_job" ADD CONSTRAINT "upload_job_upload_product_list_id_fkey" FOREIGN KEY ("upload_product_list_id") REFERENCES "upload_product_list"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "upload_job" ADD CONSTRAINT "upload_job_upload_grouping_id_fkey" FOREIGN KEY ("upload_grouping_id") REFERENCES "upload_grouping"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workspace_preference" ADD CONSTRAINT "workspace_preference_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

