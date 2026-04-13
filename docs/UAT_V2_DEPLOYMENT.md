# UAT v2 Deployment — Release-based + Rollback

## Architecture Overview

```
VM3 (core)          VM2 (services)        VM1 (frontends)
┌─────────────────┐ ┌─────────────────┐  ┌─────────────────────┐
│ redis            │ │ tenant-mgmt-be  │  │ login-service-fe    │
│ rabbitmq         │ │ system-monitor  │  │ os-frontend-app     │
│ login-service-be │ │ cra-reporting   │  │ tenant-mgmt-fe      │
│ (+ DB migrations)│ │   -backend      │  │ system-monitor-fe   │
└─────────────────┘ └─────────────────┘  │ cra-reporting-fe    │
                                          └─────────────────────┘
```

## What's New in v2

| Feature | v1 | v2 |
|---------|----|----|
| Deploy model | Overwrite in-place | `releases/<tag>` + symlink |
| Rollback | Manual `.bak` restore | `--action rollback` (instant symlink swap) |
| Per-VM compose | Shared base+auth+tenant+monitor | `docker-compose.vm{1,2,3}.yml` |
| Workflow rollback | Not supported | `target=rollback` in workflow_dispatch |
| Health check | Plain 200 only | `--health-mode plain\|json` |
| Tenant fan-out | Code sync only | Code sync + remote migration support |

## Files

| File | Purpose |
|------|---------|
| `infrastructure/docker/docker-compose.vm1.yml` | Frontend services overlay |
| `infrastructure/docker/docker-compose.vm2.yml` | Service backends overlay |
| `infrastructure/docker/docker-compose.vm3.yml` | Core services overlay |
| `scripts/deploy-uat-v2.sh` | Main deploy script (release + rollback) |
| `scripts/tenant-migrate-remote.sh` | Fan-out tenant migration to DB hosts |
| `scripts/start-uat-v2.sh` | Quick local all-in-one deploy |
| `.gitea/workflows/uat-deploy-v2.yml` | CI/CD workflow |
| `.env.uat.v2.example` | Example env with v2 additions |

## Release Structure

```
/home/theone/src/OS/
├── releases/
│   ├── 20260409-143000/     ← release snapshot
│   ├── 20260409-160000/     ← newer release
│   ├── current -> 20260409-160000/
│   └── previous -> 20260409-143000/
```

## Service Names (Verified Against Repo)

These are the **exact** service names used across all compose files:

**VM3 (core):**
- `redis` → container: `os_auth_redis`
- `rabbitmq` → container: `os_rabbitmq`
- `login-service-backend` → container: `os_auth_login_service_backend`

**VM2 (services):**
- `tenant-management-backend` → container: `os_auth_tenant_management_backend`
- `system-monitor-backend` → container: `os_auth_system_monitor_backend`
- `cra-reporting-backend` → container: `os_auth_cra_reporting_backend`

**VM1 (frontends):**
- `login-service-frontend` → container: `os_auth_login_service_frontend`
- `os-frontend-app` → container: `os_auth_os_frontend_app`
- `tenant-management-frontend` → container: `os_auth_tenant_management_frontend`
- `system-monitor-frontend` → container: `os_auth_system_monitor_frontend`
- `cra-reporting-frontend` → container: `os_auth_cra_reporting_frontend`

## Deploy Order

```bash
# 1. VM3 — core + DB migrations
./scripts/deploy-uat-v2.sh --role vm3_core --image-tag v2.0.1

# 2. VM2 — service backends
./scripts/deploy-uat-v2.sh --role vm2_service --image-tag v2.0.1

# 3. VM1 — frontends
./scripts/deploy-uat-v2.sh --role vm1_frontend --image-tag v2.0.1

# 4. (Optional) Tenant fan-out
./scripts/deploy-uat-v2.sh --role manifest-tenant-db-hosts --image-tag v2.0.1
./scripts/tenant-migrate-remote.sh
```

## Rollback

```bash
# Rollback a specific VM role
./scripts/deploy-uat-v2.sh --role vm3_core --action rollback

# Or via workflow: select target=rollback in Gitea Actions
```

The rollback swaps `current` → `previous` symlinks and re-runs `docker compose up` from the previous release directory.

## New .env.uat Variables (v2)

Add these to your existing `.env.uat`:

```bash
# VM host mapping (for cross-VM service discovery in split-VM mode)
VM1_HOST=10.14.1.22
VM2_HOST=10.14.1.21
VM3_HOST=10.14.1.21

# Health check mode
OS_DEPLOY_HEALTH_MODE=plain

# RabbitMQ credentials (if not already set)
RABBITMQ_DEFAULT_USER=admin
RABBITMQ_DEFAULT_PASS=password
```

## Backward Compatibility

- v1 scripts (`deploy-uat-safe.sh`, `start-uat.sh`) remain untouched
- v1 workflow (`uat-deploy.yml`) remains untouched
- Original compose overlays (`docker-compose.base.yml`, `auth.yml`, `tenant.yml`, `monitor.yml`) are still used by `deploy_all()` in v2 for single-host mode
- v2 adds **new** files only; no existing files modified

## Upgrading from v1

1. Copy `.env.uat.v2.example` additions into your `.env.uat`
2. `chmod +x scripts/deploy-uat-v2.sh scripts/tenant-migrate-remote.sh scripts/start-uat-v2.sh`
3. Start with `--role vm3_core`, then `vm2_service`, then `vm1_frontend`
4. Once stable, switch your Gitea Actions to use `uat-deploy-v2.yml`
