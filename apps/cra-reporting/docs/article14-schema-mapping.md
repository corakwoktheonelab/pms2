# CRA Article 14 Schema Mapping

## Purpose

This document maps the current CRA tenant schema to the redesigned Article 14 operating model.

The goal is to answer, table by table and field by field:

- what can be reused
- what should be renamed logically
- what must be added
- what should be deprecated
- what should remain in the central DB versus the tenant DB

This is the bridge between the UX redesign and the implementation phase.

## Mapping Labels

- `reuse`
- `reuse with new meaning`
- `add`
- `rename logically`
- `deprecate`

`rename logically` means the physical DB column can remain for now, but the service contract and future migration path should treat it as a new concept.

## Central DB Mapping

### `cra_user_tenant_access`

Status:

- `reuse`

Why:

- still the right central table for cross-tenant CRA access
- still belongs in the central DB

No Article 14 business data should move here.

### `cra_workspace_preference`

Status:

- `reuse with narrow scope`

Use only for:

- shell-level defaults
- last selected company for central users
- launcher preferences if needed

Do not use for:

- case state
- legal path
- report package progress

## Tenant DB Mapping Summary

| Current table | Target role | Mapping |
|---|---|---|
| `cra_team_member` | tenant CRA role directory | reuse |
| `product_release` | affected product scope | reuse |
| `bom_document` | SBOM / HBOM source record | reuse |
| `bom_baseline` | baseline / scan scope | reuse |
| `security_case` | master case | reuse with new meaning |
| `case_cra_decision` | legal path qualification | reuse with rework |
| `case_reporting_clock` | statutory lane clock | reuse with rework |
| `case_user_notification` | parallel user notice lane | reuse with rework |
| `report_artifact` | lane-bound package revision | reuse with rework |
| `submission_log` | immutable filing trail | reuse with rework |
| `report_export_job` | package export run | reuse |
| `report_export_file` | generated Word / JSON file | reuse |
| `workspace_preference` | tenant UI preferences | reuse |
| `case_workflow_stage` | old wizard stage helper | deprecate |
| `case_public_advisory` | public advisory track | reuse later / out of main scope |
| `case_timeline_event` | audit-friendly event timeline | reuse |
| `case_reference` | external and source references | reuse |
| `case_product_release` | affected release linkage | reuse |
| `case_bom_baseline` | affected BOM linkage | reuse |

## New Enum / Logical Domain Mapping

## Current Enums That Can Stay

- `CaseSeverity`
- `ReportSubmissionMode`
- `ReportExportFormat`
- `ReportExportJobStatus`
- `CraTeamRole`

## Current Enums That Need Logical Rework

### `CaseType`

Current values:

- `ACTIVELY_EXPLOITED_VULNERABILITY`
- `SEVERE_INCIDENT`
- `OTHER_VULNERABILITY`

Problem:

- this mixes intake type and legal path

Recommendation:

- keep `CaseType` temporarily for backward compatibility
- add new path and qualification fields instead of overloading `CaseType`

### `ReportingClockType`

Current values:

- `EARLY_WARNING_24H`
- `NOTIFICATION_72H`
- `FINAL_REPORT`

Recommendation:

- reuse
- optional later addition: `INTERMEDIATE_REPORT`

### `ReportArtifactType`

Current values:

- `EARLY_WARNING_24H`
- `NOTIFICATION_72H`
- `FINAL_REPORT`
- `USER_NOTIFICATION_DRAFT`

Recommendation:

- reuse the first three
- logically rename `USER_NOTIFICATION_DRAFT` to `USER_NOTICE`
- later optional add `INTERMEDIATE_REPORT`

## New Logical Enums To Add

These can be real DB enums later or validated service-level strings first.

### `QualificationState`

- `ASSESSMENT`
- `REPORTABLE`
- `CLOSED`
- `RECLASSIFIED`

### `ReportingPathType`

- `AEV`
- `SEVERE_INCIDENT`
- `NONE`

### `LaneState`

- `LOCKED`
- `READY`
- `IN_DRAFT`
- `PENDING_APPROVAL`
- `APPROVED`
- `SUBMITTED`
- `READ_ONLY`
- `NOT_REQUIRED`

### `PackageRole`

- `STATUTORY_REPORT`
- `USER_NOTICE`
- `INTERMEDIATE_REPORT`

## Field Mapping: `security_case`

### Current role

Current `security_case` is already the closest thing to a master case.

### Target role

It should become the authoritative master case for:

- intake
- path qualification status
- current editable lane
- next deadline
- owner summary

### Field mapping

| Current field | Mapping | Notes |
|---|---|---|
| `id` | reuse | primary key stays |
| `tenant_id` | reuse | stays tenant-scoped |
| `case_key` | reuse | internal human-readable case key |
| `vulnerability_id` | reuse | internal vulnerability tracking id |
| `severity` | reuse | still needed |
| `status` | reuse with new meaning | should become high-level case status, not lane state |
| `reportability_status` | rename logically | replace with `qualification_state` summary |
| `awareness_at` | reuse | source / awareness timestamp |
| `awareness_locked_at` | reuse | remains important legal timestamp |
| `awareness_basis` | reuse | legal and evidentiary note |
| `awareness_confirmed_at` | reuse | still useful |
| `awareness_confirmed_by` | reuse | still useful |
| `triage_at` | reuse | still useful |
| `next_statutory_deadline_text` | deprecate | replace with computed score-card field |
| `owner_team` | rename logically | replace in service contract with `current_owner_user_id` or current owner summary |
| `case_type` | reuse with new meaning | broad case family only, not full legal path |
| `discovery_source` | rename logically | map to `intake_source_type` |
| `main_establishment_country_code` | reuse | still needed for filing |
| `coordinating_csirt_code` | reuse | still needed for filing |
| `reporting_route` | reuse | still needed, default `CRA_SRP` / `MANUAL_SRP` path |
| `exploitability_summary` | reuse | evidence summary field |
| `customer_impact_summary` | reuse | impact field |
| `mitigation_plan` | reuse | current mitigation summary |
| `workaround` | reuse | current workaround summary |
| `fix_available_at` | reuse | key trigger for AEV final report |
| `incident_notification_submitted_at` | reuse | key trigger for severe-incident final report |
| `communication_status` | reuse with new meaning | should summarize user-notice rail state |
| `authority_status` | reuse with new meaning | should summarize statutory filing state |
| `evidence_status` | reuse | still useful |
| `next_action` | reuse | UI helper summary |
| `next_due_at` | reuse | still useful, but should become computed and consistent |
| `created_at` | reuse | stays |
| `updated_at` | reuse | stays |

### Fields to add

- `case_title`
- `case_summary`
- `intake_received_at`
- `source_contact`
- `source_summary`
- `qualification_state`
- `reporting_path_type`
- `current_lane_type`
- `current_owner_user_id`
- `next_deadline_rule`
- `reclassified_flag`
- `reclassification_reason`

### Recommendation

Keep `security_case` and expand it. Do not replace it with a new table.

## Field Mapping: `case_cra_decision`

### Current role

- classification
- reportable
- rationale
- evidence

### Target role

This should become the formal legal-path qualification record.

### Current field mapping

| Current field | Mapping | Notes |
|---|---|---|
| `id` | reuse | stays |
| `tenant_id` | reuse | stays |
| `security_case_id` | reuse | one current decision per case |
| `classification` | rename logically | becomes legal path decision summary |
| `reportable` | rename logically | replace with `qualification_state` and `reporting_path_type` |
| `rationale` | reuse | stays |
| `evidence` | rename logically | becomes `evidence_basis` |
| `approved_by` | rename logically | becomes `decided_by` |
| `decided_at` | reuse | stays |
| `awareness_locked_at` | reuse | stays |

### Fields to add

- `qualification_state`
- `reporting_path_type`
- `reclassified_from`
- `reclassified_to`
- `reclassification_reason`

### Supporting table to add

- `case_decision_history`

Reason:

- current table only stores one current decision
- redesigned flow needs historical audit trail

## Field Mapping: `case_reporting_clock`

### Current role

- statutory timing records

### Target role

- authoritative lane timing and lock state for statutory outputs

### Current field mapping

| Current field | Mapping | Notes |
|---|---|---|
| `id` | reuse | stays |
| `tenant_id` | reuse | stays |
| `security_case_id` | reuse | stays |
| `clock_type` | reuse | lane type |
| `state` | rename logically | should map to richer `lane_state` |
| `owner` | rename logically | should become owner user identity, not free text |
| `starts_at` | reuse | stays |
| `due_at` | reuse | stays |
| `internal_target_at` | reuse | stays |
| `due_text` | reuse | still useful for UI |
| `submitted_at` | reuse | stays |
| `overdue_at` | reuse | stays |
| `legal_basis` | reuse | stays |
| `completed_at` | reuse | stays |
| `detail` | reuse | human explanation |

### Fields to add

- `lane_state`
- `editable_now`
- `current_package_id`
- `sequence_order`

### Recommendation

Reuse this table strongly. It already fits the new model better than most of the current schema.

## Field Mapping: `case_user_notification`

### Current role

- lightweight user-notice workflow row

### Target role

- parallel user-notice lane with package generation and publish tracking

### Current field mapping

| Current field | Mapping | Notes |
|---|---|---|
| `id` | reuse | stays |
| `tenant_id` | reuse | stays |
| `security_case_id` | reuse | stays |
| `state` | rename logically | should align with `lane_state` |
| `owner` | rename logically | should map to owner user identity |
| `target` | reuse with new meaning | audience / publish target |
| `channel` | reuse | delivery channel |
| `due_at` | reuse | optional timing |
| `due_text` | reuse | UI helper |
| `completed_at` | reuse | stays |
| `approved_by` | reuse | stays |
| `detail` | reuse | freeform summary |

### Fields to add

- `notice_package_id`
- `published_at`
- `published_by`
- `approval_state`
- `publish_state`

### Recommendation

Keep the table, but connect it to package generation instead of treating it as a pure draft state record.

## Field Mapping: `report_artifact`

### Current role

- general reporting artefact storage

### Target role

- one lane-bound package revision

### Current field mapping

| Current field | Mapping | Notes |
|---|---|---|
| `id` | reuse | package revision id |
| `tenant_id` | reuse | stays |
| `security_case_id` | reuse | stays |
| `report_type` | reuse with rework | should map to lane type plus package role |
| `report_id` | reuse | human-readable report id |
| `report_sequence` | rename logically | becomes package revision number |
| `status` | rename logically | package status |
| `report_language` | reuse | stays |
| `report_schema_version` | reuse | stays |
| `template_version` | reuse | stays |
| `deadline_text` | reuse | UI helper |
| `deadline_at` | reuse | stays |
| `authority_scope` | reuse | stays |
| `owner` | rename logically | owner user id / package owner |
| `package_readiness` | reuse | stays useful |
| `summary` | reuse | package summary |
| `submission_mode` | reuse | stays |
| `draft_payload_json` | reuse | editable payload state |
| `canonical_payload_json` | reuse | approved / export source |
| `approved_at` | reuse | stays |
| `submitted_at` | reuse | stays |
| `external_submission_reference` | reuse | stays |
| `receipt_url` | reuse | stays |
| `created_at` | reuse | stays |
| `updated_at` | reuse | stays |

### Fields to add

- `lane_type`
- `package_role`
- `package_revision`
- `is_current_revision`
- `supersedes_report_artifact_id`
- `approved_by`
- `approval_note`
- `submitted_snapshot_locked`

### Current `report_type` mapping recommendation

| Current value | Target |
|---|---|
| `EARLY_WARNING_24H` | reuse |
| `NOTIFICATION_72H` | reuse |
| `FINAL_REPORT` | reuse |
| `USER_NOTIFICATION_DRAFT` | rename logically to `USER_NOTICE` |

### Future optional addition

- `INTERMEDIATE_REPORT`

## Field Mapping: `report_required_field`

Status:

- `reuse`

Recommended role:

- generated checklist for the currently selected package revision

Possible addition:

- `field_key`
- `field_group`
- `blocking`

## Field Mapping: `report_narrative_block`

Status:

- `reuse`

Recommended role:

- rendered preview sections for the package revision

Possible addition:

- `block_key`
- `source_field_keys`

## Field Mapping: `submission_log`

### Current role

- immutable filing trail

### Target role

- exact filing and receipt record for one package revision

### Current field mapping

| Current field | Mapping | Notes |
|---|---|---|
| `id` | reuse | stays |
| `tenant_id` | reuse | stays |
| `security_case_id` | reuse | stays |
| `report_artifact_id` | reuse | direct package link |
| `artefact_type` | rename logically | should align with lane / package type |
| `destination` | reuse | stays |
| `submission_channel` | reuse | stays |
| `target_endpoint` | reuse | stays |
| `submitted_at` | reuse | stays |
| `submitted_text` | reuse | operator note |
| `acknowledged_at` | reuse | stays |
| `acknowledged_text` | reuse | stays |
| `receipt_id` | reuse | stays |
| `platform_reference` | reuse | stays |
| `receipt_hash` | reuse | stays |
| `status` | reuse | stays |
| `owner` | rename logically | operator user identity |
| `response_summary` | reuse | stays |
| `notes` | reuse | stays |

### Fields to add

- `lane_type`
- `package_revision`
- `recorded_by_user_id`

## Field Mapping: `report_export_job`

Status:

- `reuse`

Recommended role:

- one export execution for one package revision and one format

Fields that already fit:

- `export_format`
- `status`
- `template_version`
- `payload_hash`
- `started_at`
- `completed_at`
- `error_message`

### Recommended additions

- `package_revision`

## Field Mapping: `report_export_file`

Status:

- `reuse`

Recommended role:

- generated artifact file metadata for a package revision

Fields already fit well.

### Recommended additions

- `package_revision`
- `is_current_for_revision`

## Field Mapping: `workspace_preference`

Status:

- `reuse with narrow scope`

Allowed use:

- filters
- column choices
- collapsed panels
- case queue sort order

Do not use for:

- reporting path
- package state
- legal deadline logic

## Field Mapping: `case_workflow_stage`

Status:

- `deprecate`

Reason:

- the redesigned flow uses computed lane state from clocks and package status
- this table reflects old wizard-state logic and duplicates the new lane model

Migration direction:

- keep read-only for backward compatibility if needed
- stop using as source of truth

## Field Mapping: `case_timeline_event`

Status:

- `reuse`

Use for:

- intake created
- qualification decided
- path reclassified
- package approved
- package submitted
- receipt recorded
- user notice published

## Field Mapping: `case_reference`

Status:

- `reuse`

Use for:

- source reference ids
- CVE ids
- authority case refs
- public advisory refs
- customer ticket refs

## Field Mapping: `case_public_advisory`

Status:

- `reuse later`

Reason:

- useful for future public advisory / bulletin flow
- not required for the first Article 14 rework slice

## DTO Mapping Summary

### Current DTOs needing redesign

| Current DTO | Issue | Recommendation |
|---|---|---|
| `CreateSecurityCaseDto` | mixes intake creation and legal qualification too early | split into intake create + qualification update |
| `ReclassifySecurityCaseDto` | only changes `caseType` and has no reason | require target path + reason + operator |
| `ApproveReportArtifactDto` | report-id oriented, not lane/package revision oriented | convert to lane-bound package approval DTO |
| `SubmitReportArtifactDto` | package-oriented but still report-id centric | extend with package revision / filing receipt semantics |

## Recommended New DTO Set

- `CreateCaseIntakeDto`
- `QualifyCasePathDto`
- `ReclassifyCasePathDto`
- `SaveLaneDraftDto`
- `GenerateLanePackageDto`
- `ApproveLanePackageDto`
- `SubmitLanePackageDto`
- `SaveUserNoticeDraftDto`
- `ApproveUserNoticePackageDto`
- `PublishUserNoticePackageDto`

## Migration Priority

### First migration slice

- add new path and qualification fields
- add new package-revision fields
- add new user-notice package linkage fields
- keep old fields for compatibility

### Second migration slice

- migrate service contract to case-centered API
- stop using deprecated fields in frontend and BFF

### Third migration slice

- drop or archive old wizard-stage dependency
- clean old report-first assumptions

## Recommended Final Source Of Truth

| Concern | Source of truth |
|---|---|
| tenant access | central `cra_user_tenant_access` |
| current legal path | `case_cra_decision` |
| current deadlines | `case_reporting_clock` |
| current user notice state | `case_user_notification` |
| current package state | `report_artifact` |
| actual filing trail | `submission_log` |
| exported files | `report_export_file` |
| case summary view | computed service aggregate |
