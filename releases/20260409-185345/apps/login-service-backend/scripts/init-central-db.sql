\set ON_ERROR_STOP on

-- Canonical central DB bootstrap wrapper.
-- Run this with psql from the host:
--   psql -U postgres -d central_db -f login-service-backend/scripts/init-central-db.sql
--
-- The actual schema source lives in infrastructure/docker/init/central/*.sql.

\ir ../../infrastructure/docker/init/central/000_extensions_and_sequence.sql
\ir ../../infrastructure/docker/init/central/010_functions.sql
\ir ../../infrastructure/docker/init/central/020_enums.sql
\ir ../../infrastructure/docker/init/central/030_auth_tables.sql
\ir ../../infrastructure/docker/init/central/040_tenant_registry_tables.sql
\ir ../../infrastructure/docker/init/central/050_audit_tables.sql
\ir ../../infrastructure/docker/init/central/060_constraints_and_triggers.sql
\ir ../../infrastructure/docker/init/central/070_views.sql
\ir ../../infrastructure/docker/init/central/080_seed_data.sql
\ir ../../infrastructure/docker/init/central/081_seed_admin_tenant_mapping.sql
\ir ../../infrastructure/docker/init/central/082_endpoint_only_cutover.sql
\ir ../../infrastructure/docker/init/central/083_final_cleanup.sql
\ir ../../infrastructure/docker/init/central/084_tenant_endpoint_alignment.sql
\ir ../../infrastructure/docker/init/central/085_auth_company_email_alignment.sql
\ir ../../infrastructure/docker/init/central/086_service_management_tables.sql
\ir ../../infrastructure/docker/init/central/087_mq_request_log.sql
\ir ../../infrastructure/docker/init/central/088_mq_message_log.sql
\ir ../../infrastructure/docker/init/central/089_mq_outbox_inbox.sql
\ir ../../infrastructure/docker/init/central/090_seed_demo_tenants.sql
\ir ../../infrastructure/docker/init/central/091_upgrade_request_log_to_outbox.sql
\ir ../../infrastructure/docker/init/central/092_uggrade_saga.sql
