# Add Tenant User

## Goal

Enable `tenant_admin` to create tenant user requests inside the tenant workspace
without `central_admin` approval.

The formal workflow is:

```text
tenant_user_request
        │
        ▼
self-approved
        │
        ▼
tenant_user(status=invited)
        │
        ▼
activate -> quota check -> active
```

## Core Rule

- `tenant_admin` can create unlimited tenant user requests
- `tenant_admin` can self-approve those requests
- self-approval creates an `invited` tenant user
- only `active` tenant users consume license quota
- activation is blocked when quota is full

## Systems

### Tenant DB

Tenant-local workflow and organization data live in the tenant database:

- `tenant_user_request`
- `tenant_user`
- `personal`
- `personal_department`
- `user_role`
- `user_permission`

### Central/Auth Service

Central identity and login live in the auth stack:

- `login`
- `central_user`
- company-scoped authentication records

## Formal Workflow

### 1. Create Request

`tenant_admin` submits user information.

The backend writes only a request row:

- `tenant_user_request.status = pending`
- `tenant_user_request.request_source = manual`

No tenant user is created yet.
No auth login is created yet.
No quota is consumed.

### 2. Self-Approve Request

`tenant_admin` reviews the request and self-approves it.

Self-approval creates tenant-local records:

- `tenant_user`
  - `status = invited`
  - `is_active = false`
  - `central_user_id = null`
- `personal`
- optional `personal_department`
- optional `user_role`
- optional `user_permission`

The request row is then updated:

- `tenant_user_request.status = approved`
- `tenant_user_request.reviewed_by = tenant_admin`
- `tenant_user_request.reviewed_at = now()`
- `tenant_user_request.personal_id = personal.id`

At this stage the tenant user exists locally, but is still not active.

### 3. Activate Invited User

`tenant_admin` activates the invited user.

Before activation, the backend checks:

- tenant exists in central `tenant_registry`
- tenant is active
- active-user count is below the tenant quota

Quota rule:

```text
count(active tenant_user) < tenant_registry.number_of_authorized_accounts
```

If quota is exceeded:

- activation is rejected
- `tenant_user.status` remains `invited`
- no auth login is created

If quota is available:

- backend calls auth service
- auth service creates or reissues the login and central user mapping
- tenant user becomes `active`

### 4. Deactivate Or Suspend

After activation:

- `deactivate -> inactive`
- `suspend -> suspended`

Both `inactive` and `suspended` users do not consume active quota.

Reactivation must use the same activation path and quota check.

## Request Table

The request table stores request data before any tenant-local user exists.

```sql
CREATE TYPE request_source_enum AS ENUM (
  'manual',
  'excel_import',
  'api',
  'sync'
);

CREATE TYPE tenant_user_request_status_enum AS ENUM (
  'pending',
  'approved',
  'rejected'
);

CREATE TABLE tenant_user_request (
  id varchar(100) PRIMARY KEY,
  tenant_code varchar(50) NOT NULL,
  email varchar(255) NOT NULL,
  full_name varchar(255) NOT NULL,
  phone_number varchar(50),
  personal_id varchar(100),
  department_id varchar(100),
  role_ids jsonb,
  permission_codes jsonb,
  status tenant_user_request_status_enum NOT NULL DEFAULT 'pending',
  request_source request_source_enum NOT NULL DEFAULT 'manual',
  submitted_by varchar(100),
  reviewed_by varchar(100),
  reviewed_at timestamptz,
  rejection_reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz,
  created_by varchar(100),
  updated_by varchar(100),
  deleted_by varchar(100),
  is_deleted boolean NOT NULL DEFAULT false
);
```

Recommended indexes:

```sql
CREATE INDEX idx_user_request_tenant
ON tenant_user_request (tenant_code);

CREATE INDEX idx_user_request_status
ON tenant_user_request (status);

CREATE INDEX idx_user_request_source
ON tenant_user_request (request_source);

CREATE UNIQUE INDEX idx_user_request_tenant_email_pending
ON tenant_user_request (tenant_code, email)
WHERE status = 'pending';
```

## Tenant User Status Model

`tenant_user.status` should support:

- `invited`
- `active`
- `inactive`
- `suspended`

### Meaning

- `invited`
  - tenant-local user exists
  - auth login not yet activated
  - does not consume quota
- `active`
  - normal active tenant user
  - consumes quota
- `inactive`
  - disabled but not suspended
  - does not consume quota
- `suspended`
  - blocked by admin or policy
  - does not consume quota

## Identity Rule

Email must remain tenant-scoped, not globally unique across all companies.

Correct uniqueness scope:

```text
(company_code, email)
```

The same email is allowed in different companies.

## API Direction

### Tenant Management Backend

- `POST /api/users`
  - create a single `tenant_user_request`
- `POST /api/users/requests`
  - create multiple `tenant_user_request` rows
- `GET /api/users/requests`
  - list tenant-local requests
- `POST /api/users/requests/:id/self-approve`
  - create tenant-local `invited` user from request
- `POST /api/users/:id/activate`
  - quota check + auth provisioning + activate user
- `POST /api/users/:id/deactivate`
  - set `inactive`
- `POST /api/users/:id/suspend`
  - set `suspended`

### Auth Service

- direct provisioning endpoint for tenant-user activation
- no central-admin approval queue for manual tenant-admin creation

## End-To-End Flow

```text
tenant_admin
  -> tenant_user_request(pending)
  -> self approve
  -> tenant_user(invited)
  -> activate
  -> quota check
  -> auth service create login
  -> active
```
