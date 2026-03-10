Central DB bootstrap files are split into ordered phases.

Execution order for fresh Docker init:

1. `000_extensions_and_sequence.sql`
2. `010_functions.sql`
3. `020_enums.sql`
4. `030_auth_tables.sql`
5. `040_tenant_registry_tables.sql`
6. `050_audit_tables.sql`
7. `060_constraints_and_triggers.sql`
8. `070_views.sql`
9. `080_seed_data.sql`

Legacy monolithic sources were moved to `archive/` so Docker does not execute
both the split files and the old monolith during bootstrap.
