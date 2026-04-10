# Database Naming Convention (Central + Tenant + Monitor)

Date: 2026-02-25  
Owner: Platform / Central Architecture

## 1. Purpose

Define one naming standard for all databases and Prisma models, so that:

- Development and UAT stay compatible.
- New microservices can be developed by different teams without schema drift.
- L1/L2 services do not need tenant-specific field handling.

## 2. Scope

- `central_db`
- `tenant_a_db`, `tenant_b_db`, `tenant_c_db`
- monitor tables stored in `central_db` (for System Monitor)

## 3. Current Baseline (Development snapshot)

From live schema checks (2026-02-25):

- Table naming (`snake_case`) violations:
  - `central_db`: `0`
  - `tenant_a_db`: `0`
  - `tenant_b_db`: `0`
  - `tenant_c_db`: `0`
- Column naming (`snake_case`, must start with letter) violations:
  - `central_db`: `1` (`mfa_token._id`)
  - `tenant_a_db`: `0`
  - `tenant_b_db`: `0`
  - `tenant_c_db`: `0`
- Enum type naming style:
  - `central_db`: `snake_case` with `_enum` suffix (e.g. `account_type_enum`)
  - tenant DBs: `PascalCase` (e.g. `PersonalStatus`, `RoleType`)

## 4. Canonical Naming Rules

### 4.1 Physical DB (PostgreSQL)

1. Table names: `snake_case`, lowercase only.  
Example: `tenant_db_endpoint`, `tenant_audit_logs`
2. Column names: `snake_case`, lowercase only, must start with `[a-z]` (no leading underscore).  
Example: `company_code`, `created_at`, `central_user_id`
3. Primary key:
   - single column `id` by default
4. Foreign key column naming:
   - `<referenced_entity>_id`
   - cross-domain FK must keep domain prefix when needed, e.g. `central_user_id`
5. Boolean fields:
   - `is_*`, `has_*`, `can_*`
6. Time fields:
   - event timestamp: `*_at`
   - date-only business field: `*_date`
7. Soft delete/audit standard (same across all tables that support audit):
   - `created_at`, `created_by`
   - `updated_at`, `updated_by`
   - `deleted_at`, `deleted_by`
   - `is_deleted`

### 4.2 Enum Type Names

Prisma-first standard (new baseline):

1. Enum type names use `PascalCase` for newly introduced tenant/business enums.
2. Enum values stay lowercase `snake_case` unless business keywords require otherwise.
3. Central legacy enums with `_enum` suffix are allowed short-term, but new central enums should avoid introducing additional style variants.

Note:

- We keep compatibility first; central legacy enum renaming should be done as controlled migration, not ad-hoc.

### 4.3 Business Identifiers vs Infra Labels

1. `company_code` in business tables must use canonical tenant code:
   - `ECTEST`, `GDC`, `ONE`, `ADMIN` (uppercase)
2. Infra labels like `TENANT_A/B/C` are allowed only in:
   - environment variable names
   - docker service names
   - deployment topology labels
3. `TENANT_A/B/C` must not be used as active business tenant code in:
   - `tenant_db_endpoint.tenant_code`
   - `login.company_code`

### 4.4 Prisma Naming

1. Prisma model names: `PascalCase` singular.  
Example: `TenantDbEndpoint`, `TenantAuditLog`
2. Prisma field names: `camelCase`.
3. Physical DB name mapping:
   - Always use `@@map("table_name")` for models.
   - Use `@map("column_name")` where DB column is `snake_case`.
4. Do not create new Prisma models with lowercase model identifiers.

## 5. Known Gaps to Fix

### 5.1 `central_db.mfa_token._id`

- Current: `_id`
- Target: `login_id`
- Migration strategy:
  1. add `login_id` nullable
  2. backfill from `_id`
  3. migrate code + Prisma mapping
  4. drop `_id` after verification window

### 5.2 Enum naming mixed style (central vs tenant)

- Current:
  - central: `_enum` style
  - tenant: `PascalCase`
- Strategy:
  - keep existing central enums stable for now
  - enforce no new central enum type naming drift
  - schedule one dedicated central enum normalization migration if/when required

### 5.3 Legacy tenant alias code reintroduction risk

- Risk: deploy scripts or manual SQL reinsert `TENANT_A/B/C` as active routing codes.
- Control:
  - UAT workflows now include a routing integrity guard that fails if legacy codes reappear.

## 6. Enforcement

### 6.1 CI / Deployment Guard (already added)

Each UAT workflow now validates:

1. Active `tenant_db_endpoint` codes must be exactly `ECTEST`, `GDC`, `ONE`.
2. No duplicate active endpoint target (`db_host + db_port + db_name`).
3. No active legacy `TENANT_*` endpoint rows.
4. No legacy `TENANT_A/B/C` values in `login.company_code`.

### 6.2 DB Review Checklist (for every migration)

1. New tables and columns follow `snake_case`.
2. No leading underscore columns.
3. FK naming follows `<entity>_id`.
4. Audit columns follow standard set.
5. Prisma model/field naming and `@map`/`@@map` are present and consistent.

## 7. Rollout Rules for New Microservices

1. Any new service DB migration must pass naming checklist before merge.
2. Any new tenant onboarding must use canonical `company_code`, not infra alias code.
3. L1/L2 API contracts must use business code (`ECTEST/GDC/ONE`) only.
