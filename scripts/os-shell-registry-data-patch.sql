-- Align public.os_service_registry with the OS shell catalog derived from:
--   - apps/os-frontend-app/config/services-config.js
--   - apps/os-frontend-app/services/services-list.js
-- Remote reference used:
--   - central_os_registry_data.sql (dumped from 10.14.1.17:10000 / central_db)
--
-- This patch is data-only. It does not modify application code.
-- It seeds shell-facing service rows that are missing from the remote registry
-- and corrects the conflicting `users` app registration so it matches the shell.

BEGIN;

WITH desired_services AS (
  SELECT *
  FROM (
    VALUES
      (
        'login-history',
        NULL::text,
        'micro',
        'http://{hostname}:4999/services/login-history/index.html',
        'services/login-history/icon.svg',
        'none',
        11,
        TRUE,
        '["central_admin"]'::jsonb,
        '["system_admin"]'::jsonb,
        '["ADMIN"]'::jsonb,
        '[]'::jsonb,
        '["login history","audit","登入紀錄","稽核"]'::jsonb,
        TRUE,
        'shared'
      ),
      (
        'tenant-registration-form',
        NULL::text,
        'micro',
        'http://{hostname}:4999/services/tenant-registration-form',
        'services/clients/icon.png',
        'none',
        12,
        FALSE,
        '["central_admin","tenant_admin"]'::jsonb,
        '[]'::jsonb,
        '[]'::jsonb,
        '[]'::jsonb,
        '["tenant registration","register","租戶註冊","申請"]'::jsonb,
        TRUE,
        'shared'
      ),
      (
        'tenant-registry',
        NULL::text,
        'micro',
        'http://{hostname}:4999/services/tenant-registry',
        'services/clients/icon.png',
        'none',
        13,
        TRUE,
        '["central_admin"]'::jsonb,
        '["system_admin"]'::jsonb,
        '["ADMIN"]'::jsonb,
        '[]'::jsonb,
        '["tenant registry","tenants","租戶註冊清單","租戶"]'::jsonb,
        TRUE,
        'shared'
      ),
      (
        'tenant-licenses',
        NULL::text,
        'micro',
        'http://{hostname}:4999/services/tenant-licenses',
        'services/ui-playground/moneyIcon.png',
        'none',
        14,
        TRUE,
        '["central_admin"]'::jsonb,
        '["system_admin"]'::jsonb,
        '["ADMIN"]'::jsonb,
        '[]'::jsonb,
        '["tenant licenses","licenses","租戶授權","授權"]'::jsonb,
        TRUE,
        'shared'
      ),
      (
        'tenant-user-approvals',
        NULL::text,
        'micro',
        'http://{hostname}:4999/services/tenant-user-approvals',
        'services/tenant-user-approvals/icon.png',
        'none',
        15,
        TRUE,
        '["central_admin"]'::jsonb,
        '["system_admin"]'::jsonb,
        '["ADMIN"]'::jsonb,
        '[]'::jsonb,
        '["tenant approval queue","tenant user approvals","approvals","租戶使用者審批","審批"]'::jsonb,
        TRUE,
        'shared'
      ),
      (
        'schema-migrations',
        NULL::text,
        'micro',
        'http://{hostname}:4999/api/services/schema-migrations',
        'services/settings/icon.png',
        'none',
        16,
        TRUE,
        '["central_admin"]'::jsonb,
        '["system_admin"]'::jsonb,
        '["ADMIN"]'::jsonb,
        '[]'::jsonb,
        '["schema migrations","database migrations","資料庫遷移","migration"]'::jsonb,
        TRUE,
        'shared'
      ),
      (
        'system-settings',
        NULL::text,
        'micro',
        'http://{hostname}:4999/api/services/system-settings',
        'services/settings/icon.png',
        'none',
        17,
        TRUE,
        '["central_admin"]'::jsonb,
        '["system_admin"]'::jsonb,
        '["ADMIN"]'::jsonb,
        '[]'::jsonb,
        '["system settings","settings","系統設定","config"]'::jsonb,
        TRUE,
        'shared'
      ),
      (
        'users',
        NULL::text,
        'micro',
        'http://{hostname}:4999/services/users',
        'services/users/icon.png',
        'none',
        18,
        FALSE,
        '["tenant_admin"]'::jsonb,
        '[]'::jsonb,
        '[]'::jsonb,
        '[]'::jsonb,
        '["user management","users","使用者管理","帳號"]'::jsonb,
        TRUE,
        'shared'
      )
  ) AS t(
    app_id,
    service_key,
    kind,
    launch_url,
    icon_url,
    auth_mode,
    sort_order,
    requires_central_admin,
    allowed_account_types,
    allowed_display_role_keys,
    allowed_company_codes,
    allowed_tenant_role_names,
    search_keywords,
    is_enabled,
    environment_code
  )
),
upserted_services AS (
  INSERT INTO public.os_service_registry (
    app_id,
    service_key,
    kind,
    launch_url,
    icon_url,
    auth_mode,
    sort_order,
    requires_central_admin,
    allowed_account_types,
    allowed_display_role_keys,
    allowed_company_codes,
    allowed_tenant_role_names,
    search_keywords,
    is_enabled,
    environment_code,
    created_by,
    updated_by,
    deleted_by,
    deleted_at,
    is_deleted
  )
  SELECT
    app_id,
    service_key,
    kind,
    launch_url,
    icon_url,
    auth_mode,
    sort_order,
    requires_central_admin,
    allowed_account_types,
    allowed_display_role_keys,
    allowed_company_codes,
    allowed_tenant_role_names,
    search_keywords,
    is_enabled,
    environment_code,
    NULL,
    NULL,
    NULL,
    NULL,
    FALSE
  FROM desired_services
  ON CONFLICT (environment_code, app_id) DO UPDATE
  SET
    service_key = EXCLUDED.service_key,
    kind = EXCLUDED.kind,
    launch_url = EXCLUDED.launch_url,
    icon_url = EXCLUDED.icon_url,
    auth_mode = EXCLUDED.auth_mode,
    sort_order = EXCLUDED.sort_order,
    requires_central_admin = EXCLUDED.requires_central_admin,
    allowed_account_types = EXCLUDED.allowed_account_types,
    allowed_display_role_keys = EXCLUDED.allowed_display_role_keys,
    allowed_company_codes = EXCLUDED.allowed_company_codes,
    allowed_tenant_role_names = EXCLUDED.allowed_tenant_role_names,
    search_keywords = EXCLUDED.search_keywords,
    is_enabled = EXCLUDED.is_enabled,
    updated_by = NULL,
    updated_at = NOW(),
    deleted_by = NULL,
    deleted_at = NULL,
    is_deleted = FALSE
  RETURNING id, app_id
),
desired_i18n AS (
  SELECT *
  FROM (
    VALUES
      ('login-history', 'zh-Hant', '登入紀錄', 'Audit', '中央登入紀錄查詢與稽核檢視', '["登入","紀錄","audit","login history"]'::jsonb),
      ('login-history', 'en',      'Login History', 'Audit', 'Central login audit history.', '["login history","audit"]'::jsonb),

      ('tenant-registration-form', 'zh-Hant', '租戶註冊', 'Register', '租戶註冊與中央審核入口', '["租戶註冊","register","申請"]'::jsonb),
      ('tenant-registration-form', 'en',      'Tenant Registration', 'Register', 'Tenant registration and approval entry.', '["tenant registration","register"]'::jsonb),

      ('tenant-registry', 'zh-Hant', '租戶註冊清單', 'Tenants', '租戶清單與基本資料管理', '["租戶","租戶註冊清單","tenants"]'::jsonb),
      ('tenant-registry', 'en',      'Tenant Registry', 'Tenants', 'Tenant registry and lifecycle management.', '["tenant registry","tenants"]'::jsonb),

      ('tenant-licenses', 'zh-Hant', '租戶授權', 'Licenses', '租戶授權與方案檢視', '["租戶授權","授權","licenses"]'::jsonb),
      ('tenant-licenses', 'en',      'Tenant Licenses', 'Licenses', 'Tenant license allocation and status.', '["tenant licenses","licenses"]'::jsonb),

      ('tenant-user-approvals', 'zh-Hant', '租戶使用者審批', 'Approvals', '租戶使用者申請審批佇列', '["租戶使用者審批","審批","approvals"]'::jsonb),
      ('tenant-user-approvals', 'en',      'Tenant Approval Queue', 'Approvals', 'Tenant user approval request queue.', '["tenant approval queue","approvals"]'::jsonb),

      ('schema-migrations', 'zh-Hant', '資料庫遷移', 'DB', '租戶資料庫遷移與版本檢視', '["資料庫遷移","migration","db"]'::jsonb),
      ('schema-migrations', 'en',      'Schema Migrations', 'DB', 'Tenant schema migration status and operations.', '["schema migrations","database migrations","db"]'::jsonb),

      ('system-settings', 'zh-Hant', '系統設定', 'Config', '系統層級設定與控制', '["系統設定","settings","config"]'::jsonb),
      ('system-settings', 'en',      'System Settings', 'Config', 'System-level settings and controls.', '["system settings","settings","config"]'::jsonb),

      ('users', 'zh-Hant', '使用者管理', 'Users', '租戶使用者管理', '["使用者管理","users","account"]'::jsonb),
      ('users', 'en',      'User Management', 'Users', 'Tenant user management.', '["user management","users","account"]'::jsonb)
  ) AS t(app_id, locale, title, badge, description, search_keywords)
)
INSERT INTO public.os_service_i18n (
  service_id,
  locale,
  title,
  badge,
  description,
  search_keywords,
  created_by,
  updated_by,
  deleted_by,
  deleted_at,
  is_deleted
)
SELECT
  s.id,
  i.locale,
  i.title,
  i.badge,
  i.description,
  i.search_keywords,
  NULL,
  NULL,
  NULL,
  NULL,
  FALSE
FROM upserted_services s
JOIN desired_i18n i
  ON i.app_id = s.app_id
ON CONFLICT (service_id, locale, is_deleted) DO UPDATE
SET
  title = EXCLUDED.title,
  badge = EXCLUDED.badge,
  description = EXCLUDED.description,
  search_keywords = EXCLUDED.search_keywords,
  updated_by = NULL,
  updated_at = NOW(),
  deleted_by = NULL,
  deleted_at = NULL;

COMMIT;
