# CRA Reporting Live Rollout Checklist

Date: 2026-03-31

Goal:
- Keep login and tenant assignment in central DB.
- Route CRA company data to tenant DBs.
- Keep the platform launcher at `http://10.14.1.24:49999` loading the latest CRA frontend from `:41005`.

Pre-deploy checks:
- Verify `login-service-backend` is healthy on `:39999`.
- Verify CRA frontend is still launched by the OS shell from `http://{hostname}:41005/`.
- Verify central DB contains active `tenant_db_endpoint` rows for the target companies.
- Verify tenant DBs contain CRA schema tables.
- Verify central DB contains `cra_user_tenant_access` assignments for any central admin accounts that need CRA access.

Live env alignment:
- Rotate OSS `JWT_SECRET` away from the repository placeholder.
- Reuse the same `JWT_SECRET` in CRA backend so it can verify upstream SSO service sessions.
- Configure CRA `DATA_SERVICE_INTERNAL_TOKEN` with a non-placeholder secret.
- Configure CRA `TENANT_DB_PASSWORD_ENCRYPTION_KEY` so data-service can decrypt tenant DB credentials from central routing tables.
- Configure CRA `CENTRAL_DATABASE_URL` and `DATABASE_URL` to the central DB reachable from `docker_pms-net`.
- Configure CRA `SSO_BACKEND_BASE_URL=http://login-service-backend:39999`.
- Keep CRA frontend `BACKEND_URL=http://host.docker.internal:31005`.
- Configure CRA `CORS_ALLOWED_ORIGINS` so backend accepts the live iframe/frontend origins, for example `http://{hostname}:41005,http://{hostname}:40000,http://{hostname}:49999`.

Deployment order:
1. Recreate `login-service-backend` with the rotated `JWT_SECRET`.
2. Recreate `cra-reporting-data-service` with tenant routing enabled.
3. Recreate `cra-reporting-backend` with the aligned `JWT_SECRET`.
4. Recreate `cra-reporting-frontend`.
5. Re-login through `49999` and verify CRA session bootstrap.

Post-deploy smoke:
- `GET http://10.14.1.24:39999/health`
- `GET http://10.14.1.24:31005/health`
- `GET http://10.14.1.24:31005/api/data-service/health`
- `GET http://10.14.1.24:41005/runtime-config.js`
- Verify runtime config shows `serviceVersion: "1.1.0"` and `workspaceDataMode: "live"`.
- Verify central admin session context resolves an effective tenant via `tenantAccess`.
- Verify CRA product/BOM requests create rows in the tenant DB, not `central_db`.
- Verify tenant users cannot switch to another company with `x-target-company-code`.

Rollback:
1. Restore `/home/theone/apps/oss/docker/.env.backup.20260331_172147`.
2. Restore `/home/theone/apps/cra-reporting/.env.backup.20260331_172147`.
3. Recreate `login-service-backend`, `cra-reporting-data-service`, `cra-reporting-backend`, and `cra-reporting-frontend`.
