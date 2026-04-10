# LIMS Layered API Contract (VM1/VM2/VM3)

## 1. Scope
This document defines the enforced layer contract for both **development** and **UAT**.

- VM1: frontend only
- VM2: L2 service backends (business logic/orchestration)
- VM3: L1 data backends (one backend per DB table/domain contract)

## 2. Fixed Layer Topology

### VM1 (L0 Frontend)
- OS frontend entry: `:40000`
- SSO login frontend: `:49999`
- Service frontend range: `:41000-41999`
- Example: Central Admin FE `:41002`

Rules:
- No business logic.
- No direct DB access.
- Only calls VM2 L2 APIs.

### VM2 (L2 Service Backend)
- OS backend: `:30000`
- SSO backend: `:39999`
- Service L2 range: `:31000-31999`
- Example: Central Admin L2 BE `:31002`

Rules:
- Business logic/orchestration lives here.
- L2 calls VM3 L1 APIs only.
- L2 does not directly query tenant tables.

### VM3 (L1 Data Backend)
- Central table/data API range: `:20000-20999`
- Tenant table/data API range: `:21000-21999`
- Examples:
  - Central user table BE: `:20001`
  - Tenant table BE: `:21001`
  - Future project table BE: `:21002`

Rules:
- One backend service maps to one DB table/domain CRUD boundary.
- No business workflow calculation in L1.
- Deterministic CRUD/data contract only.

## 3. DB Topology
- Central DB: `10.14.1.17:10000`
- Tenant A DB: `10.14.1.18:10001`
- Tenant B DB: `10.14.1.19:10002`
- Tenant C DB: `10.14.1.25:10003`

Routing source of truth:
- `central_db.tenant_db_endpoint`
- `central_db.tenant_db_change_log`

## 4. Security Contract
- Control-plane routes require:
  - `companyCode = ADMIN`
  - `accountType = central_admin`
- Browser-side auth transport:
  - No access token in URL query.
  - No access token in `localStorage`/`sessionStorage`.
  - SSO session must use `HttpOnly + Secure` cookie.
  - OS sends one-time bootstrap ticket to iframe using `postMessage` with strict `targetOrigin` (no `*`).
- Service auth bootstrap:
  - Service FE exchanges bootstrap ticket with its L2 `/api/auth/exchange`.
  - L2 verifies ticket with SSO backend and issues service session cookie.
  - L2 exposes `GET /api/session/context` as the stable user-context contract for FE.
- L2-to-L1 auth model:
  - L2 does not pass browser tokens to L1.
  - L2 uses short-lived internal service token (audience/scopes constrained to L1 contract).
- L1 remains final authorization authority for data access.
- DB links target TLS min version `TLSv1.3`.

## 5. L1/L2 API Boundary

### L2 (VM2) public contract for FE
- Base path: `/api/control-plane`
- Endpoints:
  - `POST /auth/exchange`
  - `GET /session/context`
  - `GET /tenant-db-endpoints`
  - `GET /tenant-db-endpoints/:tenantCode`
  - `PATCH /tenant-db-endpoints/:tenantCode`
  - `POST /tenant-db-endpoints/:tenantCode/activate`
  - `POST /tenant-db-endpoints/:tenantCode/drain`
  - `POST /tenant-db-endpoints/:tenantCode/test-connection`
  - `GET /tenant-db-change-logs`

### L1 (VM3) data contract
- Central control-plane base path: `/api/admin`
- L2-to-L1 mapping is 1:1 in this phase.

Error pass-through:
- L2 returns upstream L1 status/body for business errors.
- L2 returns `502` only for network/upstream-unreachable failures.

### Session Context Contract (required)
To avoid missing fields across microservices, L2 must return a canonical context payload:

```json
{
  "contextVersion": 1,
  "user": {
    "id": "central-user-id",
    "email": "user@example.com",
    "companyCode": "ONE",
    "accountType": "tenant_admin"
  },
  "role": {
    "displayRoleKey": "role.tenant_admin",
    "tenantRoleName": "Laboratory Manager",
    "permissions": ["users.read", "users.write"]
  },
  "ui": {
    "locale": "zh-HK",
    "theme": "light",
    "timezone": "Asia/Hong_Kong"
  },
  "serviceContext": {}
}
```

Rules:
- `user`, `role`, and `ui` are mandatory for all services.
- Service-specific data must be returned under `serviceContext`.
- New fields are additive only; bump `contextVersion` on breaking changes.

## 6. Service Delivery Rules
For each new microservice:
1. FE goes to VM1 (`41xxx`).
2. L2 BE goes to VM2 (`31xxx`).
3. L1 BE(s) go to VM3 (`20xxx/21xxx`) and map to table/domain boundary.
4. FE and L2 are one-to-one by service.
5. L1 remains reusable under central control.

## 7. Current Baseline (2026-02-23)
- Central Admin FE: `41002`
- Central Admin L2 BE: `31002`
- L1 central backend: `20001`
- L1 tenant backend: `21001`
- Tenant C DB endpoint: `10.14.1.25:10003`

This baseline must remain identical between development and UAT.
