# CRA Article 14 Remediation Specification

## Purpose

This document defines the full remediation specification for the CRA Article 14 flow redesign.

It follows the new legal-path model:

- `Assessment`
- `Actively Exploited Vulnerability`
- `Severe Incident`

It also aligns:

- frontend UX
- backend BFF contract
- data-service responsibilities
- tenant DB model
- package generation
- filing and receipt tracking

This is the implementation blueprint to follow after schema mapping is accepted.

## Problem Statement

The current implementation has a good tenant-backed reporting backbone, but the operating model no longer matches the desired CRA flow.

Main issues:

- the UI has historically treated `14 days` like a separate workflow step instead of a final-report deadline rule
- the queue and workflow have been too report-row-centric instead of case-centric
- legal qualification is not explicit enough
- path consequence is not immediately visible to the user
- the frontend still derives too much domain state from fixture-shaped structures
- user-notice handling is not fully aligned with package generation
- package semantics are not explicit enough for revision-safe `Word` and `JSON` downloads

## Target Outcome

After remediation:

- one case opens as one case card
- one legal path controls the dynamic reporting rail
- every formal output has both `Word` and `JSON`
- completed lanes stay viewable but read-only
- future lanes stay locked
- legal deadlines are computed server-side
- the case score card is computed server-side
- filing and receipt logs are immutable and package-specific

## Scope Of This Remediation

Included:

- tenant schema adjustments
- case-centered backend contract
- lane-bound package generation
- score-card computation
- package export rules
- user-notice package alignment
- migration and rollout order

Not included in this remediation:

- external ENISA submission integration
- actual SRP API connector
- email notification sender
- push-notification inbox
- automatic EUVD / KEV ingestion

## Functional Design

## 1. Case Lifecycle

### Lifecycle states

- `New Intake`
- `Assessment`
- `AEV Active`
- `Incident Active`
- `Filing In Progress`
- `Closed`
- `Reclassified`

### Rules

- every intake starts as a case
- not every case starts as reportable
- legal path is explicitly selected and auditable
- a case may be reclassified only with reason and event history

## 2. Dynamic Lane Model

### AEV path

- `24h Early Warning`
- `72h Vulnerability Notification`
- `Final Report`
- `Affected-user Notice`

Final report rule:

- opens after `fix_available_at`
- due `14 days` later

### Severe incident path

- `24h Early Warning`
- `72h Incident Notification`
- `Final Report`
- `Affected-user Notice`

Final report rule:

- opens after `72h incident notification submitted`
- due `1 month` later

### User notice

- parallel workstream
- not a statutory unlock gate

### Optional intermediate report

- open only if authority requests it
- not default lane

## 3. Package Model

Each lane produces a package revision.

One package revision means:

- one canonical payload
- one `Word` rendering
- one `JSON` rendering
- one approval state
- zero or one filing state

Re-generation rule:

- create new revision
- do not overwrite submitted snapshot

## Architecture Responsibilities

## Frontend

Must:

- show case queue
- open one case card
- display lane state returned by backend
- save drafts
- call generate / approve / submit actions

Must not:

- compute deadline rules
- decide legal lane order
- infer path state from mixed raw arrays

## Backend BFF

Must:

- validate session
- resolve tenant
- resolve CRA role
- guard route access
- expose normalized case-centered API

Must not:

- recompute tenant legal logic
- generate package payloads

## Data-service

Must:

- own tenant persistence
- compute legal deadlines
- compute editable lane
- generate score card
- generate lane packages
- create `Word` and `JSON`
- record submission logs
- record receipt state

## API Specification

## Read APIs

### `GET /api/cases/queue`

Returns:

- one row per case
- filters by path, urgency, blocked, user-notice-open

Suggested response blocks:

- `caseId`
- `caseTitle`
- `pathType`
- `productSummary`
- `currentStep`
- `nextDeadlineAt`
- `currentOwner`
- `status`
- `badges`

### `GET /api/cases/:id/card`

Returns:

- case identity
- score card
- current rail
- current lane state
- current package summary
- user-notice summary
- receipt summary

This should be the primary case-card payload.

### `GET /api/cases/:id/lanes/:laneType`

Returns:

- lane status
- due rule
- required fields
- draft values
- current package
- latest exports

### `GET /api/cases/:id/score-card`

Can be separate or embedded in `/card`.

## Write APIs

### `POST /api/cases`

Creates intake case.

### `PATCH /api/cases/:id/qualification`

Confirms:

- `Assessment`
- `AEV`
- `Severe Incident`

### `PATCH /api/cases/:id/reclassify`

Requires:

- target path
- reason
- operator

### `PATCH /api/cases/:id/lanes/:laneType/draft`

Saves lane draft fields.

### `POST /api/cases/:id/lanes/:laneType/generate`

Generates or refreshes package revision.

### `POST /api/cases/:id/lanes/:laneType/approve`

Approves current package revision.

### `POST /api/cases/:id/lanes/:laneType/submit`

Records filing and receipt.

### `PATCH /api/cases/:id/user-notice/draft`

Saves user-notice content.

### `POST /api/cases/:id/user-notice/generate`

Generates user-notice package.

### `POST /api/cases/:id/user-notice/approve`

Approves user-notice package.

### `POST /api/cases/:id/user-notice/publish`

Marks notice as published or distributed.

## Export APIs

### `GET /api/packages/:id/export?format=docx`

Returns current `Word` file for the package revision.

### `GET /api/packages/:id/export?format=json`

Returns current `JSON` file for the package revision.

## Data-Service Aggregate Contracts

## Queue aggregate

The data-service should expose a queue-oriented aggregate instead of raw joins.

Suggested shape:

- `caseId`
- `caseKey`
- `vulnerabilityId`
- `caseTitle`
- `pathType`
- `severity`
- `productSummary`
- `currentLane`
- `nextDeadlineAt`
- `currentOwner`
- `statusLabel`
- `openBlockerCount`
- `userNoticeOpen`

## Case card aggregate

Suggested shape:

- `case`
- `qualification`
- `rail`
- `scoreCard`
- `selectedLane`
- `selectedPackage`
- `userNotice`
- `receiptSummary`
- `helpContext`

## Score-card aggregate

Suggested shape:

- `pathType`
- `currentLegalState`
- `currentEditableStep`
- `nextDeadlineAt`
- `nextDeadlineRule`
- `currentOwner`
- `openBlockers`
- `availablePackages`
- `submissionSummary`
- `userNoticeSummary`

## Migration Specification

## Schema migration strategy

Use forward-compatible additive migrations first.

### Phase 1: additive schema

- add path and qualification fields
- add package revision fields
- add user-notice package linkage fields
- keep old fields

### Phase 2: service remapping

- data-service switches to new source of truth
- BFF exposes new case-centered routes
- frontend reads new aggregates

### Phase 3: cleanup

- deprecate old wizard-stage logic
- deprecate raw report-row assumptions
- archive no-longer-used compatibility fields if desired

## Data migration behavior

### Existing reportable cases

Map by current `case_type`:

- `ACTIVELY_EXPLOITED_VULNERABILITY` -> `reporting_path_type = AEV`
- `SEVERE_INCIDENT` -> `reporting_path_type = SEVERE_INCIDENT`
- `OTHER_VULNERABILITY` -> `reporting_path_type = NONE`, `qualification_state = ASSESSMENT`

### Existing clocks

Keep:

- `24h`
- `72h`
- `final`

Recompute:

- `lane_state`
- `editable_now`
- `due_rule_text`

### Existing report artifacts

Map:

- `report_sequence` -> `package_revision`
- current approved / submitted rows -> marked read-only snapshots
- current user notice drafts -> moved logically to notice package role

### Existing submission logs

Keep immutable.

Add:

- derived `lane_type`
- derived `package_revision` if possible

## Validation Specification

## Path validation

- no statutory package generation while case is still `ASSESSMENT`
- `AEV Final Report` cannot be opened before `fix_available_at`
- `Severe Incident Final Report` cannot be opened before `72h incident notification` submission

## Lane validation

- only the current lane may be edited
- completed lane is read-only
- future lane is locked

## Package validation

- package generation blocked when required fields are missing
- approval blocked when no current package revision exists
- submit blocked when package is not approved

## Role validation

- only PSIRT can qualify path
- only authorized roles can save lane drafts
- only compliance can record filing receipt
- owner fields must resolve to tenant CRA members, not free text

## Audit Specification

Every major action should create an auditable timeline event:

- intake created
- qualification decided
- case reclassified
- package generated
- package approved
- package submitted
- receipt recorded
- user notice published

If dedicated audit tables are not added immediately, at minimum:

- use `case_timeline_event`
- use immutable `submission_log`
- add decision history

## Rollout Specification

## Recommended implementation order

1. schema add-only migration
2. data-service lane and score-card engine
3. new case-centered read APIs
4. package revision generation and export alignment
5. new write APIs for qualification, lane draft, approval, submission
6. frontend adoption
7. cleanup and deprecation pass

## Release strategy

### Release A

- backend / tenant schema ready
- old frontend still usable

### Release B

- new queue and case-card APIs in use

### Release C

- old obligation-row flow removed

## Backward Compatibility Rules

- do not delete existing `security_case` rows
- do not overwrite existing submitted artifacts
- do not drop current filing logs
- keep current `report_id` values valid
- keep `MANUAL_SRP` as the submission default

## Risk Register

### Risk 1

Current frontend still depends on fixture-shaped arrays.

Mitigation:

- expose backend aggregates that mirror final UI sections directly

### Risk 2

Current `case_type` semantics are overloaded.

Mitigation:

- add path and qualification fields instead of rewriting all old values first

### Risk 3

Existing user-notice flow is under-specified.

Mitigation:

- align notice package with same revision and export model as reports

### Risk 4

Existing report approvals may not cleanly map to revisions.

Mitigation:

- preserve existing rows as revision `1`
- start new immutable revision behavior from migration forward

## Acceptance Criteria

This remediation is complete when:

- one case opens as one case card
- path decision clearly controls the rail
- `14 days` and `1 month` exist only as deadline rules
- every formal output has both `Word` and `JSON`
- backend returns computed queue / card / score-card aggregates
- tenant DB is the source of truth for all CRA business data
- filing and receipts are stored as package-specific immutable history

## Recommended Next Deliverable

After this remediation specification is accepted, the next concrete implementation document should be:

- DTO and endpoint contract mapping
- exact Prisma migration plan
- frontend payload adoption plan
