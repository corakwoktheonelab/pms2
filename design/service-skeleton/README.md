# Microservice Service Skeleton (L1/L2)

This folder is the starter kit for new service teams.

## What is included
- `openapi/l1-service-crud.v1.yaml`
- `openapi/l2-service-orchestrator.v1.yaml`
- `nest/l1/*` (NestJS L1 CRUD template)
- `nest/l2/*` (NestJS L2 adapter template)
- `checklist.md`

## How to use
1. Copy this folder to your service repository.
2. Replace placeholders:
   - `SERVICE_KEY` (example: `inventory`)
   - `RESOURCE` (example: `item`)
   - `ROLE_REQUIRED` (example: `tenant_admin`)
3. Keep route boundaries:
   - L1: `/api/v1/<service-key>/<resource>`
   - L2: `/api/v1/<service-key>-orchestrator/*`
4. Use session cookie + one-time bootstrap ticket for FE auth bootstrap (`/auth/exchange`).
5. Expose `GET /session/context` from L2 as the single FE identity/role context source.
6. L2 calls L1 with internal short-lived token (do not forward browser token).
7. Keep error passthrough for L1 4xx/5xx and use `502` only for network/upstream unreachable.

## Ownership
- Feature teams: FE + service L1 + service L2 integration.
- Central team: central control-plane + auth model + platform governance.
