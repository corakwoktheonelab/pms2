\set ON_ERROR_STOP on

-- Canonical central DB bootstrap wrapper.
-- Run this with psql from the host:
--   psql -U postgres -d central_db -f login-service-backend/scripts/init-central-db.sql
--
-- The actual schema source lives in docker/init/central/*.sql.

\ir ../../docker/init/central/000_extensions_and_sequence.sql
\ir ../../docker/init/central/010_functions.sql
\ir ../../docker/init/central/020_enums.sql
\ir ../../docker/init/central/030_auth_tables.sql
\ir ../../docker/init/central/040_tenant_registry_tables.sql
\ir ../../docker/init/central/050_audit_tables.sql
\ir ../../docker/init/central/060_constraints_and_triggers.sql
\ir ../../docker/init/central/070_views.sql
\ir ../../docker/init/central/080_seed_data.sql
