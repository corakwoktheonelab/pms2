# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [V0.8.0] — 2026-04-08

### File Upload (Avatar & Wallpaper) + Per-User Isolation

#### Added

- **MinIO S3 file upload service**
  - New `S3Service` wrapping `@aws-sdk/client-s3` + `@aws-sdk/s3-request-presigner` for MinIO (`file-s3.theonelab.co`, bucket `cra-data`)
  - `OsFileUploadController` with 3 endpoints:
    - `POST /api/os/files/avatar` — upload user avatar (multipart)
    - `POST /api/os/files/wallpaper` — upload custom wallpaper (multipart)
    - `GET /api/os/files/url?key=` — resolve S3 key to presigned download URL
  - `OsFileUploadModule` registered in `CentralModule`
  - S3 keys namespaced per user: `os/avatar/{centralUserId}/…`, `os/wallpaper/{centralUserId}/…`

- **Frontend proxy routes** (login-service-frontend)
  - `app/api/os/files/avatar/route.ts` — multipart proxy POST
  - `app/api/os/files/wallpaper/route.ts` — multipart proxy POST
  - `app/api/os/files/url/route.ts` — GET proxy with cookie forwarding

- **Avatar upload UI** (Settings → Account)
  - Click-to-upload overlay on avatar badge in `renderAccount()`
  - Uploaded avatar resolves presigned URL, stores in `localStorage("theone_avatar_url")`
  - Dispatches `theone:avatar` custom event for live updates across UI surfaces

- **Custom wallpaper upload** (Settings → Personalise)
  - New "自訂" upload tile in wallpaper grid
  - `wallpaper.js` `applyCustom(key, url)` with `wall-custom` class and `--customWallpaper` CSS variable
  - Wallpaper key stored as `custom:{s3Key}` in user preferences

- **Start Menu avatar display**
  - `start-menu.js` `renderUser()` shows `<img>` from `localStorage("theone_avatar_url")` when available, falls back to initials
  - Listens for `theone:avatar` event for live avatar updates
  - CSS: `.smUserAvatarImg` with `object-fit:cover` and matching `border-radius:14px`

- **Prisma schema** — added `avatarKey` column to `UserOsPreference` (tenant schema)

- **Docker Compose** — added `MINIO_ENDPOINT`, `MINIO_ACCESS_KEY`, `MINIO_SECRET_KEY`, `MINIO_BUCKET` env vars to login-service-backend

#### Fixed

- **Per-user settings isolation** (critical)
  - JWT payload carries `sub` (e.g. `login_20260408_00001`), not `id`
  - `os-user-prefs.controller.ts` was using `req.user.id` → all users shared one DB record with `centralUserId = "undefined"`
  - Fixed all 4 controller methods to use `user.sub || user.id`
  - Fixed all 3 file upload controller methods to use `user.sub || user.id`
  - Deleted orphan DB records (`centralUserId = "undefined"` and empty string)
  - Verified: distinct users now have isolated preference rows

- **Avatar not updating on account switch**
  - `apply()` in `user-settings.js` lacked an `else` branch — when new user had no avatar, previous user's `theone_avatar_url` persisted in localStorage
  - When new user had a different avatar, stale cache check (`!cachedAvatarUrl`) skipped resolution
  - Fixed: compares `avatarKey` against stored key; clears URL + dispatches event when no avatar; `syncToLocal()` now removes both key and URL together

---

## [V0.7.0] — 2026-04-07

### Per-User Settings Persistence + UI Enhancements

#### Added

- **User settings server persistence**
  - `UserOsPreference` Prisma model in tenant schema (theme, locale, uiScale, wallpaper, defaultWinW/H)
  - `OsUserPrefsController` — GET + PATCH `/api/os/user-prefs/settings` with JWT auth
  - `OsUserPrefsService` — upsert by `centralUserId`
  - Frontend `user-settings.js` — load from server on boot, save on change, localStorage fallback
  - Next.js proxy route `app/api/os/user-prefs/settings/route.ts`

- **UI Scale setting** (Settings → Display)
  - Slider 70%–120% with live preview via `document.documentElement.style.zoom`
  - Persisted to server + localStorage

- **Idle timeout modal** — session expiry warning with countdown

- **CRA services registration**
  - Added CRA Consultancy Portal and CRA Reporting entries to `services-list.js` and `services-config.js`

#### Fixed

- **CRA PSIRT/PLM role mapping** — incorrect role key for PSIRT Manager
- **Window drag/resize at zoom levels** — coordinate math adjusted for `document.documentElement.style.zoom`
- **Service installation 503** — proxy route error handling
- **Wallpaper veil removed** — eliminated gradient overlay on wallpaper

---

## [V0.6.2] — 2026-04-07

### SSO Session Ticket Pipeline Fix + Shell Resilience

#### Fixed

- **DB schema drift — missing `environment_code` column**
  - `os_service_registry` table was missing the `environment_code` column added in the Prisma schema.
  - This caused every `issueSessionTicket` call to fail with a Prisma `column does not exist` error, returning `401` to all SSO-protected microservice launches.
  - Added the column (`DEFAULT 'shared'`) and updated indexes to match Prisma schema.

- **Shell `postAuthToIframe` swallowed ticket errors silently**
  - The `send()` function in `login-service-frontend/public/Desktop/js/windows.js` wrapped both ticket issuance and postMessage delivery in a single `try/catch`.
  - When `issueSessionTicket()` threw (due to the DB drift), the `postMessage` was never sent — microservice iframes received zero shell identity context.
  - Split into separate try/catch blocks: ticket failure now still sends the auth payload (email, companyCode, accountType) without a ticket.

- **CRA Reporting missing from `services-list.js`**
  - `login-service-frontend/public/services/services-list.js` did not include the CRA Reporting entry.
  - The Desktop shell therefore never called `issueSessionTicket("cra-reporting")` and never posted auth to the CRA iframe.
  - Added entry with `serviceKey: "cra-reporting"` and `authMode: "sso-session-ticket"`.

#### Added

- **Schema migration rules in OS Service Registry ops doc**
  - Documented DB ↔ Prisma schema alignment requirements.
  - Added pre-deploy checklist for column drift detection.
  - Documented `services-list.js` registration requirement for `sso-session-ticket` services.
  - Documented shell postMessage resilience rule (separate try/catch for ticket vs message).

---

## [V0.6.1-dev] — 2026-04-02

### Platform Alignment + End-to-End Operation Validation

#### Added

- Local smoke script for user operation simulation:
  - `login-service-backend/scripts/smoke-user-flow.sh`
  - Covers login → project/prf/test/document/event-log flow
- Security composition module:
  - `src/shared/security/security.module.ts`
  - Centralized guard/service wiring for tenant controllers
- Shared tenant DB URL builder:
  - `src/shared/utils/tenant-db-url.ts`

#### Changed

- **Auth/JWT payload alignment**
  - Token now carries `tenantCode`, `personalId`, `permissions` for RBAC execution path
  - Tenant admin fallback role handling adjusted to avoid permission downgrade
- **Tenant DB routing (local-first support)**
  - `TenantConnectionService` updated to support local-first tenant connection overrides
  - Keeps central/tenant responsibility split clear: central routing/auth metadata, tenant business data
- **LIMS service compatibility alignment**
  - Project/PRF/Test/Document services aligned for current tenant DB schema behavior
  - Runtime path validated under local multi-DB container setup

#### Verified

- Backend build passes (`npm run build`)
- End-to-end smoke simulation passes under local stack

---

## [V0.6.0] — 2026-04-02

### LIMS Platform Lockdown + Event Logging

#### Added

**Multi-tenant Event Logging System**
- `OsEventLog` model in tenant schema for persistent event storage per user
- Frontend event-log.js async batch upload to backend (`flushAsync()`)
  - Auto-flush every 30 seconds or when reaching 100 pending events
  - Retry on failure with re-queuing
- `OsEventLogService`: batch create, query, count, cleanup with retention policy
- `OsEventLogController`: POST/GET endpoints with JWT auth + tenant isolation guard
- `OsEventLogModule`: registered in TenantModule
- Settings > 事件 tab: "β Sync to DB" button to manually trigger flush
  - Real-time badge showing total entry count
  - Copy-to-clipboard export (TSV format)
  - Filter by level (Info/Warn/Error)
- Auto-flush on leaving Events tab for deferred persistence

**Event Capture**
- Theone custom events (auth-ready, services-updated, theme, lang, wall, shell-services-refreshed)
- Global JS errors (window.error, unhandledrejection)
- Filtered console.warn/error (OS-related only)
- App registry rebuild events
- App open events with auth mode details

#### Technical Details

**Backend**
- New files:
  - `src/tenant/core/service/os-event-log.service.ts` (~170 lines)
  - `src/tenant/core/controllers/os-event-log.controller.ts` (~130 lines)
  - `src/tenant/core/os-event-log.module.ts` (module registration)
- Modified:
  - `prisma/tenant.schema.prisma`: OsEventLog model + Personal relation
  - `src/tenant/tenant.module.ts`: import OsEventLogModule

**Frontend**
- Modified:
  - `os-frontend-app/js/event-log.js`: async batch upload support (~280 lines)
  - `os-frontend-app/js/settings.js`: Events tab sync button + auto-flush
  - `os-frontend-app/js/index.html`: script loading order

**Database**
- Table: `os_event_log` (tenant-scoped)
  - Columns: id, personal_id, level, category, message, detail, created_at
  - Indexes: (personal_id, created_at), (level, created_at)
  - Retention: 7-day cleanup support

#### Multi-tenant Isolation

- Each user sees **only their own logs** (filtered by `personalId`)
- API enforces tenant context via `TenantIsolationGuard`
- Per-tenant DB connection ensures data isolation
- No cross-tenant log visibility

#### API Contract

**POST /api/os/event-logs**
```json
{
  "events": [
    {
      "level": "info" | "warn" | "error",
      "category": "string",
      "message": "string",
      "detail": "object (optional)"
    }
  ]
}
```
Response: `{ status, created, timestamp }`

**GET /api/os/event-logs**
- Query params: `level`, `category`, `limit`, `offset`, `since`
- Response: `{ status, count, logs[], timestamp }`

---

## [V0.5] — 2026-04-01

### UI/UX Polish + Desktop Enhancements

#### Added

- Spotlight-style global search with live results dropdown
- Grid-based desktop icons with snap-to-grid drag & drop
- Windows 11-style Settings app
  - Account, Personalise, Display, Language, About tabs
  - Theme / Language persistence
  - Default window size configuration
- CRA Reporting: case type reclassification with auto artifact generation
- Event tracking foundation (in-memory, 500-entry circular buffer)

#### Fixed

- System Monitor / Admin Users / Service Installation JWT auth (401 errors)
- Removed Next.js dev indicator overlay
- Fixed Start Menu horizontal scrollbar on English labels
- Removed redundant role chip from topbar
- Removed Settings icon from desktop (accessible via Start Menu)

---

## [V0.4] — 2026-03-25

### Theming + START Menu Redesign

#### Added

- Wallpaper system (login page default + presets)
- START Menu redesign
  - Recent apps section
  - App grid
  - Right-side list view
- I18n support (繁體中文, English, 日本語, Tiếng Việt, हिन्दी)
- Dark / Light theme toggle (persistent)

---

## [V0.3] — 2026-03-18

### Initial OS Desktop Shell

#### Added

- Draggable window management
- App registry discovery
- Micro service integration (SSO session ticket auth)
- Basic desktop layout

---

## Deployment & Git

- Branch: `feat/session-ticket-cookie-bridge`
- Latest commit: See git log
- Build: `npm run build` (NestJS backend)
- Frontend: Static nginx serving (port 40000)
