# Consultancy Portal Backend Implementation Blueprint V1

## 1. Objective
Build a production-ready backend for `consultancy-portal/frontend` with tenant isolation and SSO bootstrap compatible with existing LIMS platform standards.

This blueprint follows:
- `oss/design/layered-api-contract.md`
- `oss/design/sso-session-ticket-implementation-checklist.md`
- `oss/design/tenant-db-routing-tls13-implementation.md`
- `oss/design/os-service-registry-ops.md`

## 2. Architecture (V1)

### Layer placement
- VM1 FE: existing `consultancy-portal-frontend` (`:41006`)
- VM2 L2 backend: new `consultancy-portal-backend` (`:31006`)
- VM3 L1 data backend: optional in V1.1. In V1, L2 directly uses tenant DB routing service and tenant DB access for speed.

### Service role
- Accept shell ticket and exchange to service session cookie.
- Return canonical `/api/session/context`.
- Resolve tenant database from central routing table.
- Store and read consultancy form/workspace/doc data from tenant DB.

## 3. Multi-tenant Data Behavior

### Same tenant
Users under the same tenant company share the same consultancy workspaces and forms.

### Different tenants
Data is hard-isolated by DB endpoint.
- `ECTEST` -> tenant A DB
- `ONE` -> tenant B DB
- `TENANT_C` / `GDC` -> tenant C DB (configurable)

No cross-tenant query is allowed.

## 4. Auth and Session Flow
1. OS shell opens iframe.
2. Shell posts one-time ticket to FE.
3. FE calls `POST /api/auth/exchange`.
4. L2 validates with SSO backend `/api/auth/exchange-ticket`.
5. L2 sets `svc_sid_consultancy_portal` cookie (`HttpOnly`, `SameSite=Lax`, optional `Secure`).
6. FE calls `GET /api/session/context` and uses this as the single identity source.

## 5. API Contract (V1)

### Auth
- `POST /api/auth/exchange`
  - body: `{ ticket: string }`
  - result: `{ success, context }`
- `GET /api/session/context`
  - result:
    - `contextVersion`
    - `user`
    - `role`
    - `ui`
    - `serviceContext`

### Workspaces
- `GET /api/workspaces`
- `POST /api/workspaces`
- `PATCH /api/workspaces/:workspaceId`

### Documents
- `GET /api/workspaces/:workspaceId/documents`
- `GET /api/documents/:documentId`
- `PUT /api/documents/:documentId/content`
- `POST /api/documents/:documentId/publish`
- `GET /api/documents/:documentId/versions`

## 6. Tenant DB Schema (V1)

Use small stable relational core + JSON payload for dynamic long forms.

### `cp_workspace`
- `id` (text PK)
- `workspace_name` (text)
- `status` (text)
- `created_by` / `updated_by` (text)
- timestamps

### `cp_document`
- `id` (text PK)
- `workspace_id` (FK)
- `doc_code` (text) e.g. `p2-d4-art14-notification`
- `doc_title` (text)
- `current_version_no` (int)
- `is_archived` (bool)
- timestamps

### `cp_document_version`
- `id` (text PK)
- `document_id` (FK)
- `version_no` (int)
- `schema_version` (int)
- `payload` (jsonb)
- `checksum` (text)
- `created_by` (text)
- `created_at`

### `cp_audit_log`
- `id` (text PK)
- `entity_type` (text)
- `entity_id` (text)
- `action` (text)
- `before_data` (jsonb)
- `after_data` (jsonb)
- `actor` (text)
- `created_at`

## 7. Security and Isolation Controls
- `companyCode` is read from validated session JWT only.
- Incoming `x-tenant-code` is ignored in V1 FE endpoints.
- Tenant DB routing source priority:
  1. central `tenant_db_connection` active row
  2. env fallback map for compatibility
- DB password decryption supports `enc:v1:` when encryption key configured.

## 8. Runtime Config
- `PORT=31006`
- `JWT_SECRET`
- `SSO_BACKEND_BASE_URL` (default `http://host.docker.internal:39999`)
- `SERVICE_KEY=consultancy-portal`
- `SERVICE_SESSION_COOKIE_NAME=svc_sid_consultancy_portal`
- `CENTRAL_DATABASE_URL`
- `TENANT_A_DATABASE_URL`, `TENANT_B_DATABASE_URL`, `TENANT_C_DATABASE_URL`
- `TENANT_DB_PASSWORD_ENCRYPTION_KEY` (optional)

## 9. Initial Delivery Scope
### Included in V1
- Auth exchange + session context endpoints.
- Tenant DB resolver with central routing support.
- Workspace + document + version + publish APIs.
- SQL migration script for tenant DB tables.

### Deferred to V1.1+
- Attachments/object storage
- Rich RBAC matrix per form section
- L2 -> L1 split deployment
- Review workflow (draft/review/approve)

## 10. Acceptance Criteria
- Any tenant user can save and read consultancy form data within own tenant.
- Tenant A/B/C data not cross-visible.
- Browser uses service session cookie; no URL token usage.
- `/api/session/context` returns canonical schema required by platform.
