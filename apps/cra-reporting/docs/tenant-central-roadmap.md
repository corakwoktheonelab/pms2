# CRA Reporting Tenant / Central Roadmap

## Target Operating Model

CRA Reporting should run with a strict split:

- Central DB
  - login identity
  - SSO session exchange
  - CRA user-to-tenant access mapping
  - tenant routing metadata
- Tenant DB
  - products
  - BOM documents and baselines
  - security cases
  - reporting clocks and report artifacts
  - evidence items and retained receipts
  - workflow drafts and workspace preferences

Central admin is not a primary CRA operator. The main production path should be tenant users and tenant admins inside their own workspace.

## What Is Already In Place

- CRA login stays central through THE ONE SSO bootstrap.
- CRA backend resolves the effective tenant scope before calling the data service.
- Products and BOM documents already read from the tenant DB.
- Frontend live mode now restores the original workspace shell and reads real tenant-backed product and BOM data.

## Central DB Scope

Keep only cross-tenant access and identity here:

- `central_user`
- `login_history`
- `cra_user_tenant_access`
- tenant DB endpoint / routing metadata
- CRA service installation metadata if needed by the OS shell

Do not store CRA operational records here:

- no product release catalog
- no BOM uploads
- no case handling
- no reporting drafts
- no evidence packs

## Tenant DB Scope

Everything manufacturer-specific belongs in the tenant DB:

- `product_family`
- `product_release`
- `product_maintenance_log`
- `product_timeline_event`
- `bom_document`
- `bom_baseline`
- `bom_baseline_release`
- `scan_run`
- `security_case`
- `case_reporting_clock`
- `report_artifact`
- `evidence_item`
- `submission_log`
- `workspace_preference`

This keeps tenant data portable, isolated, and aligned with how the CRA team actually works.

## Frontend Delivery Phases

### Phase 1

Restore the demo UI layout, but feed it from tenant-backed APIs.

- keep the original workspace shell
- keep Today / Products / Reporting / BOM / Audit / Lifecycle navigation
- use real `/api/products`
- use real `/api/bom/documents`
- show production empty states where reporting/evidence data is not ready yet

### Phase 2

Backfill the reporting and audit views with tenant-backed case data.

- add `/api/cases`
- add `/api/reporting/obligations`
- add `/api/reports`
- add `/api/evidence`
- add `/api/submissions`
- replace static `CASE_RECORDS`, `REPORT_RECORDS`, `EVIDENCE_RECORDS`, and `SUBMISSION_LOGS`

### Phase 3

Turn UI actions into real mutations.

- create product / release
- create BOM upload job
- persist baseline publish state
- open and update security cases
- draft report artifacts
- attach evidence and retained receipts

### Phase 4

Refine tenant-only operating flow.

- central admin hidden from CRA launch entry
- tenant role-specific workspace scopes
- per-tenant workspace preferences
- audit logging for create/update actions

## Backend Delivery Phases

### Phase A

Stabilize the current tenant-routing foundation.

- central access mapping stays authoritative
- effective company code resolved in BFF
- data service only touches tenant DB for tenant business data

### Phase B

Expose missing tenant query APIs.

- cases list + detail
- reporting obligation summary
- evidence readiness summary
- receipts and submission history

### Phase C

Expose mutation APIs.

- product onboarding
- release change registration
- BOM upload + publish
- case promotion
- report draft updates
- evidence attachment

## Exit Criteria For “Production, Not Demo”

The CRA service should count as production-ready when:

- tenant users see the original CRA workspace design after login
- product and BOM screens read live tenant data
- reporting and audit screens read tenant-backed persistent records
- central DB holds access and routing only
- tenant DB holds manufacturer-specific operational data
- central admin is not part of the normal CRA operating path
