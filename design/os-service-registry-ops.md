# OS Service Registry Ops

## Goal

After the one-time platform refactor, onboarding a new microservice should only require:

1. Deploy the microservice repo.
2. Add or update registry rows in central DB.
3. Refresh the OS dashboard.

The OS shell now reads its service manifest from central DB through `login-service-backend`:

- Manifest API: [/home/theone/apps/oss/login-service-backend/src/central/core/os-manifest/controllers/os-manifest.controller.ts](/home/theone/apps/oss/login-service-backend/src/central/core/os-manifest/controllers/os-manifest.controller.ts)
- Registry admin API: [/home/theone/apps/oss/login-service-backend/src/central/core/os-registry/controllers/os-registry-admin.controller.ts](/home/theone/apps/oss/login-service-backend/src/central/core/os-registry/controllers/os-registry-admin.controller.ts)
- OS runtime loader: [/home/theone/apps/oss/os-frontend-app/js/service-manifest.js](/home/theone/apps/oss/os-frontend-app/js/service-manifest.js)

## Central DB Tables

### `os_service_registry`

One row per OS desktop entry.

| Field | Purpose | Notes |
| --- | --- | --- |
| `app_id` | Stable OS entry id | Unique. Treat as immutable after go-live. |
| `service_key` | SSO/ticket identity | Not unique. Multiple entries may point to the same microservice. |
| `kind` | Entry type | Common values: `micro`, `legacy`, `external`. |
| `launch_url` | URL or relative entry path | Prefer stable reverse-proxy path or service URL. |
| `icon_url` | Icon asset path/URL | Kept inline for now; no separate icon table yet. |
| `auth_mode` | Launch auth model | `none` or `sso-session-ticket`. |
| `sort_order` | Desktop ordering | Lower number renders earlier. |
| `requires_central_admin` | Central admin gate | Hard block unless `ADMIN + central_admin`. |
| `allowed_account_types` | Optional account-type allowlist | Empty array means unrestricted. |
| `allowed_display_role_keys` | Optional display-role allowlist | Empty array means unrestricted. |
| `allowed_company_codes` | Optional company-code allowlist | Store uppercase values. |
| `allowed_tenant_role_names` | Optional tenant-role allowlist | Store lowercase values for consistency. |
| `search_keywords` | Base search terms | Used by OS search after manifest load. |
| `is_enabled` | Visible in manifest | Use this to hide without deleting. |

### `os_service_i18n`

Localized copy for each service entry.

| Field | Purpose | Notes |
| --- | --- | --- |
| `service_id` | FK to `os_service_registry.id` | Cascade deletes with the parent row. |
| `locale` | Locale key | Current ops UI edits `zh-Hant` and `en`. |
| `title` | Desktop title | Required. |
| `badge` | Small badge / short label | Optional. |
| `description` | Admin / manifest description | Optional. |
| `search_keywords` | Locale-specific search terms | Merged with base keywords in manifest. |

## Rules

### `auth_mode`

- `none`
  Use for legacy apps, external URLs, or anything that does not consume SSO session tickets.
- `sso-session-ticket`
  Use for formal microservices that receive `theone:service/auth`, exchange a ticket, and protect content behind service-side session validation.

### `service_key`

- Required when `auth_mode = sso-session-ticket`.
- Optional and usually blank when `auth_mode = none`.
- `service_key` is intentionally **not unique**.
  Example: multiple desktop entries can route to the same microservice with different paths.

### `app_id`

- Must be unique.
- Should stay stable because OS search, layouts, and desktop identity depend on it.

## New Service SOP

### A. Prepare the microservice

1. Keep the microservice in its own repo.
2. Expose a stable `launch_url`.
3. If the service is protected, implement:
   - shell `postMessage` auth bootstrap
   - `POST /api/auth/exchange`
   - session/context lookup before rendering protected content

### B. Register the service

Use the `Service Installation` page in `admin-user-management`:

- Page: [/home/theone/apps/oss/services/admin-user-management/frontend/public/os-services.html](/home/theone/apps/oss/services/admin-user-management/frontend/public/os-services.html)

Current release scope:

- This page manages OS registry / manifest entries.
- Gitea release discovery, install orchestration, and runtime deployment will be added into the same workspace in the next phase.

Minimum fields to fill:

1. `appId`
2. `launchUrl`
3. `kind`
4. `authMode`
5. `sortOrder`
6. `iconUrl`
7. zh-Hant `title`
8. en `title`

If `authMode = sso-session-ticket`, also fill:

1. `serviceKey`
2. Optional access rules

### C. Verify

1. Refresh `49999/dashboard`.
2. Confirm the icon appears.
3. Open the service from OS.
4. If protected, confirm ticket issuance succeeds and direct unknown `serviceKey` calls return `401`.

## API Payload Shape

`POST /api/admin/os-services`

```json
{
  "appId": "cra-reporting",
  "serviceKey": "cra-reporting",
  "kind": "micro",
  "authMode": "sso-session-ticket",
  "launchUrl": "http://{hostname}:41005/",
  "iconUrl": "assets/logo.png",
  "sortOrder": 100,
  "isEnabled": true,
  "requiresCentralAdmin": false,
  "allowedCompanyCodes": [],
  "allowedAccountTypes": [],
  "allowedDisplayRoleKeys": [],
  "allowedTenantRoleNames": [],
  "searchKeywords": ["cra", "reporting"],
  "translations": [
    {
      "locale": "zh-Hant",
      "title": "CRA 通報中心",
      "badge": "CRA",
      "description": "CRA Reporting 微服務",
      "searchKeywords": ["cra", "通報"]
    },
    {
      "locale": "en",
      "title": "CRA Reporting",
      "badge": "CRA",
      "description": "CRA Reporting microservice",
      "searchKeywords": ["cra", "reporting"]
    }
  ]
}
```

## Operational Notes

- Current release uses **refresh-only** manifest updates. No hot polling yet.
- OS still keeps a static fallback list for resilience if manifest loading fails.
- Registry delete is a **soft delete**.
- Recreating a previously deleted `app_id` revives the same record.

## Schema Migration Rules

### Database ↔ Prisma Client in sync

The `os_service_registry` table MUST match the Prisma schema in `prisma/central.schema.prisma` at all times.

If the Prisma schema adds a new column (e.g. `environment_code`), the column **must** be added to the database before deploying any backend build that references it. Otherwise, **every** `findMany` / `findUnique` call on the model will fail — including `issueSessionTicket`, which gates all SSO-protected microservice launches.

**Impact of a drift:**

| What breaks | Symptom |
| --- | --- |
| `POST /api/auth/session-ticket` | Always returns `401` (Prisma throws `column does not exist`). |
| Shell `postAuthToIframe` | Silently fails — no `postMessage` reaches the iframe. |
| Microservice iframe | Never receives shell auth context, stays on "awaiting ticket" state or shows stale session. |

**Pre-deploy checklist (add to CI or release SOP):**

1. Compare `prisma/central.schema.prisma` with the live DB schema.  
   Quick check: `npx prisma migrate diff --from-schema-datasource --to-schema-datamodel prisma/central.schema.prisma`
2. If new columns / indexes exist in the Prisma schema, run `ALTER TABLE` on the database **before** restarting the backend.
3. After the backend restarts, verify `POST /api/auth/session-ticket` returns `200` with a valid ticket.

### Shell Registration (services-list.js)

Every microservice that uses `auth_mode = sso-session-ticket` **must** also be registered in `login-service-frontend/public/services/services-list.js` with matching `serviceKey` and `authMode` fields.

Without this registration:
- The Desktop shell will not call `issueSessionTicket(serviceKey)` when the app window opens.
- No `theone:service` / `auth` postMessage will include a ticket.
- The microservice iframe will not receive shell identity and cannot establish a service session.

**Required fields in `services-list.js`:**

```js
{
  id: "my-service",           // Must match app_id in os_service_registry
  nameZh: "中文名稱",
  nameEn: "English Name",
  badge: "Badge",
  entry: "http://{hostname}:PORT/",
  serviceKey: "my-service",   // Must match service_key in os_service_registry
  authMode: "sso-session-ticket",
  kind: "micro"
}
```

> **Note:** `{hostname}` is resolved at runtime by the Desktop shell to `window.top.location.hostname`.

### Shell postMessage Resilience

The shell's `postAuthToIframe()` must **always** send the `theone:service` / `auth` postMessage to the iframe, even if `issueSessionTicket()` fails. The auth payload (email, companyCode, accountType) allows the microservice to identify the current shell user. Without it, the microservice has no way to detect identity mismatches or request a retry.

Rule: ticket issuance and postMessage delivery must be in **separate** try/catch blocks.
