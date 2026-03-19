# Tenant Schema Versioning

## Purpose

This document defines the tenant schema version-control process for this repository.

It standardizes:

- the tenant schema source of truth
- how a tenant schema version is generated
- how a Prisma-native tenant database is bootstrapped
- how central `tenant_schema_migration` is updated
- how UAT tenant databases should be tracked

## Current Model

The current tenant data model is:

- **one tenant = one PostgreSQL database**
- **all tenant tables live in `public`**

This means:

- `tenant_00001` is a separate database
- tables are stored under `public.*`
- we are **not** using a custom PostgreSQL schema namespace such as `tenant_00001.*`

This is intentional and matches the current runtime design.

## Scope

This process applies to:

- [packages/prisma/tenant/schema.prisma](/Users/corakwok/src/OS/packages/prisma/tenant/schema.prisma)
- [packages/prisma/tenant/modules](/Users/corakwok/src/OS/packages/prisma/tenant/modules)
- [generate-tenant-schema-version.mjs](/Users/corakwok/src/OS/scripts/generate-tenant-schema-version.mjs)
- [render-tenant-schema-migration-upsert.mjs](/Users/corakwok/src/OS/scripts/render-tenant-schema-migration-upsert.mjs)
- [tenant_prisma_native_bootstrap.sql](/Users/corakwok/src/OS/docs/tenant_prisma_native_bootstrap.sql)

It also applies to the central migration tracking table:

- `central.tenant_schema_migration`

## Source Of Truth

The tenant schema source of truth is the composed Prisma tenant schema:

1. base file:
   - [schema.prisma](/Users/corakwok/src/OS/packages/prisma/tenant/schema.prisma)
2. module files:
   - [modules](/Users/corakwok/src/OS/packages/prisma/tenant/modules)

The composed schema file is generated as:

- [.composed.schema.prisma](/Users/corakwok/src/OS/packages/prisma/tenant/.composed.schema.prisma)

This composed file is derived output, not the authoring source.

## Version-Control Artifacts

The repo now tracks a deterministic tenant schema version artifact:

- [schema-version.json](/Users/corakwok/src/OS/packages/prisma/tenant/schema-version.json)

This file records:

- schema model
- schema namespace
- module file list
- composed schema path
- bootstrap file list
- SHA-256 of the composed schema
- SHA-256 of the bootstrap SQL
- deployment SHA-256
- derived migration name

### Current Convention

- `schemaModel = database-per-tenant/public-schema`
- `schemaNamespace = public`

### Current Migration Name

At the time this document was written, the generated migration name is:

- `tenant_public_prisma_baseline_0d9b5d996030`

## Bootstrap Requirement

Prisma does not describe every object needed by the tenant database.

In particular, the composed Prisma schema depends on:

- `id_sequence_tracker`
- `public.gen_nano_id(text)`

Those are bootstrapped separately in:

- [tenant_prisma_native_bootstrap.sql](/Users/corakwok/src/OS/docs/tenant_prisma_native_bootstrap.sql)

That file is intentionally minimal. It should only contain non-Prisma objects that are required for the Prisma-defined schema to function.

## Scripts

### 1. Generate Tenant Schema Version

Command:

```bash
node scripts/generate-tenant-schema-version.mjs
```

Effect:

- regenerates [`.composed.schema.prisma`](/Users/corakwok/src/OS/packages/prisma/tenant/.composed.schema.prisma)
- recalculates schema hashes
- updates [schema-version.json](/Users/corakwok/src/OS/packages/prisma/tenant/schema-version.json)

Equivalent package script:

```bash
pnpm prisma:version:tenant
```

### 2. Render Central Migration Upsert SQL

Command:

```bash
node scripts/render-tenant-schema-migration-upsert.mjs \
  --tenant-id <tenant_id> \
  --company-code <company_code> \
  --db-name <db_name> \
  --db-host <db_host> \
  --db-port <db_port> \
  --output <sql_file>
```

Example:

```bash
node scripts/render-tenant-schema-migration-upsert.mjs \
  --tenant-id tenant_registry_20260316_00001 \
  --company-code ADMIN \
  --db-name tenant_00001 \
  --db-host 10.14.1.18 \
  --db-port 10001 \
  --output docs/uat_admin_tenant_schema_migration.sql
```

Output:

- [uat_admin_tenant_schema_migration.sql](/Users/corakwok/src/OS/docs/uat_admin_tenant_schema_migration.sql)

## Central Tracking Table

The central tracking table is:

- `tenant_schema_migration`

Relevant model:

- [TenantSchemaMigration](/Users/corakwok/src/OS/packages/prisma/central/schema.prisma#L482)

It records:

- `tenant_id`
- `company_code`
- `migration_name`
- `migration_file`
- `status`
- `applied_at`
- `applied_by`
- `notes`

The `notes` field is used to store deployment metadata, including:

- schema model
- schema namespace
- composed schema hash
- bootstrap hash
- deployment hash
- target DB host/port/name

## UAT Workflow

### Goal

Deploy a Prisma-native tenant database to UAT and record its schema version in central.

### Steps

1. Generate the tenant schema version artifact.

```bash
node scripts/generate-tenant-schema-version.mjs
```

2. Generate Prisma-native schema SQL from the composed Prisma schema.

```bash
pnpm --dir packages/prisma exec prisma migrate diff \
  --config tenant/prisma.config.ts \
  --from-empty \
  --to-schema tenant/.composed.schema.prisma \
  --script \
  --output ../../docs/tenant_prisma_native_schema.sql
```

3. Create a new target tenant database in UAT.

4. Apply bootstrap SQL:

- [tenant_prisma_native_bootstrap.sql](/Users/corakwok/src/OS/docs/tenant_prisma_native_bootstrap.sql)

5. Apply Prisma-generated schema SQL:

- [tenant_prisma_native_schema.sql](/Users/corakwok/src/OS/docs/tenant_prisma_native_schema.sql)

6. Render the central upsert SQL for that tenant.

7. Apply the rendered upsert SQL to central UAT:

- central DB: `lims_central_db`
- table: `tenant_schema_migration`

8. Verify:

- the tenant DB exists
- key Prisma tables exist
- the central migration row is present with `status = applied`

## Current UAT Example

### Central UAT

- host: `10.14.1.17`
- port: `10000`
- database: `lims_central_db`

### Tenant UAT

- host: `10.14.1.18`
- port: `10001`
- active Prisma-native tenant DB: `tenant_00001`
- preserved legacy clone: `tenant_00001_old`

### Current UAT Env

In [`.env.uat`](/Users/corakwok/src/OS/.env.uat), the tenant DB is currently:

```env
TENANT_DATABASE_URL=postgres://postgres:postgres@10.14.1.18:10001/tenant_00001
```

That now points to the Prisma-native tenant database.

### Current Applied Central Record

Applied migration for `ADMIN`:

- `tenant_public_prisma_baseline_0d9b5d996030`

Stored via:

- [uat_admin_tenant_schema_migration.sql](/Users/corakwok/src/OS/docs/uat_admin_tenant_schema_migration.sql)

## Verification Checklist

### Prisma schema validity

```bash
pnpm --dir packages/prisma exec prisma validate --config tenant/prisma.config.ts
```

### Generate schema version artifact

```bash
node scripts/generate-tenant-schema-version.mjs
```

### Compare a database to the composed tenant schema

```bash
TENANT_DATABASE_URL="postgres://postgres:postgres@<host>:<port>/<db_name>" \
pnpm --dir packages/prisma exec prisma migrate diff \
  --config tenant/prisma.config.ts \
  --from-config-datasource \
  --to-schema tenant/.composed.schema.prisma \
  --exit-code
```

Notes:

- `id_sequence_tracker` is a deliberate bootstrap object and is not modeled in Prisma
- PostgreSQL may normalize `gen_nano_id('x')` to `gen_nano_id('x'::text)` in default expressions
- small residual Prisma diff output can therefore be representation-only rather than structural drift

## What To Commit

When tenant schema changes are intentional, commit:

- module changes under [modules](/Users/corakwok/src/OS/packages/prisma/tenant/modules)
- updated [schema-version.json](/Users/corakwok/src/OS/packages/prisma/tenant/schema-version.json)
- updated [`.composed.schema.prisma`](/Users/corakwok/src/OS/packages/prisma/tenant/.composed.schema.prisma) if your workflow keeps generated outputs
- updated bootstrap SQL only if required infrastructure objects changed
- rendered central migration SQL if you want an auditable deployment artifact

## What Not To Do

Do not:

- move tenant tables into per-tenant PostgreSQL schemas unless the platform design changes
- treat Prisma modules as PostgreSQL schema namespaces
- apply legacy tenant bootstrap SQL on top of a Prisma-native baseline
- overwrite an existing tenant DB in UAT without preserving the old database

## Design Decision Summary

The current supported tenant storage pattern is:

- **database-per-tenant**
- **public-schema inside each tenant database**
- **Prisma composed schema as source of truth**
- **central `tenant_schema_migration` as deployment ledger**

This keeps runtime simple while still giving you:

- deterministic schema versioning
- auditable deployment history
- clean separation between central control-plane metadata and tenant data stores
