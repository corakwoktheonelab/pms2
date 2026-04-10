# Tenant DB Routing + TLS 1.3 Implementation Checklist

## Goal
- Move tenant DB routing to central control-plane table.
- Enforce TLS policy for remote tenant DB connections.
- Keep backward compatibility during rollout.

## Phase 1 (Completed in this commit)
- [x] Add central schema model `tenant_db_connection` (Prisma) with:
  - `company_code`, `db_host`, `db_port`, `db_name`, `db_user`, `db_password`
  - `ssl_mode`, `tls_min_version`, cert validation fields
  - active/deleted flags and audit fields
- [x] Add central init migration SQL (`zz_tenant_db_connection.sql`) to:
  - create enums `db_ssl_mode_enum`, `tls_min_version_enum`
  - create `tenant_db_connection` table + indexes
  - backfill from existing `tenant_registry` rows
- [x] Add reusable routing service in login backend:
  - `TenantDbRoutingService`
  - source priority: `tenant_db_connection` -> legacy `tenant_registry`
  - in-memory cache with TTL
- [x] Upgrade tenant connection factory (`TenantPrismaService`):
  - structured input support (`connectionString`, `cacheKey`, `ssl`)
  - pass TLS options to pg pool
- [x] Upgrade tenant middleware:
  - bind `x-tenant-code` with JWT `companyCode`
  - reject mismatch to prevent cross-tenant header tampering
- [x] Upgrade central DB client (`CentralPrismaService`) to support TLS policy and min TLS version control.
- [x] Upgrade tenant-management backend routing:
  - `PrismaService.getTenantClient` now resolves tenant DB target from central `tenant_db_connection`
  - keeps env mapping fallback for compatibility

## Phase 2 (Pending)
- [ ] Add admin APIs/UI to manage `tenant_db_connection` records (create/rotate/deactivate).
- [x] Encrypt `db_password` at rest using app-level AES-256-GCM.
- [ ] Add RBAC + approval workflow for connection changes.
- [ ] Add audit dashboard and alerting for connection policy drift.

## Phase 2 Progress (Password Encryption)
- [x] Added runtime decryption in login backend and tenant-management backend for `enc:v1:` payloads.
- [x] Added migration script: `oss/docker/scripts/encrypt-tenant-db-passwords.js`.
- [x] Added env key wiring: `TENANT_DB_PASSWORD_ENCRYPTION_KEY`.
- [x] Migrated existing central data:
  - `tenant_db_connection.db_password` -> encrypted
  - `tenant_registry.db_password` -> encrypted

## Pilot Progress (ONE)
- [x] Added helper script: `oss/docker/scripts/enable-postgres-tls13.sh`
- [x] Enabled `tenant_b_db` server-side TLS:
  - `ssl=on`
  - `ssl_min_protocol_version=TLSv1.3`
- [x] Updated central route for `ONE`:
  - `ssl_mode=require`
  - `tls_min_version=tlsv1_3`
  - `tls_verify_server_cert=true`
  - `tls_server_name=tenant_b_db`
  - `tls_ca_cert_pem` stored
- [x] Validation results:
  - Tenant Management API (`x-company-code: ONE`) returns `200`
  - DB session reports `pg_stat_ssl.version = TLSv1.3`

## Remaining Tenant Status
- `ECTEST`: `ssl_mode=require` (TLSv1.3 enabled)
- `GDC`: `ssl_mode=require` (TLSv1.3 enabled)
- `ONE`: `ssl_mode=require` (TLSv1.3 enabled)

## Phase 3 (Pending)
- [ ] Enforce DB server-side minimum protocol: `ssl_min_protocol_version = 'TLSv1.3'`.
- [ ] Enable mutual TLS (client certs) for production tenant DB servers.
- [ ] Remove legacy fallback path after all tenants are migrated.

## Rollout Order
1. Apply central DB SQL migration to existing central DB.
2. Regenerate Prisma central client.
3. Deploy login backend + tenant-management backend.
4. Validate tenant routes using one pilot company code.
5. Migrate remaining tenants and disable legacy fallback.
