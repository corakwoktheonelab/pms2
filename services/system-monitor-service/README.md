# System Monitor Microservice

- Frontend port: `41003`
- Backend port: `31003`
- Access control: `companyCode=ADMIN` + `accountType=central_admin`

## Start

```bash
cp .env.example .env
docker compose up -d --build
```

## Notes

- `BACKEND_URL` should point to monitor backend (VM2) when FE and BE are split across machines.
- `LOGIN_HISTORY_URL` defaults to `host.docker.internal` for Docker-to-host access.
- `CENTRAL_DATABASE_URL` is used by monitor backend to read routing targets from central tables:
  - `monitor_service_target_profile`
  - `monitor_service_edge_profile`
  - `monitor_vm_storage_target_profile`
- `MONITOR_PROFILE` selects which platform targets to use (e.g. `development`, `uat`).
- Local `development` now uses the runtime Docker env topology instead of stale central DB rows, auto-syncs that topology on startup, and checks services via the Docker network names.
- The topology UI separates probe targets from display targets, so operators see host-facing URLs while health checks still use Docker-internal endpoints.
- The topology UI supports three views:
  - `Operational`
  - `Security Overlay`
  - `Combined`
- Security overlay renders JWT/session dependencies as dashed lines distinct from business/data flow.
- VM storage chart settings:
  - `VM_STORAGE_CRITICAL_FREE_PERCENT` (default `10`)
  - `VM_STORAGE_LOCAL_PATH` (default `/`)
  - optional `VM_STORAGE_TARGETS` JSON array (for multiple VM definitions, supports `mode=local|ssh`)
  - optional SSH settings:
    - `VM_STORAGE_SSH_USER`
    - `VM_STORAGE_SSH_KEY_PATH`
    - `VM_STORAGE_SSH_CONNECT_TIMEOUT_SEC`
    - `VM_STORAGE_SSH_STRICT_HOST_KEY_CHECKING`

## Endpoints

- `GET /health`
- `GET /api/monitor/topology`
- `GET /api/monitor/vm-storage`
- `GET /api/monitor/vm-storage-targets` (central admin only)
- `GET /api/monitor/login-logs`
- `GET /api/monitor/activity-logs`
- `GET /api/monitor/routing?profile=development` (central admin only)
- `POST /api/monitor/routing/sync` (central admin only)
- `DELETE /api/monitor/routing/:profile/nodes/:nodeId` (central admin only)
- `DELETE /api/monitor/routing/:profile/edges/:edgeId` (central admin only)

## UAT Deployment

- Workflow file: `.gitea/workflows/uat-deploy.yml`
- Deploy targets:
  - VM1 frontend (`docker-compose.vm1.frontend.yml`)
  - VM2 backend (`docker-compose.vm2.backend.yml`)
- Smoke test:
  - Calls `GET /api/monitor/vm-storage` on VM2 after deploy.

## Routing Sync Script

Auto-sync routing from root `services.json` into central routing tables:

```bash
cd backend
npm run sync:routing
```

Custom usage:

```bash
node scripts/sync-monitor-routing.js --profile=development --prune --hostname-template={hostname} --updated-by=ci
```
