# UAT Marketplace Deploy Checklist

## Why UAT kept breaking

Recent UAT incidents came from **environment drift**, not a single bad code change:

- frontend, backend, and central DB schema were updated out of order
- `login-service-backend` on VM2 points to the external central DB at `10.14.1.17:10000`, so updating VM2 containers alone is not enough
- required marketplace worker env values such as `LOGIN_FRONTEND_PORT` and `OS_FRONTEND_PORT` were missing on VM2
- VM1 and VM2 are not currently deployed from one atomic artifact, so partial deploys can leave the environment in a mixed version state

## Required UAT topology

- VM1 `10.14.1.22`
  - `login-service-frontend` on `49999`
  - `os-frontend` on `40000`
  - `admin-user-management-frontend` on `41004`
- VM2 `10.14.1.21`
  - `login-service-backend` on `39999`
  - `admin-user-management-backend` on `31004`
- Central DB `10.14.1.17:10000/central_db`

## Marketplace preflight contract

`login-service-backend` now exposes:

- `GET /health/marketplace`

The route must return `200` with `"ready": true` before UAT is considered deploy-safe.

Preflight currently fails when any of these are missing:

- central DB tables:
  - `service_catalog_release`
  - `service_installation`
  - `service_runtime_allocation`
  - `service_route_binding`
  - `service_install_operation`
  - `service_install_operation_log`
- required env values on VM2:
  - `LOGIN_FRONTEND_PORT`
  - `OS_FRONTEND_PORT`
  - `OS_REGISTRY_ENVIRONMENT`

## Mandatory deployment order

1. Apply marketplace schema and OS registry environment schema to the external central DB.
2. Verify VM2 env file contains the required marketplace worker variables.
3. Deploy VM2 `login-service-backend`.
4. Deploy VM2 `admin-user-management-backend`.
5. Deploy VM1 `admin-user-management-frontend`.
6. Sync catalog if this release changes marketplace catalog behavior.
7. Run the smoke test script.
8. Only then open `Service Installation` in the browser.

## Step-by-step commands

### 1. Apply marketplace schema

From a workstation that can reach `10.14.1.17:10000`:

```bash
PGPASSWORD=postgres psql \
  'postgresql://postgres:postgres@10.14.1.17:10000/central_db?sslmode=disable' \
  -f /home/theone/apps/oss/scripts/central_marketplace_schema.sql

PGPASSWORD=postgres psql \
  'postgresql://postgres:postgres@10.14.1.17:10000/central_db?sslmode=disable' \
  -f /home/theone/apps/oss/scripts/central_os_registry_environment.sql
```

### 2. Verify VM2 env file

File:

- `/home/theone/apps/oss/docker/.env.uat.vm2`

Must contain:

```dotenv
LOGIN_FRONTEND_PORT=49999
OS_FRONTEND_PORT=40000
MARKETPLACE_PREFLIGHT_STRICT=true
MARKETPLACE_REQUIRE_GITEA_AUTH=true
GITEA_USERNAME=REPLACE_ME
GITEA_PASSWORD=REPLACE_ME
MARKETPLACE_DOCKER_NETWORK=docker_default
MARKETPLACE_PUBLIC_HOST_UAT=10.14.1.21
OS_REGISTRY_ENVIRONMENT=uat
```

Quick check:

```bash
ssh 10.14.1.21 "grep -E '^(LOGIN_FRONTEND_PORT|OS_FRONTEND_PORT|OS_REGISTRY_ENVIRONMENT|MARKETPLACE_PREFLIGHT_STRICT|MARKETPLACE_REQUIRE_GITEA_AUTH|MARKETPLACE_DOCKER_NETWORK|MARKETPLACE_PUBLIC_HOST_UAT|GITEA_USERNAME|GITEA_PASSWORD|GITEA_TOKEN)=' /home/theone/apps/oss/docker/.env.uat.vm2"
```

### 3. Deploy VM2 backend services

At minimum, recreate:

- `login-service-backend`
- `admin-user-management-backend`

### 4. Deploy VM1 frontend service

At minimum, recreate:

- `admin-user-management-frontend`

### 5. Run smoke test

From a workstation with network access to UAT:

```bash
/home/theone/apps/oss/scripts/uat_marketplace_smoke.sh
```

The script must finish with `UAT marketplace smoke test passed`.

## Smoke test expectations

The smoke test validates:

- central DB marketplace tables exist
- `GET http://10.14.1.21:39999/health/marketplace` returns `200`
- `http://10.14.1.22:41004/os-services.html` contains the installer monitor UI
- unauthenticated proxy calls on `41004` return `401`, not `404` or `500`

## Workflow gate

The UAT workflow now gates marketplace deploys in two stages:

1. `deploy-vm2-login-backend`
   - verifies `.env.uat.vm2` contains `CENTRAL_DATABASE_URL`, `LOGIN_FRONTEND_PORT`, `OS_FRONTEND_PORT`, `OS_REGISTRY_ENVIRONMENT=uat`, and `MARKETPLACE_PREFLIGHT_STRICT=true`
   - applies [`central_marketplace_schema.sql`](/home/theone/apps/oss/scripts/central_marketplace_schema.sql) to the external central DB
   - applies [`central_os_registry_environment.sql`](/home/theone/apps/oss/scripts/central_os_registry_environment.sql) to the external central DB
   - deploys `login-service-backend`
   - blocks the workflow unless `GET /health/marketplace` returns `200` with `"ready": true`

2. `smoke-marketplace`
   - runs [`uat_marketplace_smoke.sh`](/home/theone/apps/oss/scripts/uat_marketplace_smoke.sh)
   - blocks the workflow if the admin frontend path, backend health route, proxy routes, or marketplace tables are not correct

You can also run the gate without deploying by dispatching the workflow with target `marketplace_smoke`.

## Recovery rules

- If smoke test fails on schema: re-apply `central_marketplace_schema.sql`
- If OS entries still override across environments: re-apply `central_os_registry_environment.sql`, then verify `OS_REGISTRY_ENVIRONMENT=uat` on VM2
- If smoke test fails on env: fix `/home/theone/apps/oss/docker/.env.uat.vm2` and recreate `login-service-backend`
- If install fails with tarball `404`: verify UAT Gitea auth is configured; private repos require `GITEA_TOKEN` or `GITEA_USERNAME` + `GITEA_PASSWORD`
- If install fails with Docker network not found: set `MARKETPLACE_DOCKER_NETWORK` to the actual VM2 runtime network, currently `docker_default` on UAT
- If service opens blank/white after install: verify `MARKETPLACE_PUBLIC_HOST_UAT` points to the runtime host that exposes marketplace ports, currently `10.14.1.21`
- If smoke test fails on proxy route `404`: backend/frontend versions are mismatched; redeploy VM2 backend first, then VM1 frontend
- If smoke test fails on proxy route `500`: check `docker logs login-service-backend` first; most likely schema or env drift

## Current limitations

- VM1 is not yet managed as a clean git repo checkout
- VM2 may still have a dirty worktree
- deploys are still targeted sync + container rebuild, not a single immutable release artifact

This checklist reduces drift, but the long-term fix is still artifact-based deploys with schema migration as an explicit pre-step.
