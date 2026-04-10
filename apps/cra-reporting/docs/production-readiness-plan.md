# CRA Reporting Production Readiness Plan

## Current Assessment

- The session bootstrap path is already real enough to keep: frontend ticket bootstrap, backend ticket exchange, and session-context guard are in place.
- The workspace itself is still demo-first: most UI views render from `frontend/src/data.ts` instead of BFF APIs.
- The backend split has started in the right direction:
  - Layer 2 BFF already fronts session, product, BOM, and integration routes.
  - Layer 1 data service already owns Prisma, tenants, products, BOM documents, and object-storage upload flow.
- The canonical data model is ahead of the API surface:
  - `data-service/prisma/schema.prisma` already models cases, report artifacts, clocks, evidence, submission logs, upload jobs, and workspace preferences.
  - Those domains are not yet exposed as the main frontend-facing read/write APIs.
- OSS portability is still limited by THE ONE-specific assumptions in runtime config, SSO launch flow, internal hostnames, and scanner dependencies.

## Highest-Priority Next Move

Build one thin real-data vertical slice and make it the default runtime path:

1. Keep SSO + tenant scoping as the entry point.
2. Replace static product/BOM workspace reads with BFF-backed data.
3. Move demo data into explicit seed/mock mode instead of importing it into runtime screens.

This gives the project a real application backbone without forcing the whole CRA domain to ship at once.

## Phase 0: Separate Demo Mode From Real Runtime

### Goal

Stop shipping the demo data model as the default app runtime.

### Work

- Add a clear runtime mode strategy:
  - real tenant-backed mode
  - optional demo/seed mode
- Define frontend API adapters for product and BOM data instead of direct use of `src/data.ts`.
- Keep demo fixtures only for seeded local environments, screenshots, or Storybook-style development.
- Document required environment variables for OSS users and identify which ones are internal-only adapters.

### Exit Criteria

- A new tenant can open the app and see valid empty/loading states.
- Demo records are not hard-coded into the main runtime path.

## Phase 1: Ship Read-Only Real Data For Products And BOM

### Goal

Turn the existing product and BOM areas into genuine application screens first.

### Work

- Frontend:
  - fetch `/api/products`
  - fetch `/api/bom/documents`
  - add loading, error, and empty states
  - map API responses into the current portfolio/BOM view model
- BFF:
  - keep product and BOM aggregation stable
  - normalize response shapes for the frontend
- Data service:
  - fill any missing query fields needed by the existing product/BOM screens

### Exit Criteria

- The `Products` and `BOM Operations` views render tenant-scoped data without relying on `frontend/src/data.ts`.

## Phase 2: Expose The Core CRA Case Domain

### Goal

Make reporting, audit, and lifecycle pages read from persistent CRA entities instead of fixture arrays.

### Work

- Implement data-service modules and BFF routes for:
  - `security_case`
  - `case_reporting_clock`
  - `report_artifact`
  - `evidence_item`
  - `submission_log`
- Add query endpoints that match the current frontend needs:
  - case list + detail
  - obligations/readiness view
  - evidence/readiness view
  - submission/receipt history
- Move the reporting and audit pages off static `CASE_RECORDS`, `REPORT_RECORDS`, `EVIDENCE_RECORDS`, and `SUBMISSION_LOGS`.

### Exit Criteria

- Reporting and audit screens no longer depend on static in-repo business data.

## Phase 3: Make Workflows Persist And Trigger Real Actions

### Goal

Convert guided workflows from UI-only helpers into real task entry points.

### Work

- Persist workflow drafts and user workspace preferences.
- Connect BOM upload and completion flow to real document records everywhere in the UI.
- Persist scan-run results and link them back to BOM documents/baselines.
- Turn workflow completion actions into real create/update commands for products, cases, reports, and evidence.
- Decide which actions stay synchronous and which should become async jobs.

### Exit Criteria

- Completing a workflow changes real records, not just client-side state.

## Phase 4: Make The Repo Truly OSS-Friendly

### Goal

Let external contributors run the app without THE ONE internal infrastructure.

### Work

- Hide THE ONE-specific SSO behind an auth adapter boundary.
- Hide the SBOM scanner behind an integration adapter boundary.
- Provide local/dev fallbacks:
  - auth stub or dev login mode
  - scanner stub
  - sample tenant seed
- Remove or isolate hard-coded internal hostnames and deployment assumptions from default local config.

### Exit Criteria

- A contributor outside the internal network can boot the full stack with documented local substitutes.

## Phase 5: Production Hardening

### Goal

Make the app safe to operate as a real service, not just a functional demo.

### Work

- Add automated coverage:
  - backend unit tests
  - data-service integration tests
  - frontend smoke/e2e tests for session bootstrap and key views
- Add observability:
  - request tracing
  - structured logs
  - health/readiness checks for dependencies
- Add data and access hardening:
  - audit logging
  - stricter role/tenant authorization
  - retry/timeout policies
  - migration/backup/restore playbooks

### Exit Criteria

- The service can be deployed, upgraded, and debugged with predictable operational behavior.

## Suggested Delivery Order

1. Phase 0
2. Phase 1
3. Phase 2
4. Phase 3
5. Phase 4
6. Phase 5

If you want the fastest path to something real, do not start with the reporting workflows. Start by replacing the product/BOM demo data path first, then expand the case/reporting domain on top of that real foundation.
