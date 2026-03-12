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
