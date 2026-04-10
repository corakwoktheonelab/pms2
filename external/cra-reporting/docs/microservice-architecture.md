# CRA Reporting Microservice Design

## Goal

Build CRA Reporting as a three-layer service:

1. Database layer
2. Layer 1 backend: data service, owns database access and canonical CRUD APIs
3. Layer 2 backend: orchestration/BFF service, owns session, role scoping, computation, and frontend-facing APIs

This design fits the current repo well because the existing backend already behaves like a frontend-facing gateway for SSO session bootstrap.

## Recommended Target Shape

```text
Frontend
  |
  v
Layer 2 Backend (BFF / Orchestrator)
  - SSO ticket exchange
  - session context
  - tenant + role scoping
  - dashboard aggregation
  - derived calculations
  - workflow orchestration
  |
  v
Layer 1 Backend (Data Service)
  - Prisma / SQL ownership
  - migrations
  - canonical business entities
  - internal CRUD / query APIs
  |
  v
PostgreSQL
```

## Responsibility Split

### Database

- Stores canonical CRA business data
- No frontend logic
- No role switching logic
- No SSO logic

### Layer 1 Backend: Data Service

This service should be the only service that talks directly to PostgreSQL.

Owns:

- Prisma schema and migrations
- data validation at persistence boundary
- canonical domain APIs
- transactional updates
- audit fields and lifecycle timestamps
- stable internal entity contracts

Does not own:

- SSO ticket exchange
- frontend session cookie
- UI-specific dashboard formatting
- cross-entity computed widgets
- frontend-specific filtering rules

### Layer 2 Backend: Orchestration / BFF

This should remain the service the frontend calls.

Owns:

- `/api/auth/exchange`
- `/api/session/context`
- role and tenant extraction from JWT/session
- data-service client
- derived calculations such as:
  - reporting obligations
  - product portfolio health
  - today dashboard
  - BOM attention states
  - audit readiness summaries
- workflow entry points for frontend
- response shaping for UI

Does not own:

- direct DB access
- Prisma schema
- table migrations
- canonical raw entity storage

## Current Repo Mapping

### Current State

- `frontend/`: UI and session bootstrap
- `backend/`: SSO session backend, currently also holds Prisma
- `backend/prisma/schema.prisma`: only a starter table

### Recommended Refactor

Use this repo structure:

```text
frontend/
backend-bff/        # rename current backend to this over time
backend-data/       # new data service
docs/
```

If you want the smallest change first, do this instead:

```text
frontend/
backend/            # keep as Layer 2 BFF for now
data-service/       # add new Layer 1 backend
docs/
```

This second option is the lowest-risk migration because it keeps the current frontend proxy and session flow unchanged.

## Canonical Domain Model

The current frontend mock data shows that the real core is not "pages", but these domain entities:

- tenant
- product family
- product release
- BOM baseline
- baseline-to-release relation
- security case
- case-to-product relation
- case-to-baseline relation
- CRA decision
- reporting clock
- affected-user notification track
- public advisory track
- report artifact
- evidence item
- submission log / receipt
- upload grouping
- upload product list
- upload job
- timeline event / maintenance log
- workspace preference

## Recommended Tables

Every business table should include a `tenant_id`.

### Core Product Tables

#### `tenant`

- `id`
- `company_code`
- `name`
- `status`
- `created_at`
- `updated_at`

#### `product_family`

- `id`
- `tenant_id`
- `code`
- `name`
- `category`
- `owner_team`
- `created_at`
- `updated_at`

#### `product_release`

This matches the current `ProductRecord` much better than a generic `product` table.

- `id`
- `tenant_id`
- `product_family_id`
- `model`
- `variant`
- `release_version`
- `support_status`
- `region`
- `owner_team`
- `customer_deployments_count` or `customer_deployments_text`
- `exposure_summary`
- `evidence_readiness_percent`
- `notes`
- `created_at`
- `updated_at`

#### `product_maintenance_log`

- `id`
- `tenant_id`
- `product_release_id`
- `logged_at`
- `log_type`
- `title`
- `detail`
- `owner`
- `tone`

#### `product_timeline_event`

- `id`
- `tenant_id`
- `product_release_id`
- `event_at`
- `title`
- `detail`
- `tone`

### BOM Tables

#### `bom_baseline`

- `id`
- `tenant_id`
- `baseline_type` (`SBOM`, `HBOM`)
- `name`
- `product_family_id`
- `status`
- `mapping_quality`
- `coverage_summary`
- `last_upload_at`
- `last_scan_at`
- `owner_team`
- `notes`
- `created_at`
- `updated_at`

#### `bom_baseline_release`

Many-to-many between baseline and product release.

- `id`
- `tenant_id`
- `bom_baseline_id`
- `product_release_id`

#### `bom_baseline_component`

- `id`
- `tenant_id`
- `bom_baseline_id`
- `component_name`
- `component_version`
- `component_type`

#### `bom_baseline_exception`

- `id`
- `tenant_id`
- `bom_baseline_id`
- `exception_type`
- `summary`
- `status`
- `owner`
- `opened_at`
- `closed_at`

#### `bom_scan_log`

- `id`
- `tenant_id`
- `bom_baseline_id`
- `scanned_at`
- `status`
- `summary`
- `tone`

### Case / CRA Tables

#### `security_case`

- `id`
- `tenant_id`
- `case_key`
- `vulnerability_id`
- `severity`
- `status`
- `reportability_status`
- `awareness_at`
- `awareness_locked_at`
- `triage_at`
- `next_statutory_deadline_text`
- `owner_team`
- `product_family_id`
- `case_type`
- `discovery_source`
- `exploitability_summary`
- `customer_impact_summary`
- `mitigation_plan`
- `workaround`
- `communication_status`
- `authority_status`
- `evidence_status`
- `next_action`
- `next_due_at`
- `created_at`
- `updated_at`

#### `case_product_release`

- `id`
- `tenant_id`
- `security_case_id`
- `product_release_id`

#### `case_bom_baseline`

- `id`
- `tenant_id`
- `security_case_id`
- `bom_baseline_id`

#### `case_reference`

- `id`
- `tenant_id`
- `security_case_id`
- `reference_text`
- `reference_url`

#### `case_cra_decision`

One-to-one with `security_case`.

- `id`
- `tenant_id`
- `security_case_id`
- `classification`
- `reportable`
- `rationale`
- `evidence`
- `approved_by`
- `decided_at`
- `awareness_locked_at`

#### `case_reporting_clock`

Use this instead of a UI-only `LegalClock` concept.

- `id`
- `tenant_id`
- `security_case_id`
- `clock_type` (`24H_EARLY_WARNING`, `72H_NOTIFICATION`, `FINAL_REPORT`)
- `state`
- `owner`
- `due_at`
- `completed_at`
- `detail`

#### `case_user_notification`

- `id`
- `tenant_id`
- `security_case_id`
- `state`
- `owner`
- `target`
- `channel`
- `due_at`
- `completed_at`
- `approved_by`
- `detail`

#### `case_public_advisory`

- `id`
- `tenant_id`
- `security_case_id`
- `state`
- `owner`
- `audience`
- `channel`
- `target_release`
- `published_at`
- `rollout_status`
- `detail`

#### `case_workflow_stage`

- `id`
- `tenant_id`
- `security_case_id`
- `stage_key`
- `label`
- `state`
- `owner`
- `detail`
- `due_text`
- `completed_at`
- `evidence`
- `sort_order`

#### `case_timeline_event`

- `id`
- `tenant_id`
- `security_case_id`
- `event_at`
- `title`
- `detail`
- `tone`

### Reporting Tables

#### `report_artifact`

- `id`
- `tenant_id`
- `security_case_id`
- `report_type` (`24H_EARLY_WARNING`, `72H_NOTIFICATION`, `FINAL_REPORT`, `USER_NOTIFICATION_DRAFT`)
- `status`
- `deadline_text`
- `deadline_at`
- `authority_scope`
- `owner`
- `package_readiness`
- `summary`
- `submitted_at`
- `created_at`
- `updated_at`

#### `report_required_field`

- `id`
- `tenant_id`
- `report_artifact_id`
- `label`
- `required`
- `sort_order`

#### `report_narrative_block`

- `id`
- `tenant_id`
- `report_artifact_id`
- `title`
- `body`
- `sort_order`

#### `report_timeline_event`

- `id`
- `tenant_id`
- `report_artifact_id`
- `event_at`
- `title`
- `detail`
- `tone`

#### `submission_log`

- `id`
- `tenant_id`
- `security_case_id`
- `report_artifact_id`
- `artefact_type`
- `destination`
- `submitted_at`
- `acknowledged_at`
- `receipt_id`
- `status`
- `owner`
- `notes`

### Evidence Tables

#### `evidence_item`

- `id`
- `tenant_id`
- `security_case_id`
- `product_release_id`
- `title`
- `evidence_type`
- `status`
- `owner`
- `updated_at`
- `source`
- `summary`

### Upload / Intake Tables

#### `upload_grouping`

- `id`
- `tenant_id`
- `product_family_id`
- `category`
- `owner`
- `note`

#### `upload_grouping_release`

- `id`
- `tenant_id`
- `upload_grouping_id`
- `product_release_id`

#### `upload_product_list`

- `id`
- `tenant_id`
- `label`
- `owner`
- `summary`

#### `upload_product_list_item`

- `id`
- `tenant_id`
- `upload_product_list_id`
- `product_release_id`

#### `upload_product_list_grouping`

- `id`
- `tenant_id`
- `upload_product_list_id`
- `upload_grouping_id`

#### `upload_job`

- `id`
- `tenant_id`
- `upload_type`
- `file_name`
- `upload_product_list_id`
- `upload_grouping_id`
- `status`
- `uploaded_at`
- `owner`
- `summary`

### Preferences

#### `workspace_preference`

Keep the existing idea, but make it clearly a UI or workflow preference table.

- `id`
- `tenant_id`
- `scope`
- `key`
- `value`
- `created_at`
- `updated_at`

## API Boundary Design

## Layer 1 Data Service API

These are internal-only APIs. They should be protected by service-to-service auth and never called by the browser.

### Products

- `GET /internal/v1/product-releases`
- `GET /internal/v1/product-releases/:id`
- `POST /internal/v1/product-releases`
- `PATCH /internal/v1/product-releases/:id`

### Baselines

- `GET /internal/v1/baselines`
- `GET /internal/v1/baselines/:id`
- `POST /internal/v1/baselines`
- `PATCH /internal/v1/baselines/:id`
- `POST /internal/v1/baselines/:id/releases`
- `GET /internal/v1/baselines/:id/scan-logs`

### Cases

- `GET /internal/v1/cases`
- `GET /internal/v1/cases/:id`
- `POST /internal/v1/cases`
- `PATCH /internal/v1/cases/:id`
- `GET /internal/v1/cases/:id/clocks`
- `GET /internal/v1/cases/:id/decision`
- `GET /internal/v1/cases/:id/evidence`

### Reports

- `GET /internal/v1/reports`
- `GET /internal/v1/reports/:id`
- `POST /internal/v1/reports`
- `PATCH /internal/v1/reports/:id`
- `GET /internal/v1/reports/:id/submissions`

### Evidence / Uploads

- `GET /internal/v1/evidence`
- `POST /internal/v1/evidence`
- `GET /internal/v1/upload-jobs`
- `POST /internal/v1/upload-jobs`

### Aggregate Reads

To reduce N+1 calls from Layer 2, it is fine for Layer 1 to expose domain snapshots as long as they are still canonical and not UI-specific:

- `GET /internal/v1/cases/:id/snapshot`
- `GET /internal/v1/product-releases/:id/snapshot`
- `GET /internal/v1/portfolio-snapshot`

The rule is:

- Layer 1 may expose entity-rich reads
- Layer 1 should not expose page-specific responses like "today cards"

## Layer 2 BFF API

These are the only APIs the frontend should call.

### Session

- `POST /api/auth/exchange`
- `GET /api/session/context`

### Workspace Bootstrap

- `GET /api/workspace/bootstrap`

Recommended response:

- current user
- tenant
- allowed product lines
- selected role
- summary counts
- initial page payloads

### Frontend-Facing Read Models

- `GET /api/dashboard/today`
- `GET /api/products`
- `GET /api/products/:id`
- `GET /api/reporting/obligations`
- `GET /api/reporting/cases/:id`
- `GET /api/bom/overview`
- `GET /api/bom/baselines/:id`
- `GET /api/audit/readiness`
- `GET /api/lifecycle/products`
- `GET /api/workflows/:workflowKey/context`

### Frontend-Facing Commands

- `POST /api/products`
- `PATCH /api/products/:id`
- `POST /api/bom/uploads`
- `POST /api/cases`
- `PATCH /api/cases/:id/decision`
- `POST /api/reports/:id/submit`

These commands are accepted by Layer 2, validated against session and role, then forwarded to Layer 1.

## Derived Logic That Belongs in Layer 2

The current frontend already contains these as computed projections. They should move to Layer 2:

- product portfolio health
- reporting obligations
- due-soon filters
- blocked reporting logic
- role-scoped product filtering
- dashboard card totals
- workflow prefill context
- audit readiness summaries

Today these calculations live in:

- `buildProductPortfolio(...)`
- `buildReportingObligations(...)`
- `getRoleScopedProducts(...)`
- `getRoleScopedCases(...)`
- `getRoleScopedReports(...)`
- `getRoleScopedBaselines(...)`

When refactoring, those functions should move out of the frontend and become Layer 2 services.

## Security and Tenancy

### Frontend -> Layer 2

- session cookie or bearer token
- CORS only for approved origins
- no DB credentials in frontend

### Layer 2 -> Layer 1

- service token or mTLS
- internal network only
- include `x-tenant-id`, `x-company-code`, and service trace ID headers

### Layer 1 -> DB

- only Layer 1 has DB credentials
- all business tables scoped by `tenant_id`
- add audit fields to every mutable business table

## Suggested Code Changes for This Repo

## 1. Keep current `backend/` as Layer 2 first

Reason:

- current frontend is already wired to this backend
- current backend already owns SSO exchange and session context
- this avoids breaking the login/bootstrap path

## 2. Create new `data-service/`

Move these concerns there:

- Prisma schema
- migrations
- CRUD modules
- repository layer
- internal DTOs

Suggested structure:

```text
data-service/
  prisma/
    schema.prisma
    migrations/
  src/
    app.module.ts
    common/
    products/
    baselines/
    cases/
    reporting/
    evidence/
    uploads/
```

## 3. Remove direct Prisma coupling from Layer 2

Current file:

- `backend/src/cra-reporting/cra-reporting.service.ts`

Future state:

- keep session logic here
- replace Prisma calls with a `data-service.client.ts`
- call Layer 1 over internal HTTP

## 4. Split current single module into BFF modules

Suggested Layer 2 modules:

```text
backend/src/
  auth-session/
  workspace/
  dashboard/
  products/
  reporting/
  bom/
  audit/
  lifecycle/
  data-service-client/
```

## 5. Replace frontend local mock imports

Current problem:

- `frontend/src/main.ts` imports `./data`
- all business records are local mock constants

Recommended migration:

1. add `/api/workspace/bootstrap`
2. move one view at a time off `data.ts`
3. start with `products` and `reporting`
4. leave templates/static copy local until later

## 6. Move role scoping out of frontend

Current role switching is demo-only and fully local state.

Future state:

- Layer 2 derives allowed scope from session
- frontend only receives:
  - current role
  - allowed product line scope
  - allowed actions

If a demo role switcher is still needed, keep it under a dev-only mode.

## 7. Add migrations immediately

The current repo has Prisma schema but no migrations.

Do not wait for full architecture completion before adding:

- initial baseline migration
- enums
- indexes
- foreign keys

## Incremental Migration Plan

### Phase 0: Stabilize Naming

- rename current backend conceptually to Layer 2 BFF
- introduce `data-service` as Layer 1
- define common enums and DTO naming

### Phase 1: Stand Up Layer 1

- create `data-service`
- move Prisma there
- implement `tenant`, `product_release`, `bom_baseline`, `security_case`, `report_artifact`, `evidence_item`, `upload_job`
- add migrations

### Phase 2: Add Internal APIs

- CRUD endpoints for the core tables
- relation endpoints for links and timeline records
- service-to-service auth

### Phase 3: Refactor Layer 2

- keep auth/session endpoints unchanged
- add data-service client
- move calculations from frontend into Layer 2
- expose `/api/products`, `/api/reporting/obligations`, `/api/dashboard/today`

### Phase 4: Refactor Frontend

- replace `data.ts` for products/reporting views
- keep only static templates and UI metadata locally
- add loading and error states per view

### Phase 5: Hardening

- audit logging
- retries/timeouts/circuit breaker for Layer 2 -> Layer 1
- caching for read-heavy dashboards
- pagination and filtering

## First Delivery Recommendation

If the goal is to move fast without overbuilding, build this first:

### Layer 1 Tables

- `tenant`
- `product_family`
- `product_release`
- `bom_baseline`
- `bom_baseline_release`
- `security_case`
- `case_product_release`
- `case_bom_baseline`
- `case_cra_decision`
- `case_reporting_clock`
- `report_artifact`
- `evidence_item`
- `submission_log`

### Layer 2 APIs

- `GET /api/workspace/bootstrap`
- `GET /api/products`
- `GET /api/reporting/obligations`
- `GET /api/cases/:id`

That is enough to replace the most important parts of the current mock workspace while keeping the architecture clean.

## Decision Summary

- Keep frontend calling only Layer 2
- Keep SSO/session only in Layer 2
- Move Prisma and DB ownership into Layer 1
- Put canonical CRUD in Layer 1
- Put derived dashboard logic in Layer 2
- Model `ProductRecord` as `product_release`
- Add `tenant_id` to all business tables
- Migrate one page at a time off mock data

---

## OS Shell Integration Contract

> Added after V0.86.1 hotfix. This section documents the requirements and failure modes when CRA (or any microservice) runs inside the OS Desktop shell as an iframe.

### Session Bootstrap Pipeline

```text
User clicks CRA icon on Desktop
  → Shell reads AppRegistry entry for "cra-reporting"
  → Shell calls POST /api/auth/session-ticket { serviceKey: "cra-reporting" }
  → Shell builds auth payload (email, companyCode, accountType, ticket)
  → Shell posts { type: "theone:service", action: "auth", payload } to iframe via postMessage
  → CRA frontend message bridge receives the message
  → CRA frontend calls POST /api/auth/exchange { ticket }
  → CRA backend validates ticket, sets HttpOnly session cookie
  → CRA frontend reads GET /api/session/context → renders workspace
```

If **any** step in this pipeline fails silently, the frontend shows a blank page or stale session.

### Registration Requirements

CRA must be registered in **two** places:

| Location | Purpose | Impact if missing |
| --- | --- | --- |
| `os_service_registry` (central DB) | Backend validates `serviceKey` during ticket issuance | `issueSessionTicket` returns 401 |
| `services-list.js` (login-service-frontend) | Shell knows to call `issueSessionTicket` + send postMessage | No `theone:service` / `auth` message reaches iframe |

Both must have matching `serviceKey` / `service_key` values.

### DB Schema Alignment

CRA's auth pipeline depends on OSS backend's `issueSessionTicket`, which queries `os_service_registry` via Prisma. If the database table is missing any column the Prisma client expects, **ALL** `sso-session-ticket` services break — not just CRA.

**Pre-deploy check:** Run `prisma migrate diff` against the live DB before deploying `login-service-backend` updates.

### Frontend postMessage Resilience

CRA's `platform.ts` message bridge must handle these scenarios:

| Scenario | Expected behavior |
| --- | --- |
| Shell auth arrives with valid ticket | Normal flow: exchange ticket → render workspace |
| Shell auth arrives without ticket | Show "awaiting ticket", request shell refresh |
| Shell auth never arrives (2s timeout), valid cookie exists | Proceed with cookie session; message bridge will catch mismatch later |
| Shell auth never arrives, no cookie | Show "awaiting ticket" auth shell |
| Shell auth identity ≠ cookie session identity | Clear cookie session, request shell refresh |

### Allowed Origins

CRA's message bridge accepts postMessage from origins in `getAllowedOrigins()`:

- `osFrontendOrigin` (from `runtime-config.js`, default `host:40000`)
- `loginUrl` origin (from `runtime-config.js`, default `host:49999`)

If the shell runs on a different origin, messages will be silently rejected. Check Auth trace for `message-rejected-origin` entries.

### Debugging

CRA includes an Auth trace panel (collapsible in the identity card) that logs every step of the bootstrap pipeline. Key entries to look for:

| Trace entry | Meaning |
| --- | --- |
| `allowed-origins` | Origins CRA accepts for postMessage |
| `shell-auth-message` | Shell auth was received (shows identity + hasTicket) |
| `message-rejected-origin` | A postMessage was rejected due to origin mismatch |
| `shell-auth-timeout-no-message` | No shell auth arrived within 2s |
| `exchange-success` | Ticket exchanged, session cookie set |
| `bootstrap-mismatch` | Shell identity ≠ cookie session identity |
| `identity-confirmed` | Bootstrap complete, workspace rendering |

### theone-service.manifest.json

CRA's manifest file must include `serviceKey` and `authMode` so the marketplace installer can automatically register the service in both `os_service_registry` and the shell's service list.

```json
{
  "serviceSlug": "cra-reporting",
  "serviceKey": "cra-reporting",
  "authMode": "sso-session-ticket"
}
```

Without these fields, an automated installer would not know to issue session tickets or configure the shell's auth bridge for this service.
