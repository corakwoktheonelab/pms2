Migration usage:

- Files in this folder are incremental patches for existing databases.
- They are not the source of truth for a fresh install. Fresh installs should use:
  - `infrastructure/docker/init/central/*.sql`
  - `apps/login-service-backend/scripts/init-central-db.sql`
- Apply only the specific migration that matches the schema/data gap you need to fix.

Active migrations:

- `002-allow-pending-registration-without-tenant.sql`
- `003-cleanup-duplicate-tenant-license.sql`
- `004-login-unique-company-email.sql`
- `005-central-user-unique-company-email.sql`
- `006-tenant-sequence-db-name.sql`
- `007-central-audit-log-triggers.sql`
- `008_rename_central_tables_to_plural.sql` (obsolete no-op kept for numbering continuity)
- `009_rename_tenant_tables_to_plural.sql` (obsolete no-op kept for numbering continuity)
- `010-central-login-history-attempted-fields.sql`
- `011-central-admin-company-code-admin.sql`
- `012-rollback-central-table-names-to-singular.sql`
- `013-rollback-tenant-table-names-to-singular.sql`
- `014-central-user-schema-alignment.sql`
- `015-tenant-registry-office-mobile-phone.sql`
- `016-tenant-provision-saga.sql`

Archived migrations:

- Legacy `001-*` files were moved to `archive/` because they target an older
  tenant-user-creation schema direction and should not be run on the current
  central or tenant templates.
