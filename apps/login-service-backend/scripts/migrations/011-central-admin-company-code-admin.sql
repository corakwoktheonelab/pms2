BEGIN;

-- Align central-admin identity with service authorization rules.
UPDATE logins
SET company_code = 'ADMIN'
WHERE account_type = 'central_admin'
  AND upper(company_code) = 'HQ';

COMMIT;
