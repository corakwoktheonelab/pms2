-- Register CRA consultancy portal into OS service registry (shared env)
-- Execute on central DB after deploying consultancy-portal-frontend.

DO $$
DECLARE
  v_service_id text;
  actor_id text;
BEGIN
  SELECT id INTO actor_id
  FROM central_user
  WHERE username = 'system' AND is_deleted = FALSE
  LIMIT 1;

  INSERT INTO os_service_registry (
    environment_code,
    service_key,
    app_id,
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
    created_by,
    updated_by,
    is_deleted
  ) VALUES (
    'shared',
    'consultancy-portal',
    'cra-consultancy-portal',
    'micro',
    'http://{hostname}:41006/index.html',
    'http://{hostname}:41006/frontend/CRA-Consult-icon.png',
    'sso-session-ticket',
    105,
    FALSE,
    '["tenant_admin","tenant_user","central_admin"]'::jsonb,
    '[]'::jsonb,
    '[]'::jsonb,
    '[]'::jsonb,
    '["cra","consultancy","portal"]'::jsonb,
    TRUE,
    actor_id,
    actor_id,
    FALSE
  )
  ON CONFLICT (environment_code, app_id) DO UPDATE SET
    service_key = EXCLUDED.service_key,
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
    updated_by = actor_id,
    updated_at = now(),
    deleted_at = NULL,
    is_deleted = FALSE
  RETURNING id INTO v_service_id;

  INSERT INTO os_service_i18n (
    service_id,
    locale,
    title,
    badge,
    description,
    search_keywords,
    created_by,
    updated_by,
    is_deleted
  ) VALUES
    (
      v_service_id,
      'zh-Hant',
      'CRA 顧問服務',
      'Consultancy',
      'CRA 顧問服務入口',
      '["cra","顧問","合規"]'::jsonb,
      actor_id,
      actor_id,
      FALSE
    ),
    (
      v_service_id,
      'en',
      'CRA Consultancy Portal',
      'Consultancy',
      'CRA consulting service portal',
      '["cra","consultancy","portal"]'::jsonb,
      actor_id,
      actor_id,
      FALSE
    )
  ON CONFLICT (service_id, locale, is_deleted) DO UPDATE SET
    title = EXCLUDED.title,
    badge = EXCLUDED.badge,
    description = EXCLUDED.description,
    search_keywords = EXCLUDED.search_keywords,
    updated_by = actor_id,
    updated_at = now(),
    deleted_at = NULL,
    is_deleted = FALSE;

  INSERT INTO os_service_registry (
    environment_code,
    service_key,
    app_id,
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
    created_by,
    updated_by,
    is_deleted
  ) VALUES (
    'shared',
    'consultancy-portal',
    'cra-consultancy-client',
    'micro',
    'http://{hostname}:41016/index.html',
    'http://{hostname}:41016/frontend/CRA-Client-icon.png',
    'sso-session-ticket',
    106,
    FALSE,
    '["tenant_client"]'::jsonb,
    '[]'::jsonb,
    '[]'::jsonb,
    '[]'::jsonb,
    '["cra","client","progress"]'::jsonb,
    TRUE,
    actor_id,
    actor_id,
    FALSE
  )
  ON CONFLICT (environment_code, app_id) DO UPDATE SET
    service_key = EXCLUDED.service_key,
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
    updated_by = actor_id,
    updated_at = now(),
    deleted_at = NULL,
    is_deleted = FALSE
  RETURNING id INTO v_service_id;

  INSERT INTO os_service_i18n (
    service_id,
    locale,
    title,
    badge,
    description,
    search_keywords,
    created_by,
    updated_by,
    is_deleted
  ) VALUES
    (
      v_service_id,
      'zh-Hant',
      'CRA 客戶進度',
      'Client',
      'CRA 客戶只讀進度入口',
      '["cra","客戶","進度"]'::jsonb,
      actor_id,
      actor_id,
      FALSE
    ),
    (
      v_service_id,
      'en',
      'CRA Client Progress',
      'Client',
      'Read-only CRA customer progress portal',
      '["cra","client","progress"]'::jsonb,
      actor_id,
      actor_id,
      FALSE
    )
  ON CONFLICT (service_id, locale, is_deleted) DO UPDATE SET
    title = EXCLUDED.title,
    badge = EXCLUDED.badge,
    description = EXCLUDED.description,
    search_keywords = EXCLUDED.search_keywords,
    updated_by = actor_id,
    updated_at = now(),
    deleted_at = NULL,
    is_deleted = FALSE;
END $$;
