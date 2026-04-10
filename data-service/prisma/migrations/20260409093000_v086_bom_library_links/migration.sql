-- AlterTable
ALTER TABLE "bom_document"
ADD COLUMN IF NOT EXISTS "bom_number" TEXT,
ADD COLUMN IF NOT EXISTS "logical_bom_key" TEXT,
ADD COLUMN IF NOT EXISTS "version_label" TEXT,
ADD COLUMN IF NOT EXISTS "is_current_version" BOOLEAN NOT NULL DEFAULT true;

-- CreateTable
CREATE TABLE IF NOT EXISTS "bom_document_version" (
  "id" TEXT NOT NULL,
  "tenant_id" TEXT NOT NULL,
  "bom_document_id" TEXT NOT NULL,
  "version_order" INTEGER NOT NULL DEFAULT 1,
  "version_label" TEXT,
  "storage_provider" TEXT,
  "file_asset_id" TEXT,
  "upload_session_id" TEXT,
  "bucket_name" TEXT,
  "object_key" TEXT,
  "file_name" TEXT,
  "original_file_name" TEXT,
  "mime_type" TEXT,
  "content_type" TEXT,
  "document_format" TEXT,
  "size_bytes" INTEGER,
  "checksum_sha256" TEXT,
  "etag" TEXT,
  "external_reference" TEXT,
  "scanner_status" TEXT,
  "scanner_summary" TEXT,
  "uploaded_at" TIMESTAMPTZ,
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "bom_document_version_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "bom_document_product_link" (
  "id" TEXT NOT NULL,
  "tenant_id" TEXT NOT NULL,
  "bom_document_id" TEXT NOT NULL,
  "product_release_id" TEXT NOT NULL,
  "linkage_role" TEXT,
  "linkage_source" TEXT,
  "linkage_status" TEXT NOT NULL DEFAULT 'ACTIVE',
  "linked_by_user_id" TEXT,
  "linked_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "unlinked_at" TIMESTAMPTZ,
  "notes" TEXT,
  CONSTRAINT "bom_document_product_link_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "bom_finding_impact_snapshot" (
  "id" TEXT NOT NULL,
  "tenant_id" TEXT NOT NULL,
  "bom_document_id" TEXT NOT NULL,
  "product_release_id" TEXT NOT NULL,
  "bom_document_scan_run_id" TEXT,
  "security_case_id" TEXT,
  "snapshot_type" TEXT NOT NULL DEFAULT 'SCAN_FINDING',
  "source_reference" TEXT,
  "snapshot_payload" JSONB,
  "captured_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "bom_finding_impact_snapshot_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "bom_document_tenant_id_document_kind_bom_number_idx"
ON "bom_document"("tenant_id", "document_kind", "bom_number");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "bom_document_tenant_id_logical_bom_key_is_current_version_idx"
ON "bom_document"("tenant_id", "logical_bom_key", "is_current_version");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "bom_document_tenant_id_product_release_id_document_kind_is_current_version_idx"
ON "bom_document"("tenant_id", "product_release_id", "document_kind", "is_current_version");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "bom_document_tenant_id_bom_number_version_label_idx"
ON "bom_document"("tenant_id", "document_kind", "bom_number", "version_label");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "bom_document_version_tenant_id_bom_document_id_version_order_idx"
ON "bom_document_version"("tenant_id", "bom_document_id", "version_order");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "bom_document_product_link_tenant_id_product_release_id_linkage_status_idx"
ON "bom_document_product_link"("tenant_id", "product_release_id", "linkage_status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "bom_document_product_link_tenant_id_bom_document_id_linkage_status_idx"
ON "bom_document_product_link"("tenant_id", "bom_document_id", "linkage_status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "bom_finding_impact_snapshot_tenant_id_bom_document_id_captured_at_idx"
ON "bom_finding_impact_snapshot"("tenant_id", "bom_document_id", "captured_at");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "bom_finding_impact_snapshot_tenant_id_security_case_id_captured_at_idx"
ON "bom_finding_impact_snapshot"("tenant_id", "security_case_id", "captured_at");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "bom_finding_impact_snapshot_tenant_id_bom_document_scan_run_id_captured_at_idx"
ON "bom_finding_impact_snapshot"("tenant_id", "bom_document_scan_run_id", "captured_at");

-- CreateUniqueIndex
CREATE UNIQUE INDEX IF NOT EXISTS "bom_document_version_bom_document_id_version_order_key"
ON "bom_document_version"("bom_document_id", "version_order");

-- CreateUniqueIndex
CREATE UNIQUE INDEX IF NOT EXISTS "bom_document_product_link_bom_document_id_product_release_id_key"
ON "bom_document_product_link"("bom_document_id", "product_release_id");

-- AddForeignKey
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'bom_document_version_tenant_id_fkey'
  ) THEN
    ALTER TABLE "bom_document_version"
    ADD CONSTRAINT "bom_document_version_tenant_id_fkey"
    FOREIGN KEY ("tenant_id") REFERENCES "tenant"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

-- AddForeignKey
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'bom_document_version_bom_document_id_fkey'
  ) THEN
    ALTER TABLE "bom_document_version"
    ADD CONSTRAINT "bom_document_version_bom_document_id_fkey"
    FOREIGN KEY ("bom_document_id") REFERENCES "bom_document"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

-- AddForeignKey
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'bom_document_product_link_tenant_id_fkey'
  ) THEN
    ALTER TABLE "bom_document_product_link"
    ADD CONSTRAINT "bom_document_product_link_tenant_id_fkey"
    FOREIGN KEY ("tenant_id") REFERENCES "tenant"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

-- AddForeignKey
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'bom_document_product_link_bom_document_id_fkey'
  ) THEN
    ALTER TABLE "bom_document_product_link"
    ADD CONSTRAINT "bom_document_product_link_bom_document_id_fkey"
    FOREIGN KEY ("bom_document_id") REFERENCES "bom_document"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

-- AddForeignKey
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'bom_document_product_link_product_release_id_fkey'
  ) THEN
    ALTER TABLE "bom_document_product_link"
    ADD CONSTRAINT "bom_document_product_link_product_release_id_fkey"
    FOREIGN KEY ("product_release_id") REFERENCES "product_release"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

-- AddForeignKey
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'bom_finding_impact_snapshot_tenant_id_fkey'
  ) THEN
    ALTER TABLE "bom_finding_impact_snapshot"
    ADD CONSTRAINT "bom_finding_impact_snapshot_tenant_id_fkey"
    FOREIGN KEY ("tenant_id") REFERENCES "tenant"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

-- AddForeignKey
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'bom_finding_impact_snapshot_bom_document_id_fkey'
  ) THEN
    ALTER TABLE "bom_finding_impact_snapshot"
    ADD CONSTRAINT "bom_finding_impact_snapshot_bom_document_id_fkey"
    FOREIGN KEY ("bom_document_id") REFERENCES "bom_document"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

-- AddForeignKey
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'bom_finding_impact_snapshot_product_release_id_fkey'
  ) THEN
    ALTER TABLE "bom_finding_impact_snapshot"
    ADD CONSTRAINT "bom_finding_impact_snapshot_product_release_id_fkey"
    FOREIGN KEY ("product_release_id") REFERENCES "product_release"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

-- AddForeignKey
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'bom_finding_impact_snapshot_bom_document_scan_run_id_fkey'
  ) THEN
    ALTER TABLE "bom_finding_impact_snapshot"
    ADD CONSTRAINT "bom_finding_impact_snapshot_bom_document_scan_run_id_fkey"
    FOREIGN KEY ("bom_document_scan_run_id") REFERENCES "bom_document_scan_run"("id")
    ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;

-- AddForeignKey
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'bom_finding_impact_snapshot_security_case_id_fkey'
  ) THEN
    ALTER TABLE "bom_finding_impact_snapshot"
    ADD CONSTRAINT "bom_finding_impact_snapshot_security_case_id_fkey"
    FOREIGN KEY ("security_case_id") REFERENCES "security_case"("id")
    ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;
