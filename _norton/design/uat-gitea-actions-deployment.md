# UAT Deployment (Dev/UAT Same Layer Structure)

## 1. Required Topology (must match development)

- VM1 `10.14.1.22`
  - SSO Login FE `:49999`
  - OS FE `:40000`
  - Service FE range `:41000-41999`
  - Central Admin FE `:41002`

- VM2 `10.14.1.21`
  - OS backend `:30000`
  - SSO backend `:39999`
  - Service L2 backend range `:31000-31999`
  - Central Admin L2 `:31002`

- VM3 `10.14.1.20`
  - L1 central backend range `:20000-20999`
  - L1 tenant backend range `:21000-21999`
  - Central user L1 `:20001`
  - Tenant L1 `:21001`

- DB VMs
  - Central DB `10.14.1.17:10000`
  - Tenant A DB `10.14.1.18:10001`
  - Tenant B DB `10.14.1.19:10002`
  - Tenant C DB `10.14.1.25:10003`

## 2. Repository Workflows

### OS-Core workflow
File: `.gitea/workflows/uat-deploy.yml`

Deploy targets:
- `vm1_frontend`
- `vm3_l1_central`
- `all`

Compose used:
- VM1: `docker/docker-compose.vm1.frontend.yml`
- VM3: `docker/docker-compose.vm3.l1-central.yml`

### Tenant-Management workflow
File: `.gitea/workflows/uat-deploy.yml`

Deploy targets:
- `vm1_frontend`
- `vm2_l2_backend`
- `vm3_l1_backend`
- `all`

Compose used:
- VM1: `docker-compose.vm1.frontend.yml`
- VM2: `docker-compose.vm2.l2.backend.yml`
- VM3: `docker-compose.vm3.l1.backend.yml`

## 3. Required Gitea Secrets

Common (both repos):
- `UAT_SSH_PRIVATE_KEY`
- `UAT_SSH_USER`
- `UAT_VM1_HOST`
- `UAT_VM2_HOST`
- `UAT_VM3_HOST`
- `UAT_VM4_HOST` (optional, default `10.14.1.17` for routing guard)

OS-Core repo:
- `UAT_OS_CORE_PATH_VM1`
- `UAT_OS_CORE_PATH_VM3`

Tenant-Management repo:
- `UAT_TENANT_MGMT_PATH_VM1`
- `UAT_TENANT_MGMT_PATH_VM2`
- `UAT_TENANT_MGMT_PATH_VM3`

## 4. Required env files on target VMs

### VM3 (OS-Core)
- `<UAT_OS_CORE_PATH_VM3>/docker/.env.vm3.l1`
- reference: `docker/.env.vm3.l1.example`

### VM2 (Tenant-Management L2)
- `<UAT_TENANT_MGMT_PATH_VM2>/.env.uat.vm2`
- reference: `.env.uat.vm2.example`
- must keep `BACKEND_PORT=31002`

### VM3 (Tenant-Management L1)
- `<UAT_TENANT_MGMT_PATH_VM3>/.env.uat.vm3`
- reference: `.env.uat.vm3.example`
- must keep `BACKEND_PORT=21001`

## 5. Deployment order
1. OS-Core `vm3_l1_central`
2. Tenant-Management `vm3_l1_backend`
3. Tenant-Management `vm2_l2_backend`
4. OS-Core `vm1_frontend`
5. Tenant-Management `vm1_frontend`

## 6. Post-deploy checks

- VM3
  - `curl -fsS http://10.14.1.20:20001/api-docs`
  - `curl -fsS http://10.14.1.20:21001/health`

- VM2
  - `curl -fsS http://10.14.1.21:31002/health`

- VM1
  - Open `http://10.14.1.22:41002`
  - Verify FE requests go to `10.14.1.21:31002`

- Routing
  - Verify central routing table points Tenant C to `10.14.1.25:10003`.
  - Verify active tenant codes are only `ECTEST`, `GDC`, `ONE`.
  - Verify no legacy `TENANT_A/B/C` rows remain active in routing.

## 6.1 Automatic Routing Guard (new)

All UAT deploy workflows now run a post-deploy `guard-central-routing` job.

Guard checks:

1. `tenant_db_endpoint` active rows must be exactly:
   - `ECTEST`
   - `GDC`
   - `ONE`
2. No duplicate active endpoint target (`db_host + db_port + db_name`)
3. No active legacy endpoint code matching `TENANT_*`
4. No legacy `TENANT_A/B/C` in `login.company_code`

If any check fails, workflow fails immediately to stop drift from Development -> UAT deploy.

## 7. Rollback rule
- Re-run workflow on previous Git commit for the affected target only.
- Never change VM role boundaries during rollback.
