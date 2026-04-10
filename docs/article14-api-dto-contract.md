# CRA Article 14 API And DTO Contract

## Purpose

This document defines the implementation-target API and DTO contract for the Article 14 redesign.

It replaces the current split between:

- `security-cases` routes
- `report-artifacts` routes

with a case-centered contract that matches the new UI:

- case queue
- case card
- lane-specific draft / generate / approve / submit actions
- user-notice package actions

## Contract Design Principles

- the frontend talks in `case` and `lane`, not raw report rows
- the backend exposes aggregates ready for UI
- the data-service remains the source of legal and lane logic
- role guard stays in the BFF
- package export remains lane-bound and revision-aware

## Route Map

## Case Queue And Card

### `GET /api/cases/queue`

Purpose:

- populate the Follow Up Current Cases queue

Query params:

- `pathType` optional: `AEV | SEVERE_INCIDENT | NONE`
- `statusFilter` optional: `ALL | DUE_24H | BLOCKED | USER_NOTICE_OPEN | ASSESSMENT`
- `owner` optional
- `search` optional

Response shape:

```ts
type CaseQueueResponse = {
  rows: CaseQueueRow[];
  totals: {
    all: number;
    aev: number;
    severeIncident: number;
    assessment: number;
    due24h: number;
    blocked: number;
    userNoticeOpen: number;
  };
};
```

```ts
type CaseQueueRow = {
  caseId: string;
  caseKey: string;
  vulnerabilityId: string | null;
  caseTitle: string;
  pathType: 'AEV' | 'SEVERE_INCIDENT' | 'NONE';
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM';
  productSummary: string;
  currentStep: string;
  nextDeadlineAt: string | null;
  currentOwner: string | null;
  statusLabel: string;
  badges: string[];
  openBlockerCount: number;
};
```

### `GET /api/cases/:id/card`

Purpose:

- open the full case card

Response shape:

```ts
type CaseCardResponse = {
  case: CaseIdentityBlock;
  qualification: QualificationBlock;
  scoreCard: ScoreCardBlock;
  rail: RailBlock;
  selectedLane: LaneCardBlock | null;
  packagePanel: PackagePanelBlock | null;
  userNotice: UserNoticeSummaryBlock | null;
  receiptSummary: ReceiptSummaryBlock | null;
  helpContext: HelpContextBlock;
};
```

## Case Creation And Qualification

### `POST /api/cases`

Purpose:

- create new intake case

Request DTO:

```ts
type CreateCaseIntakeDto = {
  intakeSourceType: string;
  intakeReceivedAt: string;
  intakeReferenceId?: string;
  sourceContact?: string;
  sourceSummary: string;
  awarenessAt?: string;
  awarenessBasis?: string;
  evidenceConfidence?: 'LOW' | 'MEDIUM' | 'HIGH';
  productReleaseIds?: string[];
  linkedSbomId?: string;
  linkedHbomId?: string;
  psirtOwnerUserId?: string;
  productOwnerUserId?: string;
  complianceOwnerUserId?: string;
};
```

Response:

- `CaseCardResponse`

### `PATCH /api/cases/:id/qualification`

Purpose:

- confirm `Assessment`, `AEV`, or `Severe Incident`

Request DTO:

```ts
type QualifyCasePathDto = {
  qualificationState: 'ASSESSMENT' | 'REPORTABLE';
  reportingPathType: 'AEV' | 'SEVERE_INCIDENT' | 'NONE';
  rationale: string;
  evidenceBasis: string;
  awarenessLockedAt?: string;
  nextReviewDueAt?: string;
  psirtOwnerUserId?: string;
  productOwnerUserId?: string;
  complianceOwnerUserId?: string;
};
```

Rules:

- only PSIRT can call this route
- `ASSESSMENT` requires `nextReviewDueAt`
- `AEV` and `SEVERE_INCIDENT` should set `qualificationState = REPORTABLE`

### `PATCH /api/cases/:id/reclassify`

Purpose:

- legally reclassify case path with audit reason

Request DTO:

```ts
type ReclassifyCasePathDto = {
  reportingPathType: 'AEV' | 'SEVERE_INCIDENT' | 'NONE';
  reason: string;
  evidenceBasis: string;
};
```

Rules:

- only PSIRT can call
- reason is mandatory
- must append `case_decision_history`

## Lane Contract

Supported `laneType` values:

- `EARLY_WARNING_24H`
- `NOTIFICATION_72H`
- `FINAL_REPORT`
- `USER_NOTICE`
- `INTERMEDIATE_REPORT` later

### `GET /api/cases/:id/lanes/:laneType`

Response:

```ts
type LaneDetailResponse = {
  lane: LaneStateBlock;
  requiredFields: RequiredFieldBlock[];
  draft: Record<string, unknown>;
  package: PackagePanelBlock | null;
  validation: ValidationBlock;
};
```

### `PATCH /api/cases/:id/lanes/:laneType/draft`

Purpose:

- save editable fields for current lane

Request DTO:

```ts
type SaveLaneDraftDto = {
  fields: Record<string, unknown>;
};
```

Response:

- latest `LaneDetailResponse`

### `POST /api/cases/:id/lanes/:laneType/generate`

Purpose:

- generate or refresh current lane package revision

Request DTO:

```ts
type GenerateLanePackageDto = {
  forceNewRevision?: boolean;
};
```

Response:

```ts
type GeneratedPackageResponse = {
  packageId: string;
  packageRevision: number;
  laneType: string;
  packageStatus: string;
  downloads: {
    jsonReady: boolean;
    wordReady: boolean;
  };
};
```

### `POST /api/cases/:id/lanes/:laneType/approve`

Purpose:

- approve current lane package

Request DTO:

```ts
type ApproveLanePackageDto = {
  packageId: string;
  ownerUserId?: string;
  approvalNote?: string;
  handoffNote?: string;
};
```

Rules:

- only PSIRT for statutory lanes
- notice lane can allow PSIRT or designated approver later

### `POST /api/cases/:id/lanes/:laneType/submit`

Purpose:

- record filing and receipt

Request DTO:

```ts
type SubmitLanePackageDto = {
  packageId: string;
  submissionMode?: 'MANUAL_SRP' | 'SRP_API';
  destination?: string;
  submittedText?: string;
  receiptId?: string;
  platformReference?: string;
  receiptUrl?: string;
  responseSummary?: string;
  notes?: string;
};
```

Rules:

- only Compliance for statutory filing routes

## User Notice Contract

### `GET /api/cases/:id/user-notice`

Returns:

- current notice lane summary
- current notice draft
- current notice package

### `PATCH /api/cases/:id/user-notice/draft`

Request DTO:

```ts
type SaveUserNoticeDraftDto = {
  fields: {
    noticeAudience?: string;
    userImpactSummary?: string;
    requiredUserAction?: string;
    workaroundOrPatchSummary?: string;
    supportContact?: string;
    deliveryChannel?: string;
    publishNote?: string;
  };
};
```

### `POST /api/cases/:id/user-notice/generate`

Request DTO:

```ts
type GenerateUserNoticePackageDto = {
  forceNewRevision?: boolean;
};
```

### `POST /api/cases/:id/user-notice/approve`

Request DTO:

```ts
type ApproveUserNoticePackageDto = {
  packageId: string;
  approvalNote?: string;
};
```

### `POST /api/cases/:id/user-notice/publish`

Request DTO:

```ts
type PublishUserNoticePackageDto = {
  packageId: string;
  deliveryChannel: string;
  deliveryTarget?: string;
  publishNote?: string;
};
```

## Export Contract

### `GET /api/packages/:id/export?format=docx`
### `GET /api/packages/:id/export?format=json`

Purpose:

- download package revision output

Response:

- file stream

Rules:

- package must belong to current tenant
- package must exist
- downloads may be allowed before approval if policy permits
- for submitted snapshots, always serve immutable revision output

## Aggregate Block Contracts

## `CaseIdentityBlock`

```ts
type CaseIdentityBlock = {
  caseId: string;
  caseKey: string;
  vulnerabilityId: string | null;
  caseTitle: string;
  caseSummary: string | null;
  pathType: 'AEV' | 'SEVERE_INCIDENT' | 'NONE';
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM';
  currentOwner: string | null;
  currentStep: string | null;
  nextDeadlineAt: string | null;
  nextDeadlineRule: string | null;
};
```

## `ScoreCardBlock`

```ts
type ScoreCardBlock = {
  pathType: 'AEV' | 'SEVERE_INCIDENT' | 'NONE';
  currentLegalState: string;
  currentEditableStep: string | null;
  nextDeadlineAt: string | null;
  nextDeadlineRule: string | null;
  currentOwner: string | null;
  openBlockers: string[];
  availablePackages: Array<{
    laneType: string;
    packageId: string;
    packageRevision: number;
    packageStatus: string;
  }>;
  submissionSummary: string;
  userNoticeSummary: string;
};
```

## `RailBlock`

```ts
type RailBlock = {
  pathType: 'AEV' | 'SEVERE_INCIDENT' | 'NONE';
  lanes: LaneStateBlock[];
};
```

## `LaneStateBlock`

```ts
type LaneStateBlock = {
  laneType: string;
  label: string;
  laneState:
    | 'LOCKED'
    | 'READY'
    | 'IN_DRAFT'
    | 'PENDING_APPROVAL'
    | 'APPROVED'
    | 'SUBMITTED'
    | 'READ_ONLY'
    | 'NOT_REQUIRED';
  editableNow: boolean;
  dueAt: string | null;
  dueRuleText: string | null;
  currentPackageId: string | null;
};
```

## `PackagePanelBlock`

```ts
type PackagePanelBlock = {
  packageId: string;
  packageRevision: number;
  laneType: string;
  packageRole: 'STATUTORY_REPORT' | 'USER_NOTICE' | 'INTERMEDIATE_REPORT';
  packageStatus: string;
  templateVersion: string | null;
  generatedAt: string | null;
  generatedBy: string | null;
  approvedAt: string | null;
  approvedBy: string | null;
  submittedAt: string | null;
  submissionMode: 'MANUAL_SRP' | 'SRP_API' | null;
  externalSubmissionReference: string | null;
  receiptUrl: string | null;
  downloadJsonUrl: string | null;
  downloadWordUrl: string | null;
};
```

## Validation Contract

All mutating responses should return validation detail when blocked.

```ts
type ValidationBlock = {
  valid: boolean;
  blockingFields: Array<{
    fieldKey: string;
    message: string;
  }>;
  summary: string | null;
};
```

## BFF Authorization Mapping

### PSIRT

- create case
- qualify case
- reclassify case
- save statutory lane drafts
- generate statutory packages
- approve statutory packages
- save user-notice draft

### Product Line Manager

- update product scope support fields
- set fix availability
- contribute user-notice content

### Compliance

- submit statutory packages
- record receipts
- download approved packages

## Current-to-Target Route Mapping

| Current route | Target route |
|---|---|
| `GET /api/security-cases` | `GET /api/cases/queue` |
| `GET /api/security-cases/:id` | `GET /api/cases/:id/card` |
| `POST /api/security-cases` | `POST /api/cases` |
| `PATCH /api/security-cases/:id/reclassify` | `PATCH /api/cases/:id/reclassify` |
| `GET /api/report-artifacts?caseId=` | `GET /api/cases/:id/lanes/:laneType` or included in card |
| `POST /api/report-artifacts/:id/approve` | `POST /api/cases/:id/lanes/:laneType/approve` |
| `POST /api/report-artifacts/:id/submit` | `POST /api/cases/:id/lanes/:laneType/submit` |
| `GET /api/report-artifacts/:id/export` | `GET /api/packages/:id/export` |

## Cutover Recommendation

Phase 1:

- add new routes while keeping current ones

Phase 2:

- frontend adopts new routes

Phase 3:

- mark old `report-artifacts` frontend paths deprecated
