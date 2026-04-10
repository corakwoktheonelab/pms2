# CRA Reporting UAT DB Deployment

This document defines the forward-only UAT DB deployment path for CRA Reporting.

## Goal

Keep CRA deployment predictable across:

- central access/routing schema
- tenant CRA business schema
- CRA bootstrap tenant accounts
- UAT preflight validation

## Added Foundation

The repository now provides:

- central schema deploy runner
- tenant schema deploy runner
- schema version tracking table
- UAT preflight script
- tenant CRA bootstrap account script
- multi-tenant smoke/UAT script

## Schema Version Tracking

Both central DB and tenant DBs use:

- `cra_service_schema_version`

Tracked fields:

- `service_key`
- `scope_key`
- `migration_name`
- `checksum_sha256`
- `applied_at`
- `applied_by`
- `notes`

This is the CRA deployment ledger used by the new runners.

## Deployment Order

Run these steps in order:

1. deploy central schema
2. deploy tenant schemas
3. bootstrap CRA tenant accounts
4. run UAT preflight
5. run multi-tenant smoke/UAT

## Commands

From `/home/theone/apps/cra-reporting`:

```bash
node scripts/deploy-central-schema.js
node scripts/deploy-tenant-schemas.js
node scripts/bootstrap-cra-tenant-accounts.js
node scripts/preflight-uat-db.js
node scripts/smoke-test-cra-tenants.js
```

## Environment

Required:

- `CENTRAL_DATABASE_URL`
- `TENANT_DB_PASSWORD_ENCRYPTION_KEY`

Recommended:

- `TENANT_A_DATABASE_URL`
- `TENANT_B_DATABASE_URL`
- `TENANT_C_DATABASE_URL`
- `CRA_BOOTSTRAP_PASSWORD`
- `LOGIN_BACKEND_BASE_URL`
- `CRA_BACKEND_BASE_URL`

If `TENANT_A/B/C_DATABASE_URL` are present, the scripts prefer those URLs for direct host-side deployment.
Otherwise they fall back to the active central tenant-routing tables.

## Tenant Coverage

The current UAT workflow aligns:

- `ECTEST`
- `ONE`
- `GDC`

Each tenant receives three CRA bootstrap accounts:

- Product Line Manager
- PSIRT Manager
- Compliance Manager

## Notes

- The flow is forward-only.
- Existing live schemas are bootstrapped into the CRA ledger when the expected objects already exist.
- The scripts do not depend on Prisma `_prisma_migrations`.
