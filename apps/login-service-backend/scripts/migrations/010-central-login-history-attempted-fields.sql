ALTER TABLE central_login_history
ADD COLUMN IF NOT EXISTS attempted_company_code TEXT,
ADD COLUMN IF NOT EXISTS attempted_account CITEXT;
