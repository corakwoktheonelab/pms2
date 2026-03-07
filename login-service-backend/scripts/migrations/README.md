Migration usage:

- Files in this folder are incremental patches for existing databases.
- They are not the source of truth for a fresh install. Fresh installs should use:
  - `docker/init/central/*.sql`
  - `scripts/init-central-db.sql`
- Apply only the specific migration that matches the schema/data gap you need to fix.

Active migrations:

- `002-allow-pending-registration-without-tenant.sql`
- `003-cleanup-duplicate-tenant-license.sql`
- `004-login-unique-company-email.sql`
- `005-central-user-unique-company-email.sql`
- `006-tenant-sequence-db-name.sql`
- `007-central-audit-log-triggers.sql`

Archived migrations:

- Legacy `001-*` files were moved to `archive/` because they target an older
  tenant-user-creation schema direction and should not be run on the current
  central or tenant templates.
