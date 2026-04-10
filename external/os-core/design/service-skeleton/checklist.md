# Service Delivery Checklist

## Contract
- [ ] L1 OpenAPI published (`/api/v1/...`)
- [ ] L2 OpenAPI published (`/api/v1/...-orchestrator/...`)
- [ ] Request/response examples added
- [ ] Error codes follow layered contract

## Security
- [ ] JWT required for all non-public endpoints
- [ ] No token in URL/localStorage/sessionStorage
- [ ] SSO/session cookie uses `HttpOnly + Secure` and appropriate `SameSite`
- [ ] Iframe bootstrap implements one-time ticket exchange (`POST /auth/exchange`)
- [ ] `postMessage` sender/receiver both enforce strict origin allowlist
- [ ] `GET /session/context` implemented (with `contextVersion`)
- [ ] `ROLE_REQUIRED` enforced at L1 boundary
- [ ] L2 uses internal short-lived token to call L1 (no browser token forwarding)

## OS Platform Integration
- [ ] Service registered in `os_service_registry` with correct `service_key` and `auth_mode`
- [ ] Service registered in `login-service-frontend/public/services/services-list.js` with matching `serviceKey` and `authMode`
- [ ] `os_service_registry` DB schema matches Prisma client (`environment_code` and all mapped columns present)
- [ ] `POST /api/auth/session-ticket` returns 200 for this service's `serviceKey`
- [ ] Shell `postAuthToIframe` sends auth identity even when ticket issuance fails (separate try/catch)
- [ ] Frontend `postMessage` handler accepts origins from both `osFrontendOrigin` and `loginUrl`
- [ ] Frontend handles shell-auth timeout gracefully (proceeds with valid cookie session, does not block page)
- [ ] `theone-service.manifest.json` present in repo root with `serviceKey`, `authMode`, `displayName`

## Runtime
- [ ] L2 network target to L1 is configurable by env
- [ ] Timeouts and retries defined
- [ ] Correlation/request ID propagation enabled
- [ ] Redis TTL defined for session/ticket/revocation keys

## Testing
- [ ] Unit tests for L1 DTO validation
- [ ] Unit tests for ticket exchange/session-context flow
- [ ] Smoke tests: `POST /auth/exchange`, `GET /session/context`, 200 / 400 / 401 / 403 / 404 / 502
- [ ] Shell integration smoke: open from Desktop → Auth trace shows `shell-auth-message` → `exchange-success` → `identity-confirmed`

## Handover
- [ ] API examples for FE team
- [ ] Env sample documented
- [ ] Runbook for deployment and rollback
