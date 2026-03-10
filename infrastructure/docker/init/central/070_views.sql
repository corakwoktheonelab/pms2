-- =============================================================
-- VIEW: active_tenant_license  
-- Purpose: Simplified view to get active tenant licenses 
-- Compatible: PostgreSQL 18 / central_v5.1 schema
-- =============================================================

CREATE VIEW active_tenant_license AS
SELECT tl.*
FROM tenant_licenses tl
JOIN tenant_registries tr ON tr.id = tl.tenant_id
WHERE tl.status = 'active'
  AND tl.expires_at > now()
  AND tr.status = 'active';

CREATE OR REPLACE VIEW central_login_history_view AS
SELECT
  -- -------------------------------------------------------------------
  -- Login history core
  -- -------------------------------------------------------------------
  clh.id                    AS login_history_id,
  clh.login_at              AS login_at,
  clh.success               AS login_success,
  CASE
    WHEN clh.success THEN 'SUCCESS'
    ELSE 'FAILED'
  END                       AS login_result,
  clh.failure_reason,

  clh.ip_address,
  clh.user_agent,
  clh.attempted_company_code,
  clh.attempted_account,

  -- -------------------------------------------------------------------
  -- Login account info
  -- -------------------------------------------------------------------
  l.id                      AS login_id,
  COALESCE(l.company_code, clh.attempted_company_code)
                           AS company_code,
  l.account_type,
  COALESCE(l.email, clh.attempted_account)
                           AS login_email,
  l.status                  AS login_status,

  -- -------------------------------------------------------------------
  -- MFA context (latest token around login time)
  -- -------------------------------------------------------------------
  l.mfa_method,
  l.mfa_skip,
  l.mfa_skip_reason,

  mt.used                   AS mfa_token_used,
  mt.expires_at             AS mfa_token_expires_at,

  CASE
    WHEN l.mfa_skip THEN 'SKIPPED'
    WHEN mt.id IS NULL THEN 'NOT_TRIGGERED'
    WHEN mt.used THEN 'VERIFIED'
    ELSE 'PENDING_OR_EXPIRED'
  END                       AS mfa_status,

  -- -------------------------------------------------------------------
  -- Central user (if exists)
  -- -------------------------------------------------------------------
  cu.id                     AS central_user_id,
  cu.username               AS central_username,
  cu.display_name           AS central_display_name,
  cu.role                   AS central_user_role,
  cu.status                 AS central_user_status,

  -- -------------------------------------------------------------------
  -- Audit
  -- -------------------------------------------------------------------
  clh.created_at            AS record_created_at

FROM central_login_histories clh
LEFT JOIN logins l
       ON l.id = clh.login_id

LEFT JOIN central_users cu
       ON cu.id = clh.central_user_id
      AND cu.is_deleted = FALSE

-- latest MFA token created before or shortly after login
LEFT JOIN LATERAL (
  SELECT *
  FROM mfa_tokens mt
  WHERE mt._id = clh.login_id
    AND mt.created_at BETWEEN clh.login_at - INTERVAL '2 minutes'
                          AND clh.login_at + INTERVAL '5 minutes'
  ORDER BY mt.created_at DESC
  LIMIT 1
) mt ON TRUE;
