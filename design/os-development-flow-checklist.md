# OS Development Flow Checklist
> Last updated: 2026-04-02
> Scope: LIMS 2.0 OS (V0.6 stream)
> Purpose: Turn discussed work into a living checklist and append progress step by step.

## 1. End-to-End Development Flow (Required Items)

### Stage A: Planning and Scope
- [x] Confirm version target and stage boundaries (V0.6.0 / V0.6.1 / V0.6.2)
- [x] Define central DB vs tenant DB responsibility boundary
- [x] Establish rollout sequence and critical path
- [ ] Freeze acceptance criteria for each ticket before implementation

### Stage B: Data and Schema
- [x] Regenerate Prisma clients for central and tenant schemas
- [x] Verify tenant routing path supports local-first simulation
- [x] Ensure customer/business data stays in tenant DB
- [x] Remove legacy schema compatibility code after schema unification
- [ ] Add migration guard checklist for dev/uat/prod alignment

### Stage C: Security and Access Control
- [x] JWT guard integrated on tenant endpoints
- [x] Tenant isolation guard integrated
- [x] RBAC decorator + guard integrated
- [x] A-03 test permission enforcement (deny/allow matrix)
- [x] Add negative tests for cross-tenant and no-permission calls

### Stage D: Core LIMS Operation
- [x] Project module endpoint path reachable
- [x] PRF module endpoint path reachable
- [x] Test module endpoint path reachable
- [x] Document module endpoint path reachable
- [x] Event log persistence endpoint reachable
- [x] A-04 soft-delete auto-filter helper rollout
- [x] A-06 audit trail interceptor rollout

### Stage E: System Experience and Operations
- [x] In-system release notes updated in Settings > About
- [x] Build validation (`npm run build`) passes after alignment
- [x] Local smoke flow script added for repeatable operation test
- [x] Wire smoke script into CI pipeline
- [x] Add deployment checklist (env, secrets, DB routing, rollback)

## 2. Items We Just Discussed (Converted to Action List)

- [x] Add progress tags in in-system release notes UI
- [x] Enumerate full development flow required items
- [x] Create this markdown file for step-by-step append
- [ ] Continue appending progress by ticket execution order

## 3. Immediate Next Steps (Execution Order)

1. Open PR from feature branch
2. Start UAT from current branch
3. Merge after UAT signoff

## 4. Progress Append Log

### 2026-04-02
- Added release-note progress tags in system UI.
- Consolidated end-to-end flow checklist.
- Established living markdown for iterative append.
- Completed A-03 permission matrix via `login-service-backend/scripts/permission-matrix.sh`.
- Verified deny/allow checks and wildcard behavior:
	- deny (`403`): project:list, project:update, prf:status, test:list, document:list
	- allow (`!=403`): exact scopes + `lims:project:*` + `lims:*` + `*`
- Completed A-04 soft-delete helper rollout with shared utility:
	- added `src/shared/utils/soft-delete.util.ts`
	- refactored `project/prf/test/document` services to reuse active-row filter + soft-delete updater
- Regression validation after A-04:
	- `npm run build` passed
	- `scripts/permission-matrix.sh` passed
	- `scripts/smoke-user-flow.sh` passed
- Completed A-06 audit trail interceptor rollout:
	- added `src/shared/decorators/audit-log.decorator.ts`
	- added `src/shared/interceptors/audit.interceptor.ts`
	- enabled tenant audit persistence in `src/tenant/core/service/auditLog.service.ts`
	- wired audit metadata on LIMS mutation controllers
- Completed A-07 negative security checks via `login-service-backend/scripts/negative-security.sh`:
	- no-permission -> `403`
	- `x-tenant-code` mismatch -> `403`
	- token tenant scope mismatch (`companyCode` vs `tenantCode`) -> `403`
	- missing `tenantCode` -> `403`
- CI/UAT backend gate now runs:
	- `scripts/smoke-user-flow.sh`
	- `scripts/negative-security.sh`
- Added `design/v0.6-deployment-checklist.md` for env/secrets, DB routing, deploy gate, and rollback checks.
- Local UAT validation pack passed on `http://127.0.0.1:39998`:
	- `scripts/smoke-user-flow.sh`
	- `scripts/permission-matrix.sh`
	- `scripts/negative-security.sh`
- Verified tenant audit rows persisted in tenant DB after mutation flows.
- Completed A-08 legacy schema cleanup:
	- aligned `TenantAuditLogs` Prisma field mapping to snake_case columns
	- added `scripts/align_tenant_audit_logs_schema.sql` for existing tenant DBs
	- updated tenant init SQL (`tenant_a/b/c_init.sql`) to match modern audit schema
	- removed runtime legacy audit fallback from `AuditLogService`
- Final post-cleanup validation passed:
	- `scripts/smoke-user-flow.sh`
	- `scripts/permission-matrix.sh`
	- `scripts/negative-security.sh`
	- fresh audit rows verified for `00013` and `00014` entities on modern schema

---

## Append Template

### YYYY-MM-DD
- Completed:
- In progress:
- Blockers:
- Next:
