# CRA Reporting Next Work Items

Last updated: 2026-04-08

## Priority 0: CRA adopt the new SSO shared file gateway

- Completed: Replace CRA direct MinIO upload init flow with BFF -> SSO shared file API.
- Completed: Replace CRA upload complete flow with SSO completion + verification callback.
- Completed: Add tenant DB mapping fields for `fileAssetId`, `storageProvider`, and optional `uploadSessionId`.
- Completed: Replace CRA object-content reads with SSO asset content/download endpoint before scanner handoff.
- Remove direct MinIO secret dependency from CRA runtime after UAT cutover.
- Add CRA frontend upload wizard and management screens on top of the new gateway-backed upload API.
- Add delete / supersede / replacement flows so BOM lifecycle is fully manageable without direct storage access.
- Add stricter service-to-service hardening for SSO shared file access and central audit review.

## Priority 1: SBOM / HBOM upload interface and management

- Create a dedicated upload wizard for SBOM and HBOM.
- Support binding each upload to tenant product family / release.
- Keep upload history with timestamp, uploader, source, and parse status.
- Provide basic management actions: view metadata, replace file, and mark superseded.

## Priority 2: Immediate SBOM / HBOM scan mechanism

- Add one-click “scan now” action from BOM operations.
- Build scan queue state (`queued`, `running`, `failed`, `completed`) and visible progress.
- Save scan result summary and evidence link for CRA case correlation.
- Connect positive scan findings to PSIRT intake entry creation path.
