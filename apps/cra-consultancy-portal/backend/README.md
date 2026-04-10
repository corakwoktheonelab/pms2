# Consultancy Portal Backend (V1)

L2 backend for consultancy portal with SSO ticket exchange and tenant-isolated document storage.

## Run

1. Install dependencies
   - `npm install`
2. Prepare env
   - copy `.env.example` to `.env` and fill values
3. Start
   - `npm start`

## Smoke Test

Run one command to verify:
- health endpoint
- form state save/load
- cross-tenant isolation

Command:
- `npm run smoke`

Optional overrides:
- `BACKEND_URL` (default `http://127.0.0.1:31006`)
- `DOC_CODE` (default `p2-d4-art14-notification`)
- `JWT_SECRET` (default reads from `/home/theone/apps/services.json`)

## Key Endpoints

- `GET /health`
- `POST /api/auth/exchange`
- `GET /api/session/context`
- `GET /api/workspaces`
- `POST /api/workspaces`
- `PATCH /api/workspaces/:workspaceId`
- `GET /api/workspaces/:workspaceId/documents`
- `GET /api/documents/:documentId`
- `PUT /api/documents/:documentId/content`
- `POST /api/documents/:documentId/publish`
- `GET /api/documents/:documentId/versions`
- `GET /api/progress/client-view`
- `GET /api/progress/project-profile`
- `PUT /api/progress/project-profile`
- `GET /api/progress/deliverable-plans`
- `PUT /api/progress/deliverable-plans`

## Notes

- Data is shared within a tenant and isolated across tenants by DB routing.
- Tenant DB schema can be initialized automatically when `AUTO_INIT_TENANT_SCHEMA=true`.
- Apply `sql/001_consultancy_tables.sql` to each tenant DB for controlled production rollout.
