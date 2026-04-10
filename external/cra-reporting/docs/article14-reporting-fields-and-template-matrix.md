# CRA Article 14 Reporting Fields And Template Matrix

## Purpose

This document defines the field model, output model, and package-generation rules for the redesigned CRA Article 14 reporting flow.

It is intended to support the next implementation step, where the backend and tenant DB must align with the UX and the legal reporting model.

This document assumes:

- one `master case`
- one selected legal path per active case
- one dynamic statutory reporting rail
- one parallel affected-user notice rail
- one canonical payload per output lane
- one downloadable `Word` package and one downloadable `JSON` package for every formal output

## Legal Paths

### Path A: Actively Exploited Vulnerability

Use this path only when there is reliable evidence that a malicious actor has exploited the vulnerability.

Statutory outputs:

- `24h Early Warning`
- `72h Vulnerability Notification`
- `Final Report`

Final-report due rule:

- `14 days after a corrective or mitigating measure is available`

### Path B: Severe Incident

Use this path only when the incident has a severe impact on the security of the product with digital elements.

Statutory outputs:

- `24h Early Warning`
- `72h Incident Notification`
- `Final Report`

Final-report due rule:

- `1 month after the 72h incident notification is submitted`

### Assessment-Only State

This is not a statutory Article 14 output path.

Use this state when:

- the intake is credible
- evidence still needs validation
- the case is not yet legally qualified as an actively exploited vulnerability or a severe incident

Outputs:

- no Article 14 package yet
- internal review state only

## Design Principles

- `14 days` and `1 month` are deadline rules, not separate steps
- a `CVE`, `scanner hit`, `customer report`, `news item`, or `authority notice` is only an intake source
- the system must not assume that every intake source is automatically an Article 14 mandatory report
- `Affected-user notice` is a parallel communication rail, not a statutory report lane
- each formal lane must generate both `Word` and `JSON`

## Master Case Model

Each case should expose the following top-level sections.

### Case Identity

- `case_id`
- `case_title`
- `case_summary`
- `tenant_company_code`
- `path_type`
- `case_status`
- `created_at`
- `created_by`
- `current_owner`
- `current_step`
- `next_deadline_at`
- `reclassified_flag`
- `reclassification_reason`

### Intake Metadata

- `intake_source_type`
- `intake_received_at`
- `intake_reference_id`
- `source_contact`
- `source_summary`
- `awareness_at`
- `awareness_basis`
- `evidence_confidence`

### Product Scope

- `product_family`
- `product_name`
- `product_model`
- `release_version`
- `affected_region`
- `affected_customer_segment`
- `linked_sbom_id`
- `linked_hbom_id`

### Role Ownership

- `psirt_owner_user_id`
- `product_owner_user_id`
- `compliance_owner_user_id`
- `notice_owner_user_id`

### Legal Qualification

- `qualification_state`
- `aev_confirmed`
- `severe_incident_confirmed`
- `qualification_note`
- `malicious_exploitation_evidence`
- `incident_severity_basis`

### Delivery State

- `current_lane`
- `lane_status_map`
- `available_package_ids`
- `receipt_state`
- `user_notice_state`
- `intermediate_report_requested`

## Lane Model

Each case can expose these lane types:

- `early_warning_24h`
- `notification_72h`
- `final_report`
- `affected_user_notice`
- `intermediate_report` if requested by CSIRT

Each lane should have:

- `lane_id`
- `lane_type`
- `path_type`
- `lane_status`
- `due_rule_text`
- `due_at`
- `editable_now`
- `approval_required`
- `submission_required`
- `current_package_id`

## Lane State Dictionary

- `LOCKED`
- `READY`
- `IN_DRAFT`
- `PENDING_APPROVAL`
- `APPROVED`
- `SUBMITTED`
- `READ_ONLY`
- `NOT_REQUIRED`

## Artefact Model

Each formal output package should be a lane-bound artefact.

### Artefact Core

- `package_id`
- `report_id` or `notice_id`
- `case_id`
- `lane_type`
- `path_type`
- `template_version`
- `artifact_status`
- `canonical_payload_version`
- `generated_at`
- `generated_by`
- `approved_at`
- `approved_by`
- `submitted_at`
- `submitted_by`

### Export Set

- `json_file_id`
- `json_file_name`
- `json_generated_at`
- `word_file_id`
- `word_file_name`
- `word_generated_at`

### Filing State

- `submission_mode`
- `submission_reference`
- `receipt_id`
- `receipt_url`
- `receipt_hash`
- `receipt_recorded_at`
- `receipt_recorded_by`

## Required Outputs By Lane

| Lane | Word | JSON | Approval | Filing |
|---|---|---|---|---|
| 24h Early Warning | required | required | yes | yes |
| 72h Vulnerability Notification | required | required | yes | yes |
| 72h Incident Notification | required | required | yes | yes |
| Final Report | required | required | yes | yes |
| Affected-user Notice | required | required | yes | optional publish workflow |
| Intermediate Report | required | required | yes | yes if authority requests submission |

## Intake Wizard Field Matrix

### Step 1: Intake Source

Required fields:

- `intake_source_type`
- `intake_received_at`
- `source_summary`

Recommended fields:

- `intake_reference_id`
- `source_contact`

### Step 2: Affected Scope

Required fields:

- `product_name` or `unknown_product_flag`
- `release_version` or `unknown_release_flag`

Recommended fields:

- `product_family`
- `affected_region`
- `affected_customer_segment`
- `linked_sbom_id`
- `linked_hbom_id`

### Step 3: Awareness And Evidence

Required fields:

- `awareness_at`
- `awareness_basis`
- `evidence_confidence`

Recommended fields:

- `malicious_exploitation_evidence`
- `incident_severity_basis`
- `product_impact_summary`

### Step 4: Path Decision

Required fields:

- `qualification_state`
- `qualification_note`

Allowed values:

- `ASSESSMENT`
- `ACTIVELY_EXPLOITED_VULNERABILITY`
- `SEVERE_INCIDENT`

### Step 5: Ownership And Next Action

Required fields:

- `psirt_owner_user_id`

Conditionally required:

- `product_owner_user_id`
- `compliance_owner_user_id`
- `next_review_due_at` if `ASSESSMENT`

## 24h Early Warning Field Matrix

Required fields:

- `awareness_at`
- `product_scope_summary`
- `member_states_scope_if_known`
- `suspected_unlawful_or_malicious_act`
- `initial_event_summary`
- `sensitivity_flag`
- `psirt_approval_note`

Generated package items:

- `report_id`
- `case_id`
- `path_type`
- `awareness_at`
- `product_scope_summary`
- `member_states_scope_if_known`
- `suspected_unlawful_or_malicious_act`
- `initial_event_summary`
- `sensitivity_flag`
- `owner_summary`
- `generated_at`

## 72h Vulnerability Notification Field Matrix

Required fields:

- `product_scope_summary`
- `exploit_nature_summary`
- `vulnerability_nature_summary`
- `initial_impact_summary`
- `measures_taken_summary`
- `user_mitigation_summary`
- `sensitivity_flag`
- `psirt_approval_note`

Generated package items:

- `report_id`
- `case_id`
- `path_type`
- `product_scope_summary`
- `exploit_nature_summary`
- `vulnerability_nature_summary`
- `initial_impact_summary`
- `measures_taken_summary`
- `user_mitigation_summary`
- `sensitivity_flag`
- `owner_summary`
- `generated_at`

## 72h Incident Notification Field Matrix

Required fields:

- `product_scope_summary`
- `incident_nature_summary`
- `initial_incident_assessment`
- `severity_impact_summary`
- `measures_taken_summary`
- `user_mitigation_summary`
- `sensitivity_flag`
- `psirt_approval_note`

Generated package items:

- `report_id`
- `case_id`
- `path_type`
- `product_scope_summary`
- `incident_nature_summary`
- `initial_incident_assessment`
- `severity_impact_summary`
- `measures_taken_summary`
- `user_mitigation_summary`
- `sensitivity_flag`
- `owner_summary`
- `generated_at`

## AEV Final Report Field Matrix

Required fields:

- `vulnerability_description`
- `severity_and_impact`
- `corrective_measure_summary`
- `fix_availability_at`
- `final_scope_confirmation`
- `filing_handoff_note`

Optional fields:

- `malicious_actor_information`
- `residual_risk_summary`

Generated package items:

- `report_id`
- `case_id`
- `path_type`
- `vulnerability_description`
- `severity_and_impact`
- `malicious_actor_information`
- `corrective_measure_summary`
- `fix_availability_at`
- `final_scope_confirmation`
- `residual_risk_summary`
- `filing_handoff_note`
- `generated_at`

## Severe Incident Final Report Field Matrix

Required fields:

- `detailed_incident_description`
- `severity_and_impact`
- `likely_threat_or_root_cause`
- `applied_mitigation_summary`
- `ongoing_mitigation_summary`
- `final_scope_confirmation`
- `filing_handoff_note`

Optional fields:

- `residual_risk_summary`

Generated package items:

- `report_id`
- `case_id`
- `path_type`
- `detailed_incident_description`
- `severity_and_impact`
- `likely_threat_or_root_cause`
- `applied_mitigation_summary`
- `ongoing_mitigation_summary`
- `final_scope_confirmation`
- `residual_risk_summary`
- `filing_handoff_note`
- `generated_at`

## Affected-User Notice Field Matrix

Required fields:

- `notice_audience`
- `user_impact_summary`
- `required_user_action`
- `workaround_or_patch_summary`
- `support_contact`
- `delivery_channel`

Optional fields:

- `publish_note`

Generated package items:

- `notice_id`
- `case_id`
- `path_type`
- `notice_audience`
- `user_impact_summary`
- `required_user_action`
- `workaround_or_patch_summary`
- `support_contact`
- `delivery_channel`
- `publish_note`
- `generated_at`

## Intermediate Report Field Matrix

Required fields:

- `request_reference`
- `status_update_summary`
- `scope_change_summary`
- `mitigation_progress_summary`
- `owner_note`

Generated package items:

- `report_id`
- `case_id`
- `path_type`
- `request_reference`
- `status_update_summary`
- `scope_change_summary`
- `mitigation_progress_summary`
- `owner_note`
- `generated_at`

## Package Generation Rules

- every lane has one canonical payload
- `Word` and `JSON` are rendered from the same canonical payload
- approval applies to the canonical payload, not to only one rendered format
- after approval, the package becomes a reviewable snapshot
- after submission, the submitted snapshot becomes immutable
- if content changes later, the system must generate a new package version instead of overwriting the old snapshot

## Validation Rules

- a package cannot be generated if required fields are missing
- a package cannot be approved if the current lane is not the active editable lane
- `AEV Final Report` cannot open until `fix_availability_at` exists
- `Severe Incident Final Report` cannot open until the `72h Incident Notification` is submitted
- `Affected-user Notice` may open in parallel and must not unlock later statutory lanes
- `Reclassify case` must require a reason and an audit record

## Score Card Inputs

The case score card should be computed from:

- `master case`
- `path_type`
- `current lane state`
- `next deadline`
- `ownership`
- `product scope`
- `fix availability`
- `submission logs`
- `user notice state`
- `open blockers`

## Score Card Outputs

The case score card should display:

- `Path Type`
- `Current Legal State`
- `Current Editable Step`
- `Next Deadline`
- `Current Owner`
- `Open Blockers`
- `Available Packages`
- `Submission Status`

## Score Card Generation Flow

```mermaid
flowchart TD
    A[Master case]
    --> B[Path type]

    B --> C[Lane rules engine]
    C --> D[Current editable step]
    C --> E[Next deadline]
    C --> F[Lane state map]

    A --> G[Owners]
    A --> H[Product scope]
    A --> I[Evidence and awareness]
    A --> J[Fix availability]
    A --> K[Submission logs]
    A --> L[User notice state]
    A --> M[Blockers]

    D --> N[Case score card]
    E --> N
    F --> N
    G --> N
    H --> N
    I --> N
    J --> N
    K --> N
    L --> N
    M --> N
```

## Package Generation Flow

```mermaid
flowchart LR
    A[Case fields]
    --> B[Lane-specific required fields]
    --> C[Canonical lane payload]

    C --> D[JSON package]
    C --> E[Word package]

    D --> F[Download JSON]
    E --> G[Download Word]

    C --> H[Approval snapshot]
    H --> I[Submitted snapshot]
    I --> J[Receipt retention]
```

## Open Implementation Implications

These design choices imply future backend work:

- lane-bound package tables should support multiple versions
- every package should track both rendered formats
- case qualification and reclassification need durable audit history
- deadlines must be computed from path-specific rules, not from hard-coded step names
- the backend should expose the score card as a computed view, not force the frontend to rebuild legal logic client-side
