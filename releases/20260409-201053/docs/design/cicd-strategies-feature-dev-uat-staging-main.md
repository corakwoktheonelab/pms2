# CI/CD Strategies For `feature -> dev -> uat -> staging -> main`

## Scope

This document is based on the current state of three codebases:

- [`/Users/corakwok/src/OS`](/Users/corakwok/src/OS)
- [`/Users/corakwok/src/OS-Merged`](/Users/corakwok/src/OS-Merged)
- [`/Users/corakwok/src/OS-Core`](/Users/corakwok/src/OS-Core)

and two missing service archives:

- [`/Users/corakwok/Downloads/System-Monitor-main.zip`](/Users/corakwok/Downloads/System-Monitor-main.zip)
- [`/Users/corakwok/Downloads/Tenant-Management-main.zip`](/Users/corakwok/Downloads/Tenant-Management-main.zip)

## What Exists Today

### `OS`

`OS` is the best candidate for the future monorepo. It already uses an `apps/` and `infrastructure/` layout:

- `apps/login-service-backend`
- `apps/login-service-frontend`
- `apps/os-frontend-app`
- `infrastructure/docker`

To become a true monorepo, it still needs:

- `apps/system-monitor-backend`
- `apps/system-monitor-frontend`
- `apps/tenant-management-backend`
- `apps/tenant-management-frontend`
- cleanup of nested Git repositories such as `apps/login-service-frontend/.git`

### `OS-Merged`

`OS-Merged` is an integration-style repository with one Gitea workflow that already deploys by VM role:

- VM1: frontend
- VM3: L1 central backend
- monitor routing sync on VM2

This is a good reference for a transitional CI/CD model.

### `OS-Core`

`OS-Core` claims to be a monorepo, but operationally it still behaves more like a federated or multi-repo deployment setup:

- app-only compose
- external or separately deployed databases
- one UAT deploy workflow
- nested Git repo under `login-service-frontend/.git`

This fits a multi-repo release-train strategy better than a true monorepo strategy.

### Missing Services

The two ZIP projects are already service-shaped and CI-ready:

- `System-Monitor`
  - separate `backend/` and `frontend/`
  - existing `.gitea/workflows/uat-deploy.yml`
  - existing VM1/VM2 deploy compose files
- `Tenant-Management`
  - separate `backend/` and `frontend/`
  - existing `.gitea/workflows/uat-deploy.yml`
  - existing VM1/VM2/VM3 deploy compose files

They can be added to `OS` with low friction.

## Promotion Rule Used In All 3 Strategies

Use the same promotion meaning in every strategy:

- `feature/*`
  - developer branch
  - run lint, unit tests, changed-service build, container build
- `dev`
  - integration branch
  - auto deploy to shared dev
  - run API smoke tests and frontend sanity checks
- `uat`
  - business/UAT branch
  - manual promotion from `dev`
  - deploy to UAT VMs and run workflow smoke tests
- `staging`
  - production-like branch
  - manual promotion from `uat`
  - frozen candidate, run full regression and security scan
- `main`
  - production branch
  - fast-forward or release tag from `staging`
  - production deployment only after approval

Recommended merge policy:

- `feature/* -> dev`: PR required, at least 1 reviewer
- `dev -> uat`: release PR, QA signoff
- `uat -> staging`: release PR, UAT signoff
- `staging -> main`: release PR, production approval

## Strategy 1: Full Monorepo With Path-Based Pipelines

### Best Fit

- target state for `OS`
- after importing `System-Monitor` and `Tenant-Management`

### Repository Shape

Recommended target layout:

```text
OS/
  apps/
    login-service-backend/
    login-service-frontend/
    os-frontend-app/
    system-monitor-backend/
    system-monitor-frontend/
    tenant-management-backend/
    tenant-management-frontend/
  packages/
    shared-ci/
    shared-config/
    shared-ui/
  infrastructure/
    docker/
    environments/
      dev/
      uat/
      staging/
      prod/
```

### CI/CD Flow

1. `feature/*`
   - detect changed paths
   - build and test only impacted apps
   - build only impacted Docker images
2. `dev`
   - publish images with `dev-<sha>`
   - deploy changed services to dev
3. `uat`
   - promote the same image digests from `dev`
   - deploy to UAT VMs with environment overlays
4. `staging`
   - promote the same image digests again
   - run full compose or Helm validation in production-like setup
5. `main`
   - promote approved digests only

### Advantages

- single place for branch control
- easiest cross-service change management
- one pipeline can validate backend/frontend contract changes
- easiest way to add `System-Monitor` and `Tenant-Management`

### Risks

- requires nested Git cleanup first
- one bad repo-wide change can block every team
- build graph and caching need discipline

### Recommended Tooling

- Gitea Actions reusable workflows
- path filters per app
- Docker image registry with immutable tags
- one deployment manifest per environment

### When To Choose It

Choose this if `OS` is your long-term system of record and you want the missing services physically merged into the same repository.

## Strategy 2: Hybrid Monorepo Control Plane With Service Mirrors

### Best Fit

- transition state between `OS-Merged` and `OS`
- useful if you want fast progress without immediately flattening all repositories

### Model

Keep service code in separate repos for now, but let `OS` act as the integration and deployment repo.

Two workable variants:

- Git submodules
- mirrored source import via scheduled sync or subtree

Recommended variant:

- Git subtree or mirror import
- avoid submodules for CI unless your team already manages them well

### CI/CD Flow

1. `feature/*`
   - service repo CI runs locally in that service repo
   - optional mirror sync into `OS`
2. `dev`
   - `OS` integration repo pins service commits
   - deploy combined stack to dev
3. `uat`
   - deploy by VM role using the same style already used in `OS-Merged`
4. `staging`
   - deploy the same pinned versions into a production-like stack
5. `main`
   - tag the integration manifest and deploy

### Advantages

- lower migration cost than Strategy 1
- preserves existing service autonomy
- fits the current `OS-Merged` UAT deployment model
- easier to onboard `System-Monitor` and `Tenant-Management` first, then refactor later

### Risks

- two layers of truth: service repo and integration repo
- version drift if sync discipline is weak
- harder release traceability than a pure monorepo

### Recommended Control

Keep one integration manifest in `OS`, for example:

```yaml
services:
  login-service-backend: 4a3f9c1
  login-service-frontend: 1b29a77
  os-frontend-app: 18aa315
  system-monitor-backend: 7a99c76
  system-monitor-frontend: 7a99c76
  tenant-management-backend: 5f09979
  tenant-management-frontend: 5f09979
```

Promote the manifest, not ad hoc source copies.

### When To Choose It

Choose this if you need a practical 1-2 month migration path and cannot immediately convert everything into a clean monorepo.

## Strategy 3: Multi-Repo Release Train With Environment Manifest Repo

### Best Fit

- `OS-Core`
- long-lived separate repos
- teams that want independent release cadence per service

### Model

Each repository keeps its own CI:

- build
- unit test
- Docker image publish

A separate environment or release-manifest repository controls deployment order across environments.

Example repositories:

- `login-service-backend`
- `login-service-frontend`
- `os-frontend-app`
- `system-monitor`
- `tenant-management`
- `os-environments`

### CI/CD Flow

1. `feature/*` in each repo
   - service-local build and test
   - publish preview image if needed
2. `dev`
   - merge to `dev` in each repo
   - auto publish image `dev-<sha>`
3. environment repo promotes versions to `uat`
   - update manifest with approved image digests
   - deploy target services only
4. environment repo promotes same versions to `staging`
5. environment repo promotes same versions to `main`

### Example Manifest

```yaml
environment: uat
services:
  login-service-backend:
    image: registry.example.com/login-service-backend@sha256:...
  login-service-frontend:
    image: registry.example.com/login-service-frontend@sha256:...
  os-frontend-app:
    image: registry.example.com/os-frontend-app@sha256:...
  system-monitor-backend:
    image: registry.example.com/system-monitor-backend@sha256:...
  system-monitor-frontend:
    image: registry.example.com/system-monitor-frontend@sha256:...
  tenant-management-backend:
    image: registry.example.com/tenant-management-backend@sha256:...
  tenant-management-frontend:
    image: registry.example.com/tenant-management-frontend@sha256:...
```

### Advantages

- clean ownership boundaries
- each team can release independently
- simplest mental model for `OS-Core` if it remains repo-per-service
- best traceability when environments promote immutable image digests

### Risks

- more repositories and workflow files
- more release coordination effort
- cross-service breaking changes are easier to miss unless integration tests are strong

### When To Choose It

Choose this if `OS-Core` will remain operationally split and you do not want to collapse everything into one repo.

## Recommended Choice

### For `OS`

Use **Strategy 1** as the target.

Reason:

- `OS` already has the right top-level shape: `apps/`, `packages/`, `infrastructure/`
- the missing services can be added under `apps/`
- one repo is the cleanest model for cross-service tenant workflow changes

### For `OS` During Transition

Use **Strategy 2** first if you need to move quickly.

Reason:

- `System-Monitor` and `Tenant-Management` already have their own Gitea workflows
- you can integrate them without blocking on a full repo restructure

### For `OS-Core`

Use **Strategy 3**.

Reason:

- it already behaves like a federated deployment stack
- its existing workflow is closer to service-by-service environment deployment than to a true monorepo pipeline

## Suggested Rollout Plan

### Phase 1

- keep `OS-Core` on Strategy 3
- keep `OS-Merged` as reference only
- import `System-Monitor` and `Tenant-Management` into `OS` as new apps

### Phase 2

- apply Strategy 2 in `OS`
- use one integration manifest and one deploy workflow
- reuse the current VM1/VM2/VM3 deployment split

### Phase 3

- remove nested `.git` repos inside `OS`
- add repo-wide path-based workflows
- move `OS` to Strategy 1

## Minimum Gates Per Stage

### `feature`

- lint
- unit tests
- changed-service build
- Docker build

### `dev`

- API smoke tests
- frontend route smoke tests
- migration dry run

### `uat`

- deployment health check
- business smoke tests
- tenant onboarding smoke test

### `staging`

- full regression
- security scan
- backup and rollback check

### `main`

- approval gate
- immutable artifact deploy
- post-deploy smoke and rollback window

## Concrete Next Step

If you want the lowest-risk path:

1. add the 4 missing app folders into `OS`
2. keep their existing service-level Gitea workflows temporarily
3. add one new integration workflow in `OS` for `dev -> uat -> staging -> main`
4. after that, remove nested Git repos and converge to Strategy 1
