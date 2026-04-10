DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_type
    WHERE typname = 'BomDocumentUploadStatus'
  ) THEN
    CREATE TYPE "BomDocumentUploadStatus" AS ENUM ('PENDING_UPLOAD', 'UPLOADED', 'FAILED');
  END IF;
END
$$;

-- AlterTable
ALTER TABLE "bom_document"
ADD COLUMN IF NOT EXISTS "original_file_name" TEXT,
ADD COLUMN IF NOT EXISTS "mime_type" TEXT,
ADD COLUMN IF NOT EXISTS "bucket_name" TEXT,
ADD COLUMN IF NOT EXISTS "object_key" TEXT,
ADD COLUMN IF NOT EXISTS "etag" TEXT,
ADD COLUMN IF NOT EXISTS "upload_status" "BomDocumentUploadStatus" NOT NULL DEFAULT 'UPLOADED',
ADD COLUMN IF NOT EXISTS "uploaded_at" TIMESTAMPTZ;

-- CreateIndex
CREATE INDEX IF NOT EXISTS "bom_document_tenant_id_upload_status_created_at_idx"
ON "bom_document"("tenant_id", "upload_status", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "bom_document_bucket_name_object_key_key"
ON "bom_document"("bucket_name", "object_key");
