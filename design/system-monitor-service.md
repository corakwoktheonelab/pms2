# System Monitor Microservice (Central Admin Only)

## Purpose

- Provide central-admin operational monitoring for VM/docker/service health.
- Visualize L0-L3 topology and status as a diagram.
- Aggregate login logs and monitor activity logs for troubleshooting.

## Access Control

- JWT required.
- Only allowed when:
  - `companyCode = ADMIN`
  - `accountType = central_admin`

## Ports

- FE: `41003` (`system-monitor-frontend`)
- BE: `31003` (`system-monitor-backend`)

## OS Desktop Integration

- Service id: `system-monitor`
- Visible only to central admin (`requiresCentralAdmin: true`)
- i18n keys:
  - `svc.systemMonitor.label`
  - `svc.systemMonitor.caption`

## APIs (Backend 31003)

- `GET /health`
  - Basic service liveness.
- `GET /api/monitor/topology?hostname=<host>`
  - Returns:
    - `summary`: total/healthy/unhealthy
    - `nodes`: FE/BE/DB status (HTTP/TCP checks)
    - `edges`: topology links for diagram rendering
- `GET /api/monitor/login-logs`
  - Forwards to login-history service (`LOGIN_HISTORY_URL`).
- `GET /api/monitor/activity-logs`
  - Returns monitor backend activity buffer.

## Runtime Configuration

- `BACKEND_PORT` default `31003`
- `FRONTEND_PORT` default `41003`
- `BACKEND_URL` for FE runtime routing (set to VM2 backend URL in split deployment)
- `JWT_SECRET` shared JWT secret
- `LOGIN_HISTORY_URL` upstream login history endpoint

## Deployment Notes

- In split VM deployment:
  - VM1 hosts FE `41003`
  - VM2 hosts BE `31003`
  - Set FE `BACKEND_URL` to VM2 BE URL.
- `LOGIN_HISTORY_URL` should point to reachable login backend endpoint from VM2.
