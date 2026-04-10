# Tenant Schema Audit (Development vs UAT)

Date: 2026-02-24  
Scope: tenant databases only (`TENANT_A`, `TENANT_B`, `TENANT_C`) across Development and UAT.

## Audit Sources

- Development (local Docker on `/home/theone/apps`)
  - `tenant_a_db`
  - `tenant_b_db`
  - `tenant_c_db`
- UAT (remote Docker)
  - `10.14.1.18` -> `tenant_a_db`
  - `10.14.1.19` -> `tenant_b_db`
  - `10.14.1.25` -> `tenant_c_db`

Comparison dimensions:

- Public table set
- Public column signatures (`table|column|udt_name|is_nullable`)
- Enum definitions (`enum_name|label`)

## Executive Summary

- `TENANT_A`: Development and UAT are structurally identical.
- `TENANT_B`: Development and UAT are structurally identical.
- `TENANT_C`: Development and UAT are heavily divergent (major drift).
- Cross-tenant drift exists in both Development and UAT:
  - `TENANT_A` schema family differs from `TENANT_B`.
  - Development `TENANT_B` == Development `TENANT_C`.
  - UAT `TENANT_C` is a third variant (different from both UAT `TENANT_A` and UAT `TENANT_B`).

## Quantified Results

### Development vs UAT (same tenant code)

- `TENANT_A`
  - Tables: `54 vs 54`, delta `0`
  - Column signatures: `699 vs 699`, delta `0`
  - Enum labels: `71 vs 71`, delta `0`
- `TENANT_B`
  - Tables: `29 vs 29`, delta `0`
  - Column signatures: `301 vs 301`, delta `0`
  - Enum labels: `77 vs 77`, delta `0`
- `TENANT_C`
  - Tables: `29 (DEV) vs 10 (UAT)`, delta `21 DEV-only`, `2 UAT-only`
  - Column signatures: `301 (DEV) vs 85 (UAT)`, delta `271 DEV-only`, `55 UAT-only`
  - Enum labels: `77 (DEV) vs 14 (UAT)`, full family mismatch

### Cross-tenant (same environment)

- Development
  - `TENANT_A vs TENANT_B`: table delta `29/4`, column delta `444/46`
  - `TENANT_A vs TENANT_C`: table delta `29/4`, column delta `444/46`
  - `TENANT_B vs TENANT_C`: no schema delta
- UAT
  - `TENANT_A vs TENANT_B`: table delta `29/4`, column delta `444/46`
  - `TENANT_A vs TENANT_C`: table delta `44/0`, column delta `665/51`
  - `TENANT_B vs TENANT_C`: table delta `21/2`, column delta `271/55`

## Concrete Drift: TENANT_C (DEV vs UAT)

### DEV-only tables (not found in UAT C)

`audit_logs`, `auth_account`, `business_object`, `calendar_exception`, `delegation`, `document_type`, `id_sequence_tracker`, `leave_request`, `leave_type`, `login_history`, `mfa_token`, `personal_shift`, `required_document_for_standard`, `shift`, `standard`, `uploaded_document`, `workflow_def`, `workflow_instance`, `workflow_step_def`, `workflow_step_instance`, `workflow_task`

### UAT-only tables (not found in DEV C)

`tenant_audit_logs`, `tenant_user`

### Core model differences

- DEV C contains `auth_account` (email/password hash) and no `tenant_user`.
- UAT C contains `tenant_user` and no `auth_account`.
- `personal` differs in both shape and type family:
  - DEV C: no `tenant_user_id`, `text/timestamptz`, enum names with `_enum`.
  - UAT C: includes `tenant_user_id`, `varchar/timestamp`, enum names without `_enum`.

### Enum family differences (examples)

- DEV C uses:
  - `auth_account_status_enum`
  - `mfa_method_enum`
  - `personal_status_enum`
  - `role_type_enum`
  - `role_status_enum`
- UAT C uses:
  - `personal_status`
  - `role_type`
  - `role_status`
  - `department_status`
  - `permission_category`

## Risk Assessment

- Runtime behavior can diverge by tenant, not just by environment.
- The same L1/L2 API path can succeed for one tenant and fail for another due to schema assumptions.
- Data migration and account sync logic become one-off scripts instead of deterministic migrations.
- UAT validation does not represent Development for `TENANT_C`.

## Recommended Next Actions (P0 for Problem 1)

1. Freeze schema drift: stop ad-hoc DDL on tenant DBs (especially UAT `TENANT_C`).
2. Pick one canonical tenant schema baseline (single versioned target).
3. Generate migration path per tenant family:
   - Family A: `TENANT_A` model
   - Family B: `TENANT_B`/DEV `TENANT_C` model
   - Family C: current UAT `TENANT_C` model (must be converged)
4. Add startup schema version gate:
   - L1 services should reject write operations when `schema_version` mismatch.
5. Add CI drift check:
   - Automated compare for `tables + columns + enums` before deploy.

---

This document only covers Problem (1): current schema inconsistency status and impact.

## Alignment Execution Record (2026-02-24)

Canonical baseline used for alignment:

- Development `tenant_a_db` schema-only export
- File: `/home/theone/apps/backups/tenant-schema-align-20260224-134842/canonical_from_dev_tenant_a_schema_only.sql`

Backups created before any destructive operation:

- Directory: `/home/theone/apps/backups/tenant-schema-align-20260224-134842`
- Development dumps:
  - `dev_tenant_a_full.sql`
  - `dev_tenant_b_full.sql`
  - `dev_tenant_c_full.sql`
- UAT dumps:
  - `uat_tenant_a_full.sql`
  - `uat_tenant_b_full.sql`
  - `uat_tenant_c_full.sql`

Schemas reset + reloaded:

- Development: `tenant_b_db`, `tenant_c_db`
- UAT:
  - `10.14.1.19` (`tenant_b_db`)
  - `10.14.1.25` (`tenant_c_db`)

Post-alignment verification (tables + columns + enums) against `dev_tenant_a`:

- `dev_a`: exact match
- `dev_b`: exact match
- `dev_c`: exact match
- `uat_a`: exact match
- `uat_b`: exact match
- `uat_c`: exact match

Verification artifact directory:

- `/tmp/tenant_align_verify_20260224`

## Prisma Enum Naming Alignment (2026-02-24)

Goal:

- Standardize tenant enum type naming to Prisma PascalCase conventions across all tenant DBs.

Migration script:

- `/home/theone/apps/oss/scripts/align_tenant_enum_prisma_naming.sql`

Applied to:

- Development: `tenant_a_db`, `tenant_b_db`, `tenant_c_db`
- UAT:
  - `10.14.1.18` (`tenant_a_db`)
  - `10.14.1.19` (`tenant_b_db`)
  - `10.14.1.25` (`tenant_c_db`)

Final enum type set (all tenants):

- `AuditLogAction`
- `DelegationStatus`
- `DepartmentStatus`
- `DocumentStatus`
- `EquipmentStatus`
- `LeaveRequestStatus`
- `LeaveTypeStatus`
- `PermissionCategory`
- `PermissionStatus`
- `PersonalShiftStatus`
- `PersonalStatus`
- `RoleStatus`
- `RoleType`
- `SampleStatus`
- `TestResultStatus`
- `WorkflowApprovalMode`
- `WorkflowInstanceStatus`
- `WorkflowStepStatus`
- `WorkflowTaskStatus`

Value mapping performed during migration (legacy -> new canonical):

- `permission.category`:
  - `admin` -> `core`
  - `project`/`sample`/`document`/`equipment` -> `lims`
- `role.status`: `archived` -> `inactive`
- `permission.status`: `deprecated` -> `inactive`
- `workflow_step_def.approval_mode`:
  - `sequential` -> `single`
  - `parallel` -> `all`
- `workflow_instance.status`:
  - `completed` -> `approved`
  - `in_progress` -> `pending`
  - `cancelled` -> `rejected`
- `workflow_task.status`:
  - `completed` -> `approved`
  - `in_progress` -> `pending`
  - `skipped`/`cancelled` -> `rejected`
- `leave_type.status`: `archived` -> `inactive`

Post-change consistency check:

- Cross-environment diff remains exact match:
  - `tables=54`
  - `columns=699`
  - `enum label rows=58`
  - deltas: `0` across `DEV_A/B/C` and `UAT_A/B/C`

Init scripts updated to prevent future drift:

- Added `zz-99-align-prisma-enum-naming.sql` under:
  - `oss/docker/init/tenant/tenant_a`
  - `oss/docker/init/tenant/tenant_b`
  - `oss/docker/init/tenant/tenant_c`
  - `oss/docker/init/tenant_template_final`
  - `tenant-management/docker/init/tenant_a`
  - `tenant-management/docker/init/tenant_b`
