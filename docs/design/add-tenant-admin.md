# Add Tenant Admin Workflow

## Purpose

This document describes the current central-admin workflow for adding a new tenant in the local OS Docker stack.

It focuses on:

- tenant registration submission
- approval and self-approval flow
- tenant sequence reservation
- service-provider database provisioning
- self-hosted database onboarding
- naming and routing rules used by the current implementation

## 路由模型遷移（TenantDbConnection → TenantDbEndpoint）

### 背景說明

在早期版本中，系統是透過 `tenant_db_connection` 表來管理租戶資料庫連線資訊。

此設計允許每個租戶擁有多個連線（例如：`primary`、`replica`），屬於傳統的資料庫設定模型。

然而，隨著系統演進至多租戶 SaaS 架構，該模型已不再適用，並逐步被 `tenant_db_endpoint` 所取代。

---

### 為什麼 `tenant_db_connection` 已被淘汰

`tenant_db_connection` 不再符合目前系統架構，主要原因如下：

#### 1. 多重來源（Source of Truth）問題

* `tenant_db_connection` 與 `tenant_db_endpoint` 可能出現不一致
* 導致租戶路由錯誤（連到錯誤資料庫）
* 已觀察到實際案例（例如：GDC）

---

#### 2. 不支援版本控制

* 無法支援資料庫切換（DB rotation）
* 無法支援藍綠部署（Blue/Green Deployment）
* 無法追蹤歷史變更

---

#### 3. 缺乏路由抽象層

* 應用程式直接依賴資料庫連線資訊
* 無法建立統一的 routing resolver
* 系統耦合度過高

---

#### 4. 與目前 provisioning 流程不相容

目前的租戶建立流程：

* 只會產生「一組最終可用的 DB endpoint」
* 不再需要多 connection 模型
* 與 endpoint 模型完全對齊

---

#### 5. 安全與治理風險

* 儲存明文帳密（password）
* 無變更紀錄（audit log）
* 無生命週期管理機制

---

### 為什麼 `tenant_db_endpoint` 是正確模型

`tenant_db_endpoint` 符合目前系統架構設計：

* 一個 tenant 對應一個有效 endpoint
* 支援版本控制（`version`）
* 支援狀態管理（`status`）
* 支援變更紀錄（`tenant_db_change_log`）

---

這使系統可以支援：

* 動態租戶路由（dynamic routing）
* 資料庫遷移（migration）
* 故障切換（failover）
* 集中化拓樸管理（topology control）

---

### 目前系統規則

```text
tenant_db_endpoint 為唯一的租戶資料庫路由來源（single source of truth）
tenant_db_connection 已被標記為 deprecated，不得於 runtime 使用
```

---

## Scope

This document reflects the implementation centered on:

- [central-admin-creation.service.ts](/Users/corakwok/src/OS/apps/login-service-backend/src/central/core/tenant-registry/services/central-admin-creation.service.ts)
- [database-connection.service.ts](/Users/corakwok/src/OS/apps/login-service-backend/src/central/core/tenant-registry/services/database-connection.service.ts)
- [add-tenant.sh](/Users/corakwok/src/OS/apps/login-service-backend/scripts/add-tenant.sh)
- [081_seed_admin_tenant_mapping.sql](/Users/corakwok/src/OS/infrastructure/docker/init/central/081_seed_admin_tenant_mapping.sql)
- [docker-compose.yml](/Users/corakwok/src/OS/infrastructure/docker/docker-compose.yml)

## Agreed Workflow

The agreed behavior for this repo is:

- `tenant_admin` creating `tenant_user` accounts does not require `central_admin` approval.
- `central_admin` uses the tenant registration form to onboard the first `tenant_admin`.
- The first registration submit persists the central metadata immediately in:
  - `tenant_registry`
  - `tenant_license`
  - `central_user`
  - `tenant_db_provision` with `status = pending`
- The approval step is responsible for the provider-managed database load and final routing updates:
  - initialize the tenant DB using the reserved `tenant_seq` and resolved host/port
  - update `tenant_schema_migration`
  - update `tenant_db_provision`
  - update `tenant_db_connection`
  - create the `login` row and send the credential email
- Runtime tenant startup should resolve tenant DBs from `tenant_db_connection` or `tenant_db_endpoint`, not from adding new per-tenant values into `.env`.

## Core Concepts

### Business tenant code vs internal tenant sequence

These are different things and must not be mixed:

- `company_code`
  - business-facing tenant identifier
  - examples: `ADMIN`, `ONE`
- `tenant_seq`
  - internal monotonic sequence from `id_sequence_tracker`
  - examples: `1`, `2`

### Derived infrastructure naming

For `tenant_seq = 2`, the current convention is:

| object | value |
| --- | --- |
| company code | `ONE` |
| tenant sequence | `2` |
| database name | `tenant_00002` |
| runtime DB user | `u_tenant_00002` |
| DB owner/admin role | `postgres` |
| Docker DB container | `tenant_00002_db` |

Important rules:

- Do not derive the database name from `company_code`.
- Do not derive the runtime DB user from `company_code`.
- `postgres` remains the reserved owner/admin role for provider-managed local Docker databases.
- The application runtime user for a provider-managed tenant is sequence-based: `u_tenant_00001`, `u_tenant_00002`, and so on.

## Reserved local mapping

The local Docker seed reserves:

- `ADMIN` -> `tenant_seq = 1`
- `ADMIN` -> `tenant_00001`

This is seeded by [081_seed_admin_tenant_mapping.sql](/Users/corakwok/src/OS/infrastructure/docker/init/central/081_seed_admin_tenant_mapping.sql).

As a result:

- the next real provider-managed tenant starts from `tenant_seq = 2`
- `ONE` is expected to map to `tenant_00002`

## High-Level Flow

```mermaid
flowchart TD
    A[Central admin opens tenant registration form] --> B[Submit registration payload]
    B --> C[Normalize and validate input]
    C --> D{Database hosting type}
    D -->|service-provider| E[Reserve or reuse tenant_seq]
    D -->|self-hosted| F[Normalize provided DB target]
    E --> G[Create or update tenant_registry tenant_license central_user tenant_db_provision pending]
    F --> G
    G --> H[Create or update pending approval request]
    H --> I[Central admin approval]
    I --> J{Database hosting type}
    J -->|service-provider| K[Run add-tenant.sh using reserved tenant_seq]
    J -->|self-hosted| L[Validate supplied DB and finalize routing]
    K --> M[Apply tenant template SQL]
    L --> N[Persist tenant_db_connection]
    M --> N
    N --> O[Update tenant_schema_migration and tenant_db_provision ready]
    O --> P[Create login and send credential email]
    P --> Q[Activate tenant and finalize approval]
```

## Step-by-Step Workflow

### 1. Registration submission

The registration form submits a payload to the login backend.

Main entry:

- `CentralAdminCreationService.submit(...)`

The payload is normalized and validated before any tenant infrastructure is created.

Key checks:

- email and company validation
- duplicate company-code handling
- database hosting type normalization
- tenant registration quota handling

### 2. Decide onboarding mode

The workflow branches into two paths:

- `service-provider`
  - local/provider-managed PostgreSQL
  - the system assigns or reuses `tenant_seq`
  - database naming is internal and sequence-based
- `self-hosted`
  - customer-supplied PostgreSQL endpoint
  - host, port, db name, username, and password come from the request

### 3. Reserve tenant sequence for provider-managed tenants

Provider-managed onboarding uses:

- `peekNextTenantSequence()`
- `reserveNextTenantSequence()`
- `resolveTenantSequenceReservation(...)`

Behavior:

- seed `id_sequence_tracker` if missing
- reserve a new sequence only when needed
- reuse an existing reservation if the tenant already has one
- derive database name from sequence via:
  - `tenant_00001`
  - `tenant_00002`
  - `tenant_00003`

### 4. Create central onboarding records on first submit

For tenant onboarding, the first submit now persists the central tenant metadata before approval instead of keeping the approval request as the only pending source of truth.

The submit step creates or refreshes:

- `tenant_registry`
- `tenant_license`
- `central_user`
- `tenant_db_provision` with `status = pending`
- the pending `tenant_user_approval_request`

Main methods:

- `submit(...)`
- `createRegistrationRequest(...)`
- `updateRegistrationRequestPayload(...)`

The request payload still stores the normalized registration details and, for provider-managed onboarding, the reserved `tenant_seq` and `dbName`, but the tenant onboarding records already exist in central tables before approval.

### 5. Approval queue

The pending request is visible in the tenant approval queue.

Current action:

- `POST /api/services/tenant-registry/approval-requests/:requestId/self-approve`

At approval time, the backend resolves:

- target tenant context
- reserved tenant sequence
- database hosting type
- tenant admin seed data

### 6. Provision database during approval

Main method:

- `provisionTenantDatabaseForApproval(...)`

#### Service-provider path

The backend:

1. resolves or consumes the tenant sequence
2. validates the provider target with `validateServiceProviderTarget(...)`
3. allows reuse of the reserved DB if it already exists
4. runs [add-tenant.sh](/Users/corakwok/src/OS/apps/login-service-backend/scripts/add-tenant.sh)

Current script behavior:

- DB owner/admin role stays `postgres`
- runtime tenant DB user is derived from database name:
  - `tenant_00002` -> `u_tenant_00002`
- tenant template SQL is applied from:
  - `infrastructure/docker/init/tenant_template_final`

Script outputs include:

- `tenant_db_name`
- `tenant_db_user`
- `tenant_db_app_user`
- `tenant_connection_string`
- `tenant_app_connection_string`

The approval flow stores the runtime/app identity, not the reserved owner role:

- `dbUser = tenant_db_app_user`
- `connectionString = tenant_app_connection_string`

#### Self-hosted path

The backend:

1. validates the user-supplied PostgreSQL connection
2. creates tenant metadata through `DatabaseConnectionService.createTenantDatabase(...)`
3. stores the provided host, port, db name, username, and password

### 7. Apply tenant template schema

The tenant template schema is the base schema and seed set for a new tenant database.

Source directory:

- [tenant_template_final](/Users/corakwok/src/OS/infrastructure/docker/init/tenant_template_final)

Examples:

- `000_functions_and_enums.sql`
- `010_base_schema.sql`
- `020_core_tables.sql`
- `082_seed_users.sql`
- `083_seed_full_demo_workflow.sql`

This directory is now required both:

- on the host filesystem
- inside the `login-service-backend` image

### 8. Persist post-approval provisioning results to central tables

After provisioning, the backend finalizes routing and migration metadata through:

- `updateTenantProvisioningDetails(...)`
- `syncTenantDbRoutingTables(...)`
- `ensureSchemaMigrationForTenant(...)`

Important persisted fields:

- `tenant_seq`
- `db_name`
- `db_host`
- `db_user`
- `db_password`
- `databaseConnectionDetails`

These values are later used by:

- tenant routing
- tenant-management backend
- validation and health views
- tenant-personal lookup

Expected post-approval state:

- `tenant_schema_migration` records the applied tenant template load
- `tenant_db_provision` moves from `pending` to `ready`
- `tenant_db_connection` becomes the runtime source of truth for tenant routing
- the tenant admin receives a credential email after `login` is created

### 9. Create tenant admin login and finalize approval

After DB provisioning succeeds, the flow continues with:

- tenant activation if needed
- `login` creation or update for the precreated `central_user`
- credential delivery workflow
- approval status finalization

Main methods involved:

- `activateTenantIfNeeded(...)`
- `ensureSchemaMigrationForTenant(...)`

## Local Docker Notes

### Active path

The active stack uses:

- [infrastructure/docker/docker-compose.yml](/Users/corakwok/src/OS/infrastructure/docker/docker-compose.yml)

For this stack, the correct template directory is:

- `infrastructure/docker/init/tenant_template_final`

### Important distinction

Do not confuse:

- repo-root `docker/init`
- `infrastructure/docker/init`

The local running stack is wired to `infrastructure/docker`.

### Image packaging requirement

Restarting Docker containers is not enough when the template directory or backend provisioning logic changes.

For `login-service-backend`, the image must be rebuilt when either of these changes:

- [add-tenant.sh](/Users/corakwok/src/OS/apps/login-service-backend/scripts/add-tenant.sh)
- [central-admin-creation.service.ts](/Users/corakwok/src/OS/apps/login-service-backend/src/central/core/tenant-registry/services/central-admin-creation.service.ts)
- [database-connection.service.ts](/Users/corakwok/src/OS/apps/login-service-backend/src/central/core/tenant-registry/services/database-connection.service.ts)
- [tenant_template_final](/Users/corakwok/src/OS/infrastructure/docker/init/tenant_template_final)
- [Dockerfile](/Users/corakwok/src/OS/apps/login-service-backend/Dockerfile)
- [.dockerignore](/Users/corakwok/src/OS/.dockerignore)

## Current Operational Rules

### Provider-managed tenant

For a new provider-managed tenant:

- reserve `tenant_seq`
- derive `db_name` from `tenant_seq`
- keep owner/admin role as `postgres`
- derive runtime user as `u_tenant_0000N`
- store the runtime connection, not the owner connection

### Example

For company code `ONE`:

- company code: `ONE`
- reserved tenant sequence: `2`
- database name: `tenant_00002`
- runtime DB user: `u_tenant_00002`
- expected Docker port from host: `5445`
- expected internal Docker host: `tenant_00002_db:5432`

### Tenant 00003

`tenant_00003_db` is not part of the onboarding path for `ADMIN` or `ONE`.

It should not be required to onboard `ONE`.

## Failure Modes Observed In This Repo

### 1. Stale topology or routing data

Symptoms:

- system monitor shows retired ports or services
- tenant-management hits wrong tenant code or endpoint

Root cause:

- old central DB rows or old dev topology assumptions

### 2. Missing `central_user.company_code`

Symptoms:

- approval flow fails when resolving central users

Root cause:

- fresh DB schema source did not match Prisma expectations

### 3. Missing `bash` in login-service-backend image

Symptoms:

- `env: can't execute 'bash'`

Root cause:

- `add-tenant.sh` uses bash features and the image did not include `bash`

### 4. Missing tenant template directory inside image

Symptoms:

- `Init SQL path not found: /workspace/infrastructure/docker/init/tenant_template_final`

Root cause:

- path resolution was updated, but the image did not contain the directory
- root `.dockerignore` excluded `infrastructure/docker/init`

## Recommended Maintenance Rules

- Keep `company_code` as a business identifier.
- Keep `tenant_seq` as the source of truth for provider-managed DB naming.
- Keep provider-managed DB runtime users sequence-based.
- Do not repurpose `tenant_00001` for arbitrary tenants in local Docker without updating the admin reservation seed.
- When changing tenant template SQL, rebuild `login-service-backend`.
- When changing approval/provisioning logic, verify both:
  - the backend code path
  - the container image contents

## Summary

The current add-tenant workflow is:

1. submit registration
2. normalize and validate input
3. reserve provider-managed tenant sequence when needed
4. persist `tenant_registry`, `tenant_license`, `central_user`, and pending `tenant_db_provision`
5. store or update a pending approval request
6. central admin approves the onboarding request
7. provision or validate the tenant database
8. initialize schema from `tenant_template_final`
9. persist `tenant_schema_migration`, `tenant_db_provision`, and `tenant_db_connection`
10. activate the tenant and complete tenant admin login setup

The most important design rule is that business tenant identity and physical database identity are intentionally separate:

- business identity uses `company_code`
- physical provider-managed database identity uses `tenant_seq`

# Add Tenant Admin Workflow

## Purpose

This document describes the current central-admin workflow for adding a new tenant in the local OS Docker stack.

It focuses on:

- tenant registration submission
- approval and self-approval flow
- tenant sequence reservation
- service-provider database provisioning
- self-hosted database onboarding
- naming and routing rules used by the current implementation

## Scope

This document reflects the implementation centered on:

- [central-admin-creation.service.ts](/Users/corakwok/src/OS/apps/login-service-backend/src/central/core/tenant-registry/services/central-admin-creation.service.ts)
- [database-connection.service.ts](/Users/corakwok/src/OS/apps/login-service-backend/src/central/core/tenant-registry/services/database-connection.service.ts)
- [add-tenant.sh](/Users/corakwok/src/OS/apps/login-service-backend/scripts/add-tenant.sh)
- [081_seed_admin_tenant_mapping.sql](/Users/corakwok/src/OS/infrastructure/docker/init/central/081_seed_admin_tenant_mapping.sql)
- [docker-compose.yml](/Users/corakwok/src/OS/infrastructure/docker/docker-compose.yml)

## Core Concepts

### Business tenant code vs internal tenant sequence

These are different things and must not be mixed:

- `company_code`
  - business-facing tenant identifier
  - examples: `ADMIN`, `ONE`
- `tenant_seq`
  - internal monotonic sequence from `id_sequence_tracker`
  - examples: `1`, `2`

### Derived infrastructure naming

For `tenant_seq = 2`, the current convention is:

| object | value |
| --- | --- |
| company code | `ONE` |
| tenant sequence | `2` |
| database name | `tenant_00002` |
| runtime DB user | `u_tenant_00002` |
| DB owner/admin role | `postgres` |
| Docker DB container | `tenant_00002_db` |

Important rules:

- Do not derive the database name from `company_code`.
- Do not derive the runtime DB user from `company_code`.
- `postgres` remains the reserved owner/admin role for provider-managed local Docker databases.
- The application runtime user for a provider-managed tenant is sequence-based: `u_tenant_00001`, `u_tenant_00002`, and so on.

## Reserved local mapping

The local Docker seed reserves:

- `ADMIN` -> `tenant_seq = 1`
- `ADMIN` -> `tenant_00001`

This is seeded by [081_seed_admin_tenant_mapping.sql](/Users/corakwok/src/OS/infrastructure/docker/init/central/081_seed_admin_tenant_mapping.sql).

As a result:

- the next real provider-managed tenant starts from `tenant_seq = 2`
- `ONE` is expected to map to `tenant_00002`

## High-Level Flow

```mermaid
flowchart TD
    A[Central admin opens tenant registration form] --> B[Submit registration payload]
    B --> C[Normalize and validate input]
    C --> D{Database hosting type}
    D -->|service-provider| E[Reserve or reuse tenant_seq]
    D -->|self-hosted| F[Validate provided DB target]
    E --> G[Create or update approval request]
    F --> G
    G --> H[Approval queue]
    H --> I[Self Approve or admin approve]
    I --> J{Database hosting type}
    J -->|service-provider| K[Run add-tenant.sh]
    J -->|self-hosted| L[Create tenant DB metadata via DatabaseConnectionService]
    K --> M[Apply tenant template SQL]
    L --> M
    M --> N[Persist db_name db_host db_user db_password tenant_seq]
    N --> O[Create or update central_user login tenant data]
    O --> P[Activate tenant and finalize approval]
```

## Step-by-Step Workflow

### 1. Registration submission

The registration form submits a payload to the login backend.

Main entry:

- `CentralAdminCreationService.submit(...)`

The payload is normalized and validated before any tenant infrastructure is created.

Key checks:

- email and company validation
- duplicate company-code handling
- database hosting type normalization
- tenant registration quota handling

### 2. Decide onboarding mode

The workflow branches into two paths:

- `service-provider`
  - local/provider-managed PostgreSQL
  - the system assigns or reuses `tenant_seq`
  - database naming is internal and sequence-based
- `self-hosted`
  - customer-supplied PostgreSQL endpoint
  - host, port, db name, username, and password come from the request

### 3. Reserve tenant sequence for provider-managed tenants

Provider-managed onboarding uses:

- `peekNextTenantSequence()`
- `reserveNextTenantSequence()`
- `resolveTenantSequenceReservation(...)`

Behavior:

- seed `id_sequence_tracker` if missing
- reserve a new sequence only when needed
- reuse an existing reservation if the tenant already has one
- derive database name from sequence via:
  - `tenant_00001`
  - `tenant_00002`
  - `tenant_00003`

### 4. Create or update approval request

If the request is not creating the login account immediately, the flow creates or updates a pending approval request instead of fully activating the tenant.

Main methods:

- `createRegistrationRequest(...)`
- `updateRegistrationRequestPayload(...)`

The request payload stores the normalized registration details and, for provider-managed onboarding, the reserved `tenant_seq` and `dbName`.

### 5. Approval queue

The pending request is visible in the tenant approval queue.

Current action:

- `POST /api/services/tenant-registry/approval-requests/:requestId/self-approve`

At approval time, the backend resolves:

- target tenant context
- reserved tenant sequence
- database hosting type
- tenant admin seed data

### 6. Provision database during approval

Main method:

- `provisionTenantDatabaseForApproval(...)`

#### Service-provider path

The backend:

1. resolves or consumes the tenant sequence
2. validates the provider target with `validateServiceProviderTarget(...)`
3. allows reuse of the reserved DB if it already exists
4. runs [add-tenant.sh](/Users/corakwok/src/OS/apps/login-service-backend/scripts/add-tenant.sh)

Current script behavior:

- DB owner/admin role stays `postgres`
- runtime tenant DB user is derived from database name:
  - `tenant_00002` -> `u_tenant_00002`
- tenant template SQL is applied from:
  - `infrastructure/docker/init/tenant_template_final`

Script outputs include:

- `tenant_db_name`
- `tenant_db_user`
- `tenant_db_app_user`
- `tenant_connection_string`
- `tenant_app_connection_string`

The approval flow stores the runtime/app identity, not the reserved owner role:

- `dbUser = tenant_db_app_user`
- `connectionString = tenant_app_connection_string`

#### Self-hosted path

The backend:

1. validates the user-supplied PostgreSQL connection
2. creates tenant metadata through `DatabaseConnectionService.createTenantDatabase(...)`
3. stores the provided host, port, db name, username, and password

### 7. Apply tenant template schema

The tenant template schema is the base schema and seed set for a new tenant database.

Source directory:

- [tenant_template_final](/Users/corakwok/src/OS/infrastructure/docker/init/tenant_template_final)

Examples:

- `000_functions_and_enums.sql`
- `010_base_schema.sql`
- `020_core_tables.sql`
- `082_seed_users.sql`
- `083_seed_full_demo_workflow.sql`

This directory is now required both:

- on the host filesystem
- inside the `login-service-backend` image

### 8. Persist provisioning results to central tables

After provisioning, the backend updates central metadata through:

- `updateTenantProvisioningDetails(...)`

Important persisted fields:

- `tenant_seq`
- `db_name`
- `db_host`
- `db_user`
- `db_password`
- `databaseConnectionDetails`

These values are later used by:

- tenant routing
- tenant-management backend
- validation and health views
- tenant-personal lookup

### 9. Create tenant admin and finalize approval

After DB provisioning succeeds, the flow continues with:

- tenant activation if needed
- central user and login creation or update
- credential delivery workflow
- approval status finalization

Main methods involved:

- `activateTenantIfNeeded(...)`
- `ensureSchemaMigrationForTenant(...)`

## Local Docker Notes

### Active path

The active stack uses:

- [infrastructure/docker/docker-compose.yml](/Users/corakwok/src/OS/infrastructure/docker/docker-compose.yml)

For this stack, the correct template directory is:

- `infrastructure/docker/init/tenant_template_final`

### Important distinction

Do not confuse:

- repo-root `docker/init`
- `infrastructure/docker/init`

The local running stack is wired to `infrastructure/docker`.

### Image packaging requirement

Restarting Docker containers is not enough when the template directory or backend provisioning logic changes.

For `login-service-backend`, the image must be rebuilt when either of these changes:

- [add-tenant.sh](/Users/corakwok/src/OS/apps/login-service-backend/scripts/add-tenant.sh)
- [central-admin-creation.service.ts](/Users/corakwok/src/OS/apps/login-service-backend/src/central/core/tenant-registry/services/central-admin-creation.service.ts)
- [database-connection.service.ts](/Users/corakwok/src/OS/apps/login-service-backend/src/central/core/tenant-registry/services/database-connection.service.ts)
- [tenant_template_final](/Users/corakwok/src/OS/infrastructure/docker/init/tenant_template_final)
- [Dockerfile](/Users/corakwok/src/OS/apps/login-service-backend/Dockerfile)
- [.dockerignore](/Users/corakwok/src/OS/.dockerignore)

## Current Operational Rules

### Provider-managed tenant

For a new provider-managed tenant:

- reserve `tenant_seq`
- derive `db_name` from `tenant_seq`
- keep owner/admin role as `postgres`
- derive runtime user as `u_tenant_0000N`
- store the runtime connection, not the owner connection

### Example

For company code `ONE`:

- company code: `ONE`
- reserved tenant sequence: `2`
- database name: `tenant_00002`
- runtime DB user: `u_tenant_00002`
- expected Docker port from host: `5445`
- expected internal Docker host: `tenant_00002_db:5432`

### Tenant 00003

`tenant_00003_db` is not part of the onboarding path for `ADMIN` or `ONE`.

It should not be required to onboard `ONE`.

## Failure Modes Observed In This Repo

### 1. Stale topology or routing data

Symptoms:

- system monitor shows retired ports or services
- tenant-management hits wrong tenant code or endpoint

Root cause:

- old central DB rows or old dev topology assumptions

### 2. Missing `central_user.company_code`

Symptoms:

- approval flow fails when resolving central users

Root cause:

- fresh DB schema source did not match Prisma expectations

### 3. Missing `bash` in login-service-backend image

Symptoms:

- `env: can't execute 'bash'`

Root cause:

- `add-tenant.sh` uses bash features and the image did not include `bash`

### 4. Missing tenant template directory inside image

Symptoms:

- `Init SQL path not found: /workspace/infrastructure/docker/init/tenant_template_final`

Root cause:

- path resolution was updated, but the image did not contain the directory
- root `.dockerignore` excluded `infrastructure/docker/init`

## Recommended Maintenance Rules

- Keep `company_code` as a business identifier.
- Keep `tenant_seq` as the source of truth for provider-managed DB naming.
- Keep provider-managed DB runtime users sequence-based.
- Do not repurpose `tenant_00001` for arbitrary tenants in local Docker without updating the admin reservation seed.
- When changing tenant template SQL, rebuild `login-service-backend`.
- When changing approval/provisioning logic, verify both:
  - the backend code path
  - the container image contents

## Summary

The current add-tenant workflow is:

1. submit registration
2. normalize and validate input
3. reserve provider-managed tenant sequence when needed
4. store a pending approval request
5. self-approve or admin approve
6. provision or validate the tenant database
7. initialize schema from `tenant_template_final`
8. persist tenant routing and DB metadata
9. activate the tenant and complete admin account setup

The most important design rule is that business tenant identity and physical database identity are intentionally separate:

- business identity uses `company_code`
- physical provider-managed database identity uses `tenant_seq`







## 資料修補（Data Patch）策略

### 目標

* 將所有租戶統一對齊至 `tenant_db_endpoint`
* 消除兩張表之間的不一致
* 為後續移除 `tenant_db_connection` 做準備

---

### Step 1：備份資料（強烈建議）

```bash
pg_dump -h localhost -p 5443 -U postgres -d central_db > central_backup.sql
```

---

### Step 2：從 connection 同步至 endpoint（如有缺漏）

```sql
INSERT INTO tenant_db_endpoint (
    tenant_code,
    db_host,
    db_port,
    db_name,
    db_user,
    db_password,
    created_by,
    updated_at
)
SELECT
    company_code,
    db_host,
    db_port,
    db_name,
    db_user,
    db_password,
    'migration',
    NOW()
FROM tenant_db_connection c
WHERE NOT EXISTS (
    SELECT 1 FROM tenant_db_endpoint e
    WHERE e.tenant_code = c.company_code
);
```

---

### Step 3：修正錯誤 routing（例如：GDC）

```sql
UPDATE tenant_db_endpoint
SET 
  db_host = 'tenant_00003_db',
  db_name = 'tenant_00003',
  updated_at = NOW()
WHERE tenant_code = 'GDC';
```

---

### Step 4：回寫 connection（僅限過渡期）

```sql
UPDATE tenant_db_connection c
SET
  db_host = e.db_host,
  db_name = e.db_name,
  db_user = e.db_user,
  db_password = e.db_password
FROM tenant_db_endpoint e
WHERE c.company_code = e.tenant_code;
```

---

### Step 5：標記 connection 為淘汰

```sql
UPDATE tenant_db_connection
SET is_deleted = true,
    updated_at = NOW()
WHERE is_deleted = false;
```

或（後續階段）：

```sql
ALTER TABLE tenant_db_connection RENAME TO tenant_db_connection_legacy;
```

---

### Step 6：強制 runtime 使用 endpoint

所有服務必須改為使用：

```ts
tenant_db_endpoint
```

禁止再使用：

```ts
tenant_db_connection
```

---

## 遷移完成後效果

完成此遷移後：

* 租戶路由將具備一致性（deterministic）
* 不再有重複或衝突的 DB 設定
* provisioning 與 runtime 行為完全對齊
* 系統可支援：

  * SaaS 多租戶擴展
  * 資料庫動態切換
  * 與 MQ（RabbitMQ）整合 routing

---

## 補充說明（建議加入 Summary 前）

```text
系統正從 connection-based 模型，轉換為 endpoint-based routing 模型。
所有新開發功能必須遵循 endpoint-based 設計。
```

---

