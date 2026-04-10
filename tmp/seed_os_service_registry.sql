INSERT INTO os_service_registry (
  service_key, app_id, kind, launch_url, icon_url, auth_mode, sort_order,
  requires_central_admin, allowed_account_types, allowed_display_role_keys,
  allowed_company_codes, allowed_tenant_role_names, search_keywords,
  is_enabled, environment_code, is_deleted
)
VALUES
  ('cra-reporting', 'cra-reporting', 'micro', 'http://localhost:41005/', 'http://localhost:4000/services/cra-reporting/icon-v2.png', 'sso-session-ticket', 1000,
   false, '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, '["cra-reporting","CRA Reporting"]'::jsonb,
   true, 'shared', false),
  ('system-monitor', 'system-monitor', 'micro', 'http://localhost:4103/', 'services/settings/icon.png', 'sso-session-ticket', 60,
   true, '["central_admin"]'::jsonb, '["system_admin"]'::jsonb, '["ADMIN"]'::jsonb, '[]'::jsonb, '["system-monitor","monitor"]'::jsonb,
   true, 'shared', false),
  ('consultancy-portal', 'cra-consultancy-portal', 'micro', 'http://localhost:41006/', 'http://localhost:41006/frontend/CRA-Consult-icon.png', 'sso-session-ticket', 105,
   false, '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, '["consultancy-portal","CRA Consultancy"]'::jsonb,
   true, 'shared', false),
  ('consultancy-portal', 'cra-consultancy-client', 'micro', 'http://localhost:41016/', 'http://localhost:41016/frontend/CRA-Client-icon.png', 'sso-session-ticket', 106,
   false, '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, '["consultancy-client","CRA Client"]'::jsonb,
   true, 'shared', false)
ON CONFLICT (environment_code, app_id) DO UPDATE SET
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
  is_deleted = EXCLUDED.is_deleted,
  updated_at = now();
