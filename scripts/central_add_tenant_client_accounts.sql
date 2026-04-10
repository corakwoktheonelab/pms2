\set ON_ERROR_STOP on

ALTER TYPE account_type_enum ADD VALUE IF NOT EXISTS 'tenant_client';

UPDATE login
SET account_type = 'tenant_client'
WHERE account_type = 'tenant_user'
  AND email IN (
    'customer.check.one@theone.local',
    'cora.kwok@gmail.com'
  );

UPDATE os_service_registry
SET allowed_account_types = '["tenant_client"]'::jsonb,
    updated_at = NOW()
WHERE app_id = 'cra-consultancy-client';