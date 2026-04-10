# CRA Article 14 Prisma Migration Plan

## Purpose

This document defines the exact Prisma migration plan for the CRA Article 14 redesign.

The goal is to move from the current tenant-backed reporting foundation to the new:

- case-centered model
- explicit legal-path qualification
- lane-bound package revision model
- package-specific `Word` and `JSON` outputs
- server-computed score card

This plan is intentionally forward-compatible. It avoids destructive changes in the first pass.

## Migration Strategy

Use three schema phases:

1. `additive compatibility migration`
2. `service cutover migration`
3. `cleanup migration`

Do not start with destructive renames or table replacement.

## Phase 1: Additive Compatibility Migration

### Goal

Add the new source-of-truth fields without breaking the existing runtime.

### Tables to change

#### `security_case`

Add:

- `case_title TEXT NULL`
- `case_summary TEXT NULL`
- `intake_source_type TEXT NULL`
- `intake_received_at TIMESTAMPTZ NULL`
- `source_contact TEXT NULL`
- `source_summary TEXT NULL`
- `qualification_state TEXT NOT NULL DEFAULT 'ASSESSMENT'`
- `reporting_path_type TEXT NOT NULL DEFAULT 'NONE'`
- `current_lane_type TEXT NULL`
- `current_owner_user_id TEXT NULL`
- `next_deadline_rule TEXT NULL`
- `reclassified_flag BOOLEAN NOT NULL DEFAULT FALSE`
- `reclassification_reason TEXT NULL`

Indexes:

- `(tenant_id, qualification_state, updated_at DESC)`
- `(tenant_id, reporting_path_type, next_due_at)`
- `(tenant_id, current_lane_type, next_due_at)`

#### `case_cra_decision`

Add:

- `qualification_state TEXT NULL`
- `reporting_path_type TEXT NULL`
- `evidence_basis TEXT NULL`
- `reclassified_from TEXT NULL`
- `reclassified_to TEXT NULL`
- `reclassification_reason TEXT NULL`
- `decided_by_user_id TEXT NULL`

Keep existing fields for compatibility.

#### `case_reporting_clock`

Add:

- `lane_state TEXT NULL`
- `editable_now BOOLEAN NOT NULL DEFAULT FALSE`
- `current_package_id TEXT NULL`
- `sequence_order INT NOT NULL DEFAULT 0`

Indexes:

- `(tenant_id, security_case_id, sequence_order)`
- `(tenant_id, lane_state, due_at)`
- `(tenant_id, editable_now, due_at)`

#### `case_user_notification`

Add:

- `notice_package_id TEXT NULL`
- `approval_state TEXT NULL`
- `publish_state TEXT NULL`
- `published_at TIMESTAMPTZ NULL`
- `published_by_user_id TEXT NULL`
- `owner_user_id TEXT NULL`

Index:

- `(tenant_id, publish_state, due_at)`

#### `report_artifact`

Add:

- `lane_type TEXT NULL`
- `package_role TEXT NOT NULL DEFAULT 'STATUTORY_REPORT'`
- `package_revision INT NOT NULL DEFAULT 1`
- `is_current_revision BOOLEAN NOT NULL DEFAULT TRUE`
- `supersedes_report_artifact_id TEXT NULL`
- `approved_by_user_id TEXT NULL`
- `approval_note TEXT NULL`
- `submitted_snapshot_locked BOOLEAN NOT NULL DEFAULT FALSE`

Indexes:

- `(tenant_id, security_case_id, lane_type, is_current_revision)`
- `(tenant_id, report_type, status, created_at DESC)`
- `(tenant_id, package_role, is_current_revision)`

#### `submission_log`

Add:

- `lane_type TEXT NULL`
- `package_revision INT NULL`
- `recorded_by_user_id TEXT NULL`

Indexes:

- `(tenant_id, security_case_id, lane_type, submitted_at DESC)`
- `(tenant_id, report_artifact_id, submitted_at DESC)`

#### `report_export_job`

Add:

- `package_revision INT NULL`

#### `report_export_file`

Add:

- `package_revision INT NULL`
- `is_current_for_revision BOOLEAN NOT NULL DEFAULT TRUE`

### New tables to add

#### `case_decision_history`

Purpose:

- immutable audit trail for qualification and reclassification

Recommended fields:

- `id`
- `tenant_id`
- `security_case_id`
- `from_qualification_state`
- `to_qualification_state`
- `from_reporting_path_type`
- `to_reporting_path_type`
- `reason`
- `evidence_basis`
- `decided_by_user_id`
- `decided_at`

Indexes:

- `(tenant_id, security_case_id, decided_at DESC)`

#### `lane_draft_state`

Purpose:

- isolate editable lane draft fields from approved package snapshots

Recommended fields:

- `id`
- `tenant_id`
- `security_case_id`
- `lane_type`
- `draft_json JSONB`
- `updated_by_user_id`
- `updated_at`

Unique key:

- `(tenant_id, security_case_id, lane_type)`

This avoids overloading `draft_payload_json` on historical package rows.

#### `user_notice_delivery_log`

Purpose:

- retain publish/distribution history separately from statutory submission log

Recommended fields:

- `id`
- `tenant_id`
- `security_case_id`
- `report_artifact_id`
- `delivery_channel`
- `delivery_target`
- `published_at`
- `published_by_user_id`
- `status`
- `notes`

## Phase 1 Backfill Rules

### `security_case`

Backfill:

- `qualification_state`
  - `ACTIVELY_EXPLOITED_VULNERABILITY` -> `REPORTABLE`
  - `SEVERE_INCIDENT` -> `REPORTABLE`
  - `OTHER_VULNERABILITY` -> `ASSESSMENT`
- `reporting_path_type`
  - `ACTIVELY_EXPLOITED_VULNERABILITY` -> `AEV`
  - `SEVERE_INCIDENT` -> `SEVERE_INCIDENT`
  - `OTHER_VULNERABILITY` -> `NONE`
- `intake_source_type` from `discovery_source`
- `current_owner_user_id` from current `owner_team` if it resolves to an active CRA member email
- `case_title`
  - use `vulnerability_id` if present
  - otherwise `case_key`
- `case_summary`
  - use existing `awareness_basis`

### `case_cra_decision`

Backfill:

- `qualification_state`
  - `reportable = true` -> `REPORTABLE`
  - `reportable = false` -> `ASSESSMENT`
- `reporting_path_type`
  - infer from linked `security_case.case_type`
- `evidence_basis` from existing `evidence`
- `decided_by_user_id` from existing `approved_by`

### `case_reporting_clock`

Backfill:

- `lane_state`
  - `submitted_at is not null` -> `SUBMITTED`
  - `completed_at is not null` -> `READ_ONLY`
  - `state = ACTIVE` -> `READY`
  - `state = PENDING` -> `LOCKED`
  - `state = DONE` -> `READ_ONLY`
  - `state = NOT_NEEDED` -> `NOT_REQUIRED`
- `sequence_order`
  - `EARLY_WARNING_24H` -> `10`
  - `NOTIFICATION_72H` -> `20`
  - `FINAL_REPORT` -> `30`

### `report_artifact`

Backfill:

- `lane_type` from `report_type`
- `package_role`
  - `USER_NOTIFICATION_DRAFT` -> `USER_NOTICE`
  - everything else -> `STATUTORY_REPORT`
- `package_revision` from existing `report_sequence`
- `approved_by_user_id`
  - initially null if exact owner is unknown
- `submitted_snapshot_locked`
  - true when `submitted_at` exists

### `submission_log`

Backfill:

- `lane_type` from linked `report_artifact.lane_type`
- `package_revision` from linked `report_artifact.package_revision`
- `recorded_by_user_id` from `owner` if it resolves to a CRA member email

## Phase 2: Service Cutover Migration

### Goal

Switch the data-service and BFF to use the new source-of-truth fields.

### Service changes expected in this phase

- stop deriving path only from `case_type`
- stop deriving legal readiness only from `reportability_status`
- start computing score card from:
  - `security_case`
  - `case_cra_decision`
  - `case_reporting_clock`
  - `case_user_notification`
  - `report_artifact`
  - `submission_log`
- start using `lane_draft_state` for editable lane payloads
- treat `report_artifact` as immutable package revisions

### No destructive DB change yet

Keep old columns and old relations until frontend cutover is stable.

## Phase 3: Cleanup Migration

### Goal

Remove obsolete assumptions after the new flow is stable in UAT.

### Candidates for deprecation or removal

#### `security_case`

Candidate legacy columns:

- `next_statutory_deadline_text`
- `reportability_status`

#### `case_cra_decision`

Candidate legacy columns:

- `classification`
- `reportable`
- `evidence`
- `approved_by`

#### `case_workflow_stage`

Likely to become obsolete as a source of truth.

Recommendation:

- stop writing to it first
- remove only after frontend and reporting services no longer read it

## Recommended Prisma Schema Additions

### New enums

Add as Prisma enums only when ready to standardize:

- `QualificationState`
- `ReportingPathType`
- `LaneState`
- `PackageRole`
- `NoticePublishState`

If rollout risk is high, use `TEXT` first and enforce at service layer.

## Migration Files Recommendation

Suggested sequence:

1. `20260407_article14_phase1_additive_case_path_and_package_revision`
2. `20260407_article14_phase1_backfill_case_path_and_lane_fields`
3. `20260408_article14_phase2_add_lane_draft_and_decision_history`
4. `202604xx_article14_phase3_cleanup_legacy_fields`

## Data Integrity Rules

- every `report_artifact` revision must keep immutable historical content once submitted
- every `submission_log` row remains immutable
- every `case_decision_history` row remains immutable
- only one `is_current_revision = true` row per:
  - `(tenant_id, security_case_id, lane_type, package_role)`

## Foreign Key Recommendations

Add foreign keys when phase 1 is stable:

- `case_reporting_clock.current_package_id -> report_artifact.id`
- `case_user_notification.notice_package_id -> report_artifact.id`
- `report_artifact.supersedes_report_artifact_id -> report_artifact.id`

## Rollback Consideration

Phase 1 is additive and low-risk to roll back at service level because old fields remain.

Do not do cleanup migration until:

- new BFF APIs are in production
- frontend no longer relies on old fixture-shaped report state
- UAT confirms package revisions and filing history are stable

## Acceptance Criteria

The Prisma migration plan is ready to implement when:

- all required add-only columns are agreed
- all new tables are agreed
- backfill rules are agreed
- package revision uniqueness rule is agreed
- no destructive rename is required in phase 1
