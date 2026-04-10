# CRA Article 14 Frontend Payload Adoption Plan

## Purpose

This document defines how the current CRA frontend should adopt the redesigned case-centered Article 14 backend contract.

It is not a code patch. It is the implementation cutover guide for the frontend.

## Current Frontend Reality

The current frontend still relies on fixture-shaped in-memory arrays:

- `CASE_RECORDS`
- `REPORT_RECORDS`
- `SUBMISSION_LOGS`
- `EVIDENCE_RECORDS`

In live mode, `liveWorkspace.ts` replaces those arrays with tenant-backed data. This helped bridge the demo-to-live transition, but it still leaves the app with a fixture-shaped mental model.

That is the main frontend technical debt to fix in this rework.

## Current Key Frontend Surfaces

### Home / Today

Current primary renderer:

- [dashboard.ts](/home/theone/apps/cra-reporting/frontend/src/workspace/dashboard.ts)

Current UX role:

- 4-card task dashboard

Recommendation:

- keep the 4-card concept
- replace counts and actions with new queue aggregates

### Reporting Obligations

Current primary renderer:

- [main.ts](/home/theone/apps/cra-reporting/frontend/src/main.ts)

Current functions:

- `renderReportingWorkspace`
- `renderReportingCaseQueueCard`
- `renderReportingProgressStep`
- `renderReportingRoleActions`

Recommendation:

- keep page shell
- rebuild data dependency around `CaseQueueResponse` and `CaseCardResponse`

### Workflow Overlays

Current renderer:

- [workflow.ts](/home/theone/apps/cra-reporting/frontend/src/workspace/workflow.ts)

Recommendation:

- keep guided form approach
- make overlay and inline workflow lane-aware, package-aware, and validation-aware

## Adoption Strategy

Use three frontend phases:

1. `aggregate adoption`
2. `lane mutation adoption`
3. `fixture-model retirement`

## Phase 1: Aggregate Adoption

### Goal

Stop reading reporting state from fixture-shaped arrays for queue and card rendering.

### Replace with backend aggregates

Replace:

- queue built from `CASE_RECORDS`
- lane state inferred from `REPORT_RECORDS`
- receipt status inferred from `SUBMISSION_LOGS`

With:

- `GET /api/cases/queue`
- `GET /api/cases/:id/card`

### State changes

Replace frontend state assumptions:

- `activeCaseId`
- `activeReportId`
- `activeObligationId`

With:

- `selectedCaseId`
- `selectedLaneType`
- `selectedPackageId`

### UI behavior

- clicking a queue row opens a case card directly
- lane rail uses server-returned lane state
- package panel uses server-returned current package summary

## Phase 2: Lane Mutation Adoption

### Goal

Switch all reporting actions from report-id-first to case-and-lane-first.

### Replace actions

Replace:

- approve report artifact by `reportId`
- submit report artifact by `reportId`
- export report artifact by `reportId`

With:

- save lane draft by `caseId + laneType`
- generate lane package by `caseId + laneType`
- approve lane package by `caseId + laneType`
- submit lane package by `caseId + laneType`
- export package by `packageId`

### Frontend event mapping

Current buttons should move toward:

- `Save draft`
- `Generate package`
- `Approve / Submit`
- `Download Word`
- `Download JSON`

### Validation UI

Use backend `ValidationBlock` to:

- mark fields red
- show exact missing fields summary
- block transition clearly

Do not infer blocking rules only in frontend.

## Phase 3: Fixture-Model Retirement

### Goal

Stop treating live reporting data as overwritten fixture arrays.

### Remove dependency from live mode

Current bridge:

- `liveWorkspace.ts` mutates `CASE_RECORDS`, `REPORT_RECORDS`, `SUBMISSION_LOGS`

Target:

- dedicated reporting store object returned from case-centered APIs
- fixture arrays remain only for demo mode

### Recommended split

- `demo mode`
  - keep current static arrays
- `live mode`
  - use dedicated API state
  - do not patch arrays in place

## Recommended Frontend Data Contracts

## Queue store

```ts
type ReportingQueueStore = {
  filters: {
    pathType?: string;
    statusFilter?: string;
    search?: string;
  };
  response: CaseQueueResponse | null;
  loading: boolean;
  error: string | null;
};
```

## Case-card store

```ts
type CaseCardStore = {
  selectedCaseId: string | null;
  selectedLaneType: string | null;
  card: CaseCardResponse | null;
  loading: boolean;
  error: string | null;
};
```

## Lane form store

```ts
type LaneFormStore = {
  draft: Record<string, unknown>;
  validation: ValidationBlock | null;
  saving: boolean;
  generating: boolean;
  approving: boolean;
  submitting: boolean;
};
```

## Screen Adoption Mapping

| Current UI surface | Current source | Target source |
|---|---|---|
| Today 4-card counts | derived from local arrays | `GET /api/cases/queue` totals + scan-summary aggregate |
| Reporting queue | `CASE_RECORDS` | `GET /api/cases/queue` |
| Case card header | mixed local records | `GET /api/cases/:id/card.case` |
| Progress rail | local obligation builder | `GET /api/cases/:id/card.rail` |
| Score card | local derived helpers | `GET /api/cases/:id/card.scoreCard` |
| Package panel | `REPORT_RECORDS` + `SUBMISSION_LOGS` | `GET /api/cases/:id/card.packagePanel` |
| Lane form | local draft state | `GET /api/cases/:id/lanes/:laneType` |
| Download buttons | `reportId` | `packageId` |

## Recommended Frontend Refactor Slices

## Slice A: Read-only queue and card

Implementation target:

- queue reads new aggregate
- card reads new aggregate
- old mutation buttons may remain temporarily disabled or proxied

Files likely touched:

- [main.ts](/home/theone/apps/cra-reporting/frontend/src/main.ts)
- [dashboard.ts](/home/theone/apps/cra-reporting/frontend/src/workspace/dashboard.ts)
- [liveWorkspace.ts](/home/theone/apps/cra-reporting/frontend/src/liveWorkspace.ts)

## Slice B: Lane-bound workflow actions

Implementation target:

- workflow renderer uses lane detail response
- buttons call lane routes
- validation summary comes from backend

Files likely touched:

- [workflow.ts](/home/theone/apps/cra-reporting/frontend/src/workspace/workflow.ts)
- [main.ts](/home/theone/apps/cra-reporting/frontend/src/main.ts)

## Slice C: Remove live-array mutation for reporting

Implementation target:

- reporting no longer depends on `replaceArray(CASE_RECORDS, ...)`
- keep products / BOM bridge separately if needed

Files likely touched:

- [liveWorkspace.ts](/home/theone/apps/cra-reporting/frontend/src/liveWorkspace.ts)
- [main.ts](/home/theone/apps/cra-reporting/frontend/src/main.ts)

## UX Preservation Rules

These must remain true during frontend cutover:

- keep the 4-card task home simple
- keep color semantics:
  - orange AEV
  - red severe incident
  - grey assessment
  - teal user notice
- keep one case = one card
- keep completed lanes viewable but read-only
- keep future lanes locked
- keep `Word` and `JSON` visible together for every ready package

## Transitional Compatibility Plan

### Short-term bridge

Until full cutover:

- products and BOM can still reuse the current live bridge
- reporting should move first to dedicated aggregates

### Demo mode

Leave demo mode supported by fixtures for screenshots and isolated development.

### Live mode

Do not continue mutating fixture arrays once the new reporting aggregates are adopted.

## Acceptance Criteria

Frontend adoption is complete when:

- queue uses backend aggregate
- case card uses backend aggregate
- lane forms save through lane draft route
- package buttons operate on `packageId`, not raw `reportId`
- live mode reporting no longer depends on array replacement into fixtures
