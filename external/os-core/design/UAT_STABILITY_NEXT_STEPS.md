# UAT Stability Next Steps (2026-02-23)

## Current Status
- System Monitor `502 Bad Gateway` in UAT has been fixed by runtime hotfix on VM2 (`10.14.1.21`).
- Verified after fix: topology summary is `total=12 healthy=12 unhealthy=0`.

## Runtime Fix Applied on UAT VM2
- File: `/home/theone/apps/system-monitor/.env`
- Effective values:
  - `MONITOR_PROFILE=uat`
  - `CENTRAL_DATABASE_URL=postgresql://postgres:postgres@10.14.1.17:10000/central_db?sslmode=disable`
  - `LOGIN_HISTORY_URL=http://login-service-backend:39999/api/services/login-history?page=1&limit=50`
- Docker network attachment required for `system-monitor-backend`:
  - `docker_default`
  - `tenant-management_default`

## Why It Recurred
- `generate-config.js` currently generates `system-monitor/.env` with development defaults:
  - `MONITOR_PROFILE=development`
  - `CENTRAL_DATABASE_URL` via `host.docker.internal:5433`
  - `LOGIN_HISTORY_URL` via `host.docker.internal`
- During deploy/regeneration, UAT settings can be overwritten by these defaults.

## Required Follow-up (Do Next Session)
1. Add environment-aware generation to `generate-config.js`.
   - Support explicit profile input (for example `--profile=uat`).
   - Output UAT-safe `MONITOR_PROFILE`, `CENTRAL_DATABASE_URL`, `LOGIN_HISTORY_URL`.
2. Add UAT override file for System Monitor.
   - Example: `.env.uat.vm2` managed on VM2 and loaded by compose/workflow.
3. Harden Gitea Actions.
   - Before `docker compose up`, assert required vars are UAT values.
   - After deploy, run smoke checks:
     - `GET /health`
     - `GET /api/monitor/topology` (with token)
     - `GET /api/monitor/login-logs` (expect HTTP 200)
4. Persist required network links.
   - Either put services on shared compose network or re-attach deterministically in deploy step.
5. Add rollback guardrails.
   - Keep last known good `.env` backup on VM2.
   - Add fast rollback command in runbook.

## Quick Verification Checklist
- `http://10.14.1.22:41003/runtime-config.js` points to `http://10.14.1.21:31003`.
- `system-monitor-backend` is running on VM2 and attached to both required networks.
- Topology summary in UI shows no red nodes for baseline services.
- Central Admin `41002` can load tenant endpoints successfully.
