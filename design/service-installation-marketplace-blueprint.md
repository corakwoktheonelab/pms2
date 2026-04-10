# Service Installation Marketplace Blueprint

## Goal

Turn `Service Installation` into a marketplace-style workspace that can:

1. Discover releasable microservices from Gitea.
2. Install or remove them per environment.
3. Run them behind the OS platform without changing the OS repo.
4. Register the resulting launch entry in central DB for OS manifest loading.

## Core Design Principles

### 1. Separate catalog, deployment, and OS manifest

These are different concerns and should not share one table:

- `catalog`: what Gitea releases exist
- `deployment`: what is installed in `dev` / `uat` / `prod`
- `os manifest`: what the OS should render after login

`os_service_registry` should stay focused on OS desktop entries, not deployment internals.

### 2. External identity must be a stable HTTPS route, not a host port

Current dev uses `http://{hostname}:port`, but marketplace installs should treat that as internal runtime detail only.

Public launch identity should be one of:

- Preferred for independent repos: `https://<service-slug>.<env-domain>/`
- Alternative for base-path-ready apps: `https://<env-domain>/apps/<service-slug>/`

`launch_url` in central DB should point to the public route, not the container port.

### 3. Keep install artifacts immutable

For production-like environments, avoid `git pull` inside a running app container.

Preferred flow:

1. Engineer creates a Gitea release tag.
2. Release includes a service manifest.
3. Installer builds or pulls a versioned image from that release.
4. Runtime starts containers from that immutable version.

This avoids dev-only behavior that usually breaks in UAT or AWS.

### 4. Reverse proxy is part of the platform

All browser-facing service traffic should terminate on `443`.

The installer should not expose new public ports per service. Instead it should:

1. start internal containers,
2. attach an ingress route,
3. publish only the HTTPS route into OS manifest.

For dynamic installs, use an ingress layer that supports runtime service discovery and route registration, for example:

- Traefik via Docker labels
- Caddy with generated routes
- NGINX plus a route-management controller

## Environment Configuration

Each environment should have a small platform config such as:

- `environment_code`: `dev`, `uat`, `prod`
- `public_os_base_url`
- `public_sso_base_url`
- `public_env_domain`
- `route_mode`: `subdomain` or `path`
- `internal_docker_network`

Examples:

- Dev: `https://dev-os.example.internal`
- UAT: `https://uat-os.example.com`
- AWS Prod: `https://os.example.com`

### Recommended routing choice

For installable independent repos, prefer `subdomain` routing:

- `https://cra-reporting.uat.example.com/`
- `https://service-installation.uat.example.com/`

Why:

- less frontend base-path coupling
- easier static asset serving
- cleaner separation between microservices
- fewer surprises when teams use different frameworks

Path routing is still possible for tightly controlled services, but it requires every frontend to support a configurable base path.

## Handling Your Two Current Risks

### Risk 1. Dev uses one IP, UAT later uses another IP

Solution:

- never treat the machine IP as service identity
- store or derive a public route per environment
- keep container ports internal
- let the installer compute the final `launch_url` from environment config + route strategy

That means the same service release can be installed into:

- dev with one IP/domain
- UAT with another IP/domain
- AWS with another domain

without changing the service code or OS repo.

### Risk 2. AWS and reverse calls on 443

Solution:

- browser-facing URLs must always use the public HTTPS base
- services must trust forwarded headers from the ingress layer
- service backends should not derive callback URLs from `localhost` or raw container ports

Use explicit environment variables such as:

- `PUBLIC_BASE_URL`
- `PUBLIC_OS_BASE_URL`
- `PUBLIC_SSO_BASE_URL`
- `INTERNAL_SSO_BASE_URL`

Rule of thumb:

- browser redirects and iframe entry use `PUBLIC_*`
- container-to-container calls use `INTERNAL_*`

## Marketplace Release Contract

Each installable repo should publish a machine-readable manifest with its release.

Suggested file name:

- `theone-service.manifest.json`

Suggested fields:

```json
{
  "serviceSlug": "cra-reporting",
  "displayName": {
    "zh-Hant": "CRA 通報中心",
    "en": "CRA Reporting"
  },
  "serviceKey": "cra-reporting",
  "authMode": "sso-session-ticket",
  "iconUrl": "icon.png",
  "kind": "micro",
  "routeHint": {
    "mode": "subdomain",
    "slug": "cra-reporting"
  },
  "frontend": {
    "type": "docker-image",
    "image": "registry.example.com/cra-reporting-frontend:1.2.0",
    "internalPort": 41005,
    "healthPath": "/"
  },
  "backend": {
    "type": "docker-image",
    "image": "registry.example.com/cra-reporting-backend:1.2.0",
    "internalPort": 31005,
    "healthPath": "/health"
  },
  "envSchema": [
    { "key": "DATABASE_URL", "required": true },
    { "key": "PUBLIC_SSO_BASE_URL", "required": true },
    { "key": "INTERNAL_SSO_BASE_URL", "required": true }
  ]
}
```

## Runtime Data You Will Need Later

Beyond `os_service_registry`, the installer will eventually need its own runtime records, for example:

- `service_catalog_release`
  stores discovered Gitea release metadata
- `service_installation`
  one row per installed service per environment
- `service_runtime_allocation`
  internal container names, internal ports, health state
- `service_route_binding`
  public route assignment and ingress metadata

These should not be mixed into the OS manifest table.

## Install Flow

1. Sync Gitea releases into the service catalog.
2. Admin opens `Service Installation`.
3. Admin selects a release to install.
4. Platform validates the release manifest.
5. Platform allocates internal runtime names and ports if needed.
6. Platform builds or pulls immutable images.
7. Platform starts frontend/backend containers on the internal Docker network.
8. Platform attaches a `443` ingress route.
9. Platform runs health checks.
10. Platform writes or updates the OS registry entry in central DB.
11. **Platform ensures `os_service_registry` DB schema matches the running Prisma client** (see below).
12. **Platform registers the service in the shell's `services-list.js`** (see below).
13. Platform verifies session-ticket issuance for the new `serviceKey`.
14. Admin refreshes the OS dashboard and sees the new service.

## Critical: Post-Install Verification Contract

> **Lesson from V0.6.2 incident:** A missing DB column (`environment_code`) caused `issueSessionTicket` to fail for ALL services, and a missing shell registration caused the CRA iframe to never receive auth context. The installer MUST validate these conditions before marking an install as healthy.

### 1. DB Schema ↔ Prisma Client Alignment

Before the installer starts `login-service-backend` or confirms install health, it must verify that the `os_service_registry` table in `central_db` matches the Prisma schema expected by the running backend.

**Why:** Prisma `findMany` / `findUnique` includes ALL mapped columns in the SQL query. If any column is missing, the query throws `column does not exist` and the entire session-ticket pipeline breaks — not just for the newly installed service, but for every service that uses `sso-session-ticket`.

**Installer action:**

```
npx prisma migrate diff \
  --from-url "$CENTRAL_DATABASE_URL" \
  --to-schema-datamodel prisma/central.schema.prisma \
  --exit-code
```

If exit code ≠ 0, the installer must run the necessary `ALTER TABLE` statements before proceeding.

**Mandatory post-check:**

```bash
curl -s -X POST "$LOGIN_BACKEND_URL/api/auth/session-ticket" \
  -H "Authorization: Bearer $TEST_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"serviceKey":"<new-service-key>"}' \
  | jq '.success'
```

Must return `true`. If it returns `401` with a Prisma error, the install is broken.

### 2. Shell Service Registration

The Desktop shell at `login-service-frontend` loads its service list from `services-list.js`. Any service with `authMode: "sso-session-ticket"` MUST be registered here, otherwise:

- The shell will not call `issueSessionTicket(serviceKey)`.
- No `theone:service` / `auth` postMessage will be sent to the iframe.
- The microservice frontend will never receive shell identity context.

**Installer action:**

The installer should either:
- **Option A (current phase):** Append an entry to `login-service-frontend/public/services/services-list.js` and rebuild the container.
- **Option B (marketplace phase):** Switch the shell to load its service list from the OS manifest API (`/api/os-manifest`) instead of a static JS file. This eliminates the need to rebuild on every install.

**Required fields for `sso-session-ticket` services:**

| Field | Source |
| --- | --- |
| `id` | `theone-service.manifest.json` → `serviceSlug` |
| `serviceKey` | `theone-service.manifest.json` → `serviceKey` |
| `authMode` | `theone-service.manifest.json` → `authMode` |
| `entry` | Computed `launch_url` from environment config |
| `nameZh` / `nameEn` | `theone-service.manifest.json` → `displayName` |

### 3. Shell postMessage Delivery Guarantee

The shell's `postAuthToIframe()` must always deliver the `theone:service` / `auth` postMessage, even if `issueSessionTicket()` fails.

**Why:** If ticket issuance and postMessage are in the same try/catch (as was the case before V0.6.2), a ticket failure silently kills the entire auth bridge. The microservice iframe receives zero context — no identity, no ticket, no error signal — and has no way to recover.

**Rule the installer should validate:**

- The shell `windows.js` uses **separate** try/catch for ticket issuance vs. postMessage delivery.
- The auth payload (email, companyCode, accountType) is always sent, with `ticket` set to `null` if issuance failed.

### 4. Install Health Checklist

The installer should run this checklist after every install or upgrade:

| # | Check | Method |
| --- | --- | --- |
| 1 | DB schema matches Prisma client | `prisma migrate diff --exit-code` |
| 2 | Service appears in `os_service_registry` | `SELECT * FROM os_service_registry WHERE service_key = '<key>'` |
| 3 | `issueSessionTicket` returns 200 | `POST /api/auth/session-ticket` with valid token |
| 4 | Service appears in shell manifest | Fetch `services-list.js` or `/api/os-manifest` and check for `serviceKey` |
| 5 | Microservice frontend loads | `GET <launch_url>` returns 200 |
| 6 | Microservice receives shell auth | Open from Desktop, check Auth trace for `shell-auth-message` |
| 7 | Ticket exchange succeeds | Check Auth trace for `exchange-success` |

## Remove Flow

1. Mark the OS entry disabled.
2. Stop and remove the running containers.
3. Release the route and runtime allocation.
4. Keep audit history and installation history.
5. Optionally soft-delete the OS registry row if the desktop entry should disappear.

## Recommended Rollout Phases

### Phase 1

- Keep current `Service Installation` page as registry management.
- Make the `services` OS icon point here.
- Stop treating raw ports as the external launch identity.

### Phase 2

- Add Gitea release discovery.
- Add catalog listing in the same page.
- Define the release manifest contract.

### Phase 3

- Add installer worker and runtime deployment records.
- Add dynamic ingress routing on `443`.
- Compute environment-aware `launch_url` automatically.

### Phase 4

- Add install / upgrade / remove actions.
- Add job logs, health state, rollback, and release history.

## Practical Recommendation For Your Current System

Do this next:

1. Keep OS manifest and Service Installation UI as the current control plane.
2. Introduce a platform ingress layer for dynamic `443` routing before marketplace auto-install.
3. Define the Gitea release manifest contract before writing the installer.
4. Treat direct host ports as dev-only internal runtime data.

This sequence keeps today’s registry work reusable and avoids a dev-only installer design that will fail in UAT or AWS.
