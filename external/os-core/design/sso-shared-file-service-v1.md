# SSO Shared File Service v1 (Design Spec)

Status: `DESIGN`  
Owner: `OS SSO backend`  
Consumers: `CRA Reporting` first, then other microservices

## 1) Goal

Turn existing SSO file upload capability (currently avatar/wallpaper) into a reusable SSO-native shared service so microservices do **not** connect object storage directly.

## 2) Existing Reusable Base

Already implemented in SSO backend:

- `src/central/core/os-file-upload/controllers/os-file-upload.controller.ts`
- `src/central/core/os-file-upload/services/s3.service.ts`
- `src/central/core/os-file-upload/os-file-upload.module.ts`

Current behavior is user-profile oriented (`avatar`, `wallpaper`) but the storage client and auth guards are reusable.

## 3) Target Architecture

```text
CRA Frontend -> CRA Backend(BFF) -> SSO Shared File Service -> MinIO/S3
                                -> CRA Data Service (tenant metadata only)
```

Rules:

- CRA service does not keep MinIO credentials.
- CRA service does not call MinIO SDK directly.
- SSO service is the only object-storage gateway.
- Tenant business metadata remains in tenant DB (CRA side).
- SSO central DB stores only technical file-asset registry metadata.

## 4) Auth Model

Support two modes in SSO shared file API:

1. `Interactive user mode` (existing `JwtAuthGuard`)  
   - Used by avatar/wallpaper.

2. `Service delegated mode` (new guard)  
   - Accept CRA service session token (`typ=srv/cra_service_session` style), validated with shared JWT secret and service key.
   - Required claims: `sub`, `email`, `companyCode`, `aud/serviceKey`.
   - SSO maps claims to effective actor and logs `serviceKey + user`.

## 5) API Contract (SSO Side)

Base path proposal: `/api/os/files/v1`

### `POST /uploads/init`

Purpose: create upload session + return presigned PUT URL.

Input (example):

```json
{
  "serviceKey": "cra-reporting",
  "resourceType": "bom-document",
  "documentKind": "SBOM",
  "fileName": "nx500-sbom.json",
  "mimeType": "application/json",
  "sizeBytes": 183244,
  "checksumSha256": "optional-hex",
  "companyCode": "ONE",
  "metadata": {
    "productReleaseId": "uuid",
    "bomBaselineId": "uuid"
  }
}
```

Output (example):

```json
{
  "uploadSessionId": "upl_...",
  "assetId": "ast_...",
  "bucketName": "cra-data",
  "objectKey": "tenant/ONE/cra-reporting/bom-document/2026/04/ast...-nx500-sbom.json",
  "uploadUrl": "https://...presigned...",
  "method": "PUT",
  "headers": {
    "Content-Type": "application/json"
  },
  "expiresAt": "2026-04-08T12:30:00.000Z",
  "expiresInSeconds": 900
}
```

### `POST /uploads/:uploadSessionId/complete`

Purpose: verify uploaded object (size/checksum/content-type), mark asset active.

Output includes `assetId`, resolved metadata, and availability status.

### `GET /assets/:assetId/download-url`

Purpose: issue short-lived download URL for approved reader.

### `GET /assets/:assetId/stream`

Purpose: optional service-to-service stream endpoint (for scanner/batch jobs, avoids large payload in CRA DB).

### `DELETE /assets/:assetId`

Purpose: soft-delete + retention policy hook (physical delete async).

## 6) SSO Data Model (Central Technical Registry)

Suggested tables:

- `service_file_asset`
  - `id`, `asset_id`, `service_key`, `company_code`
  - `owner_user_id`, `owner_email`
  - `bucket_name`, `object_key`
  - `mime_type`, `size_bytes`, `checksum_sha256`
  - `resource_type`, `status`, `metadata_json`
  - `created_at`, `updated_at`, `deleted_at`
- `service_file_upload_session`
  - `id`, `asset_id`, `expires_at`, `completed_at`, `status`
  - `request_payload_json`, `validation_error`

Note: this is technical storage registry only, not business-domain case/product records.

## 7) Refactor Plan for Existing Avatar/Wallpaper

Keep old endpoints stable, but internally route to shared service:

- `POST /api/os/files/avatar` -> calls shared `init + complete` flow with `resourceType=avatar`
- `POST /api/os/files/wallpaper` -> same with `resourceType=wallpaper`

This avoids breaking current UI while converting architecture.

## 8) Security Controls (Mandatory)

- Strict MIME allow-list + extension normalization.
- Max size per resource type (`avatar`, `wallpaper`, `sbom`, `hbom`).
- Checksum verification on complete.
- ServiceKey whitelist from OS registry.
- Object key prefix isolation by `companyCode/serviceKey`.
- Audit log for init/complete/download/delete (actor + serviceKey + IP + traceId).
- Per-request trace ID propagation.

## 9) Rollout Phases

1. Introduce new shared endpoints in SSO (`v1`), keep old avatar/wallpaper API.
2. CRA integrates via SSO file API with feature flag.
3. Disable CRA direct MinIO path.
4. Remove MinIO secrets from CRA runtime.

## 10) Environment Ownership

Object storage config stays in SSO backend env:

- `MINIO_ENDPOINT`
- `MINIO_PORT`
- `MINIO_USE_SSL`
- `MINIO_REGION`
- `MINIO_ACCESS_KEY`
- `MINIO_SECRET_KEY`
- `MINIO_BUCKET`

Consumer services (CRA) must not require the access key/secret once migrated.

