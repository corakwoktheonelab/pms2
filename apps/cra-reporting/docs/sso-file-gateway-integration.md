# CRA Reporting × SSO Shared File Service Integration (Design First)

Status: `DESIGN`  
Target release slice: `v0.86.x follow-up`

## 1) Objective

CRA microservice must upload/read BOM files through SSO shared file service only.

- CRA should not hold MinIO credentials.
- CRA should not call MinIO SDK directly.
- SSO remains the only storage gateway.

## 2) Current vs Target

Current:

- CRA data-service `StorageService` creates presigned URL directly with `MINIO_*` env.
- CRA data-service reads object content directly (`head/get/sha256`).

Target:

- CRA BFF calls SSO file service APIs.
- Browser still uploads to presigned URL, but presign is issued by SSO.
- CRA tenant DB stores business metadata + `fileAssetId` reference.
- CRA data-service reads BOM content via SSO stream/download API, not MinIO SDK.

## 3) Integration Architecture

```text
PLM Wizard (frontend)
  -> CRA BFF /api/bom/uploads/init
  -> CRA BFF -> SSO /api/os/files/v1/uploads/init
  <- uploadUrl + assetId
  -> Browser PUT file to presigned URL
  -> CRA BFF /api/bom/uploads/{sessionId}/complete
  -> CRA BFF -> SSO complete + verify
  -> CRA data-service persists BOM doc row (tenant DB) with fileAssetId
```

## 4) CRA-side API Shape (recommended)

Keep CRA frontend stable; only backend wiring changes.

### A) Init upload

`POST /api/bom/documents/init-upload`

- Frontend sends normal form payload.
- BFF calls SSO upload-init.
- Response still returns `upload.url/method/headers`, plus `fileAssetId`.

### B) Complete upload

`POST /api/bom/documents/:id/complete-upload`

- BFF calls SSO complete.
- BFF forwards verified metadata to data-service.

### C) Read content for scan

`GET /api/bom/documents/:id/content`

- data-service resolves `fileAssetId`.
- data-service calls SSO `asset stream/download` endpoint.
- Returns parsed BOM content to integration scanner pipeline.

## 5) Data Model Mapping (Tenant DB)

For `bom_document` in CRA tenant DB:

- Keep existing business columns.
- Add or repurpose reference fields:
  - `file_asset_id` (string, indexed)
  - `storage_provider` (`SSO_FILE_GATEWAY` | `LEGACY_DIRECT`)
  - `upload_session_id` (optional for traceability)
- Keep legacy `bucket_name/object_key` temporarily for backward compatibility and migration window.

## 6) Service Contracts Between CRA and SSO

BFF -> SSO required headers:

- `Authorization: Bearer <CRA service session token>`
- `x-service-key: cra-reporting`
- `x-company-code: <effective tenant>`
- `x-trace-id: <request trace>`

SSO must enforce:

- service key is active
- company scope and actor claims are valid
- access restricted to own tenant assets

## 7) CRA Code Refactor Checklist

### Backend (BFF)

- Add `SsoFileGatewayClientService`.
- Replace `initBomUpload` and `completeBomUpload` storage path with SSO calls.
- Add feature flag:
  - `CRA_FILE_GATEWAY_MODE=sso|legacy`
  - default `sso` once stabilized.

### Data-service

- Remove direct `StorageService` dependency from BOM upload path.
- Keep metadata validation logic (mime/size/format/checksum) at business layer.
- Fetch BOM content through SSO gateway client for scan/read use-cases.

### Frontend

- No major UX rewrite needed.
- Ensure upload UI can show SSO validation errors clearly (size/type/checksum/expired-session).

## 8) Migration Plan

1. Introduce SSO file gateway integration behind flag (`legacy` default).
2. Enable `sso` mode in UAT for one tenant (`ONE`) and run upload + scan regression.
3. Backfill old records with `storage_provider=LEGACY_DIRECT`.
4. Switch all tenants to `sso` mode.
5. Remove MinIO secrets from CRA runtime env and compose files.

## 9) Security Notes

- Rotate exposed storage secrets before production rollout.
- Never put raw access key/secret in CRA repo docs or frontend payload.
- Enforce per-tenant key prefix policy at SSO gateway level.

## 10) Definition of Done

- PLM can upload SBOM/HBOM in CRA wizard without CRA direct MinIO config.
- PSIRT scan flow can read BOM content via SSO path.
- Existing avatar/wallpaper upload remains functional.
- CRA `.env` no longer requires `MINIO_ACCESS_KEY` / `MINIO_SECRET_KEY`.

