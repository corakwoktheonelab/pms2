# SSO Session + Ticket Implementation Checklist

## 1. Objective
Standardize all microservices on a secure auth bootstrap pattern:

- No browser token leakage.
- No token in iframe URL.
- Stable user-context contract for FE, so required data is never missing.

This checklist applies to both development and UAT.

## 2. Target Flow (L0-L3 aligned)
1. User logs in via SSO.
2. SSO issues `sso_sid` (`HttpOnly + Secure`) cookie.
3. OS requests one-time bootstrap ticket from auth backend.
4. OS sends ticket to service iframe via `postMessage` with strict origin.
5. Service FE calls its L2 `POST /auth/exchange` with ticket.
6. L2 validates ticket with SSO backend and sets service session cookie (example `svc_sid`).
7. Service FE calls `GET /session/context` to get user/role/ui/serviceContext.
8. L2 calls L1 with short-lived internal token (audience-scoped).

## 3. Mandatory Data Contract (prevents missing microservice data)
All L2 services must implement:

- `GET /session/context`

Required response shape:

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
- Service FE must only read identity/role from this endpoint.
- Service-specific data goes into `serviceContext`.
- Breaking contract changes require `contextVersion` increment.

## 4. Implementation Checklist

### Phase A: Transport hardening
- [ ] Remove JWT from OS URL query during redirect.
- [ ] Remove JWT storage in `localStorage`/`sessionStorage`.
- [ ] Add strict `postMessage` origin allowlist (sender + receiver).
- [ ] Disable wildcard `targetOrigin = "*"` usage.

### Phase B: Session + ticket bootstrap
- [ ] SSO backend issues `sso_sid` cookie.
- [ ] Add one-time bootstrap ticket API (TTL 30-60s, single-use).
- [ ] Add L2 `POST /auth/exchange` endpoint.
- [ ] Add service session cookie (`svc_sid`) after successful exchange.
- [ ] Reject replayed/expired ticket with clear error code.

### Phase C: Context contract
- [ ] Add L2 `GET /session/context`.
- [ ] Ensure required fields (`user`, `role`, `ui`) always present.
- [ ] Implement `serviceContext` resolver per service.
- [ ] Add i18n role key support (`displayRoleKey`) for FE localization.

### Phase D: L2 -> L1 trust boundary
- [ ] L2 stops forwarding browser token to L1.
- [ ] L2 signs short-lived internal token for L1 calls.
- [ ] L1 verifies token audience/scope/service key.
- [ ] L1 enforces RBAC on claims + data ownership constraints.

### Phase E: Runtime + audit
- [ ] Use Redis for session/ticket/revocation records.
- [ ] Add key TTL policies:
  - [ ] `sess:*` (session)
  - [ ] `ticket:*` (bootstrap ticket)
  - [ ] `revoked:*` (revocation / replay protection)
- [ ] Add audit log for:
  - [ ] ticket issue
  - [ ] ticket exchange
  - [ ] exchange failure/replay
  - [ ] permission-denied at L1

### Phase F: Test gates
- [ ] Unit: ticket lifecycle (issue/exchange/replay/expire).
- [ ] Unit: session context contract shape validation.
- [ ] Integration: OS -> iframe bootstrap with strict origin.
- [ ] Smoke: `/auth/exchange`, `/session/context`, key business endpoints.
- [ ] Security regression: URL/localStorage token leakage check.

## 5. Rollout Plan
1. Enable in development behind feature flag (`AUTH_V2_ENABLED=true`).
2. Run both old/new flow in compatibility mode for one sprint.
3. Switch OS + first two services to new flow.
4. Remove old URL-token path and wildcard postMessage.
5. Promote to UAT after smoke and penetration checks pass.

## 6. Risk Controls
- Risk: some service requires extra user metadata.
  - Control: add new fields under `serviceContext` only (no token expansion).
- Risk: ticket replay.
  - Control: Redis single-use flag + short TTL.
- Risk: context drift across services.
  - Control: one canonical `contextVersion` schema with CI contract test.
