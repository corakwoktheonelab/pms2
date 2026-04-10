# CRA Article 14 Backend And Tenant DB Alignment

## Purpose

This document translates the redesigned CRA Article 14 UX flow into an implementation-ready backend and tenant-DB architecture.

It is intended to answer:

- what stays in the central DB
- what must live in the tenant DB
- how the backend BFF and data-service should split responsibilities
- which current tables can be reused
- which tables or fields need rework for the new case-centric dual-path flow
- how the score card, reporting rail, and `Word` / `JSON` packages should be backed by tenant data

This document does not introduce code changes. It is a design-alignment document for the next implementation phase.

## Target Operating Model

The CRA service should continue to operate with a strict split:

- `Central DB`
  - identity
  - login / session bootstrap support
  - cross-tenant access assignment
  - tenant routing metadata
- `Tenant DB`
  - products and releases
  - SBOM / HBOM records
  - CRA team assignments
  - intake and master case records
  - legal path qualification
  - statutory lane clocks
  - affected-user notice state
  - report / notice package payloads
  - `Word` and `JSON` export metadata
  - filing and receipt logs
  - audit and reclassification history

The central DB must not become a second CRA business database.

## High-Level Service Boundary

### Frontend

The frontend should:

- render the case queue, case card, and wizard
- display role-specific actions
- submit only user intent and field values
- not compute legal path rules on its own

### Backend BFF

The BFF should:

- validate session and service token
- resolve effective tenant scope
- resolve CRA role of current user
- enforce route-level authorization
- expose a frontend-friendly case-centric API shape
- delegate business logic to the data-service

The BFF should not:

- calculate CRA legal deadlines itself
- generate reporting packages itself
- build tenant data aggregates from raw tables in memory

### Data-Service

The data-service should own:

- tenant DB persistence
- legal path and lane computation
- score-card computation
- package materialization
- `Word` / `JSON` export generation
- filing state and receipt logging

The data-service is the correct place for all Article 14 domain logic.

## Request And Data Flow

```mermaid
flowchart LR
    A[OS shell / iframe session]
    --> B[CRA frontend]
    --> C[Backend BFF]
    --> D[Data-service]
    --> E[Tenant DB]

    C --> F[Central DB]

    F --> C
    E --> D
    D --> C
    C --> B
```

## Central DB Scope

The central DB surface can remain narrow.

### Keep

- `cra_user_tenant_access`
- tenant DB routing metadata tables
- optional CRA workspace preference for shell-level state only

### Do Not Add

- no security-case rows
- no report package rows
- no filing receipt rows
- no user-notice rows
- no product scope rows

### Current Reusable Central Models

Current backend schema already supports:

- `CraUserTenantAccess`
- `CraWorkspacePreference`

Current routing layer already supports:

- central-account tenant selection
- tenant account lock to session company
- default tenant assignment resolution

This part should stay.

## Tenant DB: Current Reusable Domain Tables

The existing tenant schema already contains a strong starting point.

### Reuse As-Is Or With Small Changes

- `cra_team_member`
- `product_release`
- `bom_document`
- `bom_baseline`
- `case_product_release`
- `case_bom_baseline`
- `case_reference`
- `submission_log`
- `report_export_job`
- `report_export_file`

### Reuse But Rework Semantics

- `security_case`
- `case_cra_decision`
- `case_reporting_clock`
- `case_user_notification`
- `report_artifact`
- `report_required_field`
- `report_narrative_block`
- `case_workflow_stage`
- `case_timeline_event`
- `workspace_preference`

## The Main Structural Shift

The current codebase is already close to a valid Article 14 backbone, but the old model is still too report-first.

The redesign needs the tenant DB to be explicitly:

- `case-centered`
- `path-aware`
- `lane-aware`
- `package-version-aware`

The new mental model should be:

- one `master case`
- one selected `legal path`
- one computed `reporting rail`
- one or more generated `package revisions` per lane
- one filing trail per package

## Recommended Tenant DB Model

## 1. Master Case Layer

### Keep `security_case` as the master case

`security_case` should remain the top-level workflow container.

It should answer:

- what happened
- when the manufacturer became aware
- which tenant and products are affected
- which legal path is active
- which lane is currently editable
- what the next deadline is

### Recommended additions to `security_case`

- `intake_source_type`
- `intake_received_at`
- `source_contact`
- `source_summary`
- `qualification_state`
- `reporting_path_type`
- `current_lane_type`
- `current_owner_user_id`
- `next_deadline_at`
- `next_deadline_rule`
- `score_card_json` only if caching is required

### Recommended interpretation changes

Current `case_type` is not enough by itself.

Today it holds:

- `ACTIVELY_EXPLOITED_VULNERABILITY`
- `SEVERE_INCIDENT`
- `OTHER_VULNERABILITY`

For the new UX, we need to distinguish:

- intake category
- current legal qualification
- current reporting path

Recommended direction:

- keep `case_type` for broad incident family if needed
- add `reporting_path_type`
- add `qualification_state`

Suggested values:

- `qualification_state`
  - `ASSESSMENT`
  - `REPORTABLE`
  - `CLOSED`
  - `RECLASSIFIED`
- `reporting_path_type`
  - `AEV`
  - `SEVERE_INCIDENT`
  - `NONE`

## 2. Legal Qualification Layer

### Rework `case_cra_decision`

`case_cra_decision` is the right place for legal qualification, but it currently behaves too narrowly.

It should become the authoritative legal-decision record for:

- current reporting path
- rationale
- evidence basis
- awareness lock
- reclassification metadata

Recommended fields:

- `qualification_state`
- `reporting_path_type`
- `rationale`
- `evidence_basis`
- `awareness_locked_at`
- `decided_by`
- `decided_at`
- `reclassified_from`
- `reclassified_to`
- `reclassification_reason`

Recommended supporting table:

- `case_decision_history`

Reason:

- the new flow allows path confirmation later
- path changes must be auditable
- a case should never silently jump from `Assessment` to `Severe Incident`

## 3. Lane / Clock Layer

### Keep `case_reporting_clock` for statutory lanes

This table is already close to what we need.

It should stay limited to statutory reporting lanes:

- `EARLY_WARNING_24H`
- `NOTIFICATION_72H`
- `FINAL_REPORT`

Recommended optional extension:

- `INTERMEDIATE_REPORT`

It should not be overloaded with user-notice logic.

### Clock rules

For `AEV`:

- `24h` starts at awareness lock
- `72h` starts at awareness lock
- `Final` starts when `fix_available_at` exists
- `Final due` = `fix_available_at + 14 days`

For `Severe Incident`:

- `24h` starts at awareness lock
- `72h` starts at awareness lock
- `Final` starts when the `72h incident notification` is submitted
- `Final due` = `72h incident notification submitted at + 1 month`

### Recommended computed outputs

Each clock should return:

- `lane_type`
- `lane_status`
- `editable_now`
- `starts_at`
- `due_at`
- `due_rule_text`
- `completed_at`
- `current_package_id`

## 4. Parallel Communication Layer

### Keep `case_user_notification` as a separate table

This table should remain independent from statutory clocks.

It backs:

- user-impact notices
- workaround guidance
- support-contact messaging
- publish / send state

Recommended additional fields:

- `notice_package_id`
- `approval_state`
- `published_at`
- `published_by`
- `delivery_channel`
- `publish_target`

This lane should not unlock or block the statutory sequence.

## 5. Package Layer

### Rework `report_artifact` into a lane-bound package revision model

This is the most important backend rework.

Today `report_artifact` is already close, but the new UX requires it to behave as:

- one package revision for one lane of one case
- with both `Word` and `JSON` rendered from one canonical payload

### Recommended meaning of one `report_artifact` row

One row should represent:

- one lane
- one revision
- one canonical payload snapshot

Not:

- a loose generic report draft

### Recommended fields to add or tighten

- `lane_type`
- `package_revision`
- `supersedes_report_artifact_id`
- `artifact_role`
  - `STATUTORY_REPORT`
  - `USER_NOTICE`
  - `INTERMEDIATE_REPORT`
- `is_current_revision`
- `approved_by`
- `approval_note`
- `submitted_snapshot_locked`

### Current `report_type` reuse

Current values:

- `EARLY_WARNING_24H`
- `NOTIFICATION_72H`
- `FINAL_REPORT`
- `USER_NOTIFICATION_DRAFT`

Recommended direction:

- keep the first three
- replace `USER_NOTIFICATION_DRAFT` with a more stable `USER_NOTICE`
- add `INTERMEDIATE_REPORT` if CSIRT requests it

### Why this change matters

The new UI requires:

- each lane to show its own current package
- completed lanes to stay viewable but read-only
- re-generation to create a new revision, not overwrite old submission snapshots

## 6. Template Children

### Keep `report_required_field` and `report_narrative_block`

These can still be useful, but their role should be clarified.

Recommended use:

- `report_required_field`
  - tenant-visible checklist for the selected lane
- `report_narrative_block`
  - generated preview sections for current package revision

They should be derived from the canonical payload and current template version.

## 7. Export Layer

### Keep `report_export_job` and `report_export_file`

These already match the rule that every package must produce:

- one `JSON`
- one `Word`

Recommended rule:

- every package revision can have multiple export runs
- only the latest successful `JSON` and `Word` for the current revision should be shown in the case card
- submitted packages keep their export metadata immutable

## 8. Filing Layer

### Keep `submission_log`

This should remain the immutable filing trail.

It should be tied to the exact package revision submitted.

Use it to record:

- submission mode
- submission reference
- receipt id
- receipt hash
- receipt url
- submission state
- operator
- acknowledgement timestamps

Recommended enhancement:

- add `lane_type`
- add `package_revision`

This makes compliance review simpler and keeps the filing trail aligned with the case rail.

## 9. Workspace And Score Card Layer

### `workspace_preference`

Keep tenant-scoped preferences here only for:

- selected filters
- column layout
- collapsed panel state
- queue preference

Do not use this table for legal state.

### Score card

Do not store the score card as the source of truth.

Recommended source of truth:

- `security_case`
- `case_cra_decision`
- `case_reporting_clock`
- `case_user_notification`
- `report_artifact`
- `submission_log`

Recommended behavior:

- compute the case score card in the data-service
- optionally cache it if performance needs it later

## Tenant DB Relational Flow

```mermaid
flowchart TD
    A[security_case]
    --> B[case_cra_decision]
    --> C[case_reporting_clock]
    --> D[case_user_notification]

    A --> E[case_product_release]
    A --> F[case_reference]
    A --> G[case_timeline_event]

    C --> H[report_artifact]
    D --> H

    H --> I[report_required_field]
    H --> J[report_narrative_block]
    H --> K[report_export_job]
    K --> L[report_export_file]
    H --> M[submission_log]
```

## Backend API Alignment

The frontend should not need to assemble legal state by merging many raw lists.

The backend contract should become case-centered.

## Recommended BFF API Surface

### Queue And Case

- `GET /api/cases/queue`
  - returns filtered case rows for the queue
- `GET /api/cases/:id/card`
  - returns the full case card payload
- `POST /api/cases`
  - create intake / case
- `PATCH /api/cases/:id/qualification`
  - confirm path or keep assessment
- `PATCH /api/cases/:id/reclassify`
  - path reclassification with required reason

### Lane Editing

- `GET /api/cases/:id/lanes/:laneType`
  - returns lane form state + current package state
- `PATCH /api/cases/:id/lanes/:laneType/draft`
  - save draft fields
- `POST /api/cases/:id/lanes/:laneType/generate`
  - generate current package revision
- `POST /api/cases/:id/lanes/:laneType/approve`
  - approve current package
- `POST /api/cases/:id/lanes/:laneType/submit`
  - record filing / submission

### Notice

- `GET /api/cases/:id/user-notice`
- `PATCH /api/cases/:id/user-notice/draft`
- `POST /api/cases/:id/user-notice/generate`
- `POST /api/cases/:id/user-notice/approve`
- `POST /api/cases/:id/user-notice/publish`

### Exports

- `GET /api/packages/:id/export?format=json`
- `GET /api/packages/:id/export?format=docx`

### Score Card

- `GET /api/cases/:id/score-card`

The frontend may also receive the score card inside `GET /api/cases/:id/card` to reduce round trips.

## Recommended Data-Service Responsibilities

The data-service should own these computations:

- resolve effective legal path
- calculate lane order and lock state
- calculate statutory deadlines
- decide which lane is editable now
- decide whether final report is armed
- compute score card
- generate package payload
- create `Word` and `JSON` exports
- record submission and receipt state

## Recommended BFF Responsibilities

The BFF should own:

- role guard enforcement
- tenant routing
- frontend response normalization
- no legal rule calculation

## Role Guard Alignment

### PSIRT Manager

Can:

- create case
- qualify path
- save and approve `24h`, `72h`, and final package drafts
- open or update user notice draft

### Product Line Manager

Can:

- confirm affected product and release scope
- provide mitigation and fix-availability fields
- contribute user-notice content

### Compliance Manager

Can:

- download approved packages
- record filing through `MANUAL_SRP`
- record receipt reference
- retain submission evidence

## What Can Stay From Current Code

These existing pieces already align well:

- central tenant resolution in the BFF
- tenant DB routing in the data-service Prisma layer
- CRA role lookup from tenant `cra_team_member`
- existing product and BOM tenant data flow
- submission logging concept
- export job / file concept

## What Needs Rework

### 1. Legal Path Model

Current `case_type` and `reportability_status` are not expressive enough for the new UX.

Need:

- `qualification_state`
- `reporting_path_type`
- reclassification history

### 2. Lane-Bound Package Model

Current `report_artifact` needs clearer lane binding and versioning.

Need:

- package revision semantics
- stable current revision selection
- exact linkage to right lane and path

### 3. Case Card Aggregate

Current frontend still derives too much from fixture-shaped arrays.

Need:

- one backend aggregate for queue row
- one backend aggregate for case card
- one backend aggregate for score card

### 4. User Notice Package

Current notice flow is only partially aligned with the reporting package model.

Need:

- package generation
- `Word` and `JSON` outputs
- publish state

### 5. Intermediate Report Support

Current model does not explicitly support a requested intermediate report lane.

Need:

- optional clock
- optional package type
- optional submission path

## Score Card Backend Contract

The score card should be a computed backend object, not a frontend-only summary.

Recommended shape:

- `caseId`
- `pathType`
- `qualificationState`
- `currentEditableLane`
- `nextDeadlineAt`
- `nextDeadlineRule`
- `currentOwner`
- `openBlockers`
- `packageSummary`
- `submissionSummary`
- `userNoticeSummary`

## Score Card Computation Flow

```mermaid
flowchart TD
    A[security_case]
    --> B[qualification]
    --> C[lane state engine]

    D[report packages]
    --> E[package summary]

    F[submission_log]
    --> G[filing summary]

    H[user notice]
    --> I[notice summary]

    C --> J[score card]
    E --> J
    G --> J
    I --> J
```

## Implementation Order Recommendation

### Step 1

Align tenant schema semantics first:

- master case
- qualification state
- path type
- lane package revision model

### Step 2

Expose case-centric read APIs:

- queue
- case card
- score card

### Step 3

Expose lane-specific mutation APIs:

- save draft
- generate package
- approve package
- submit package

### Step 4

Add user-notice package generation and publishing flow.

### Step 5

Add optional intermediate-report support and notification scheduler later.

## Recommended Next Implementation Deliverable

The next concrete design task should be:

- map each proposed field here to the exact current Prisma schema
- mark `reuse`, `rename`, `add`, or `deprecate`
- then define the data-service DTOs and BFF route contracts

That will give us a controlled migration path instead of a big-bang schema rewrite.
