-- AlterTable
ALTER TABLE "bom_document"
ADD COLUMN IF NOT EXISTS "storage_provider" TEXT NOT NULL DEFAULT 'LEGACY_DIRECT',
ADD COLUMN IF NOT EXISTS "file_asset_id" TEXT,
ADD COLUMN IF NOT EXISTS "upload_session_id" TEXT;

UPDATE "bom_document"
SET "storage_provider" = 'LEGACY_DIRECT'
WHERE "storage_provider" IS NULL;

-- CreateIndex
CREATE INDEX IF NOT EXISTS "bom_document_tenant_id_storage_provider_upload_status_created_at_idx"
ON "bom_document"("tenant_id", "storage_provider", "upload_status", "created_at");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "bom_document_tenant_id_file_asset_id_idx"
ON "bom_document"("tenant_id", "file_asset_id");
