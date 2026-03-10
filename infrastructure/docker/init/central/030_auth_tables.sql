-- -------------------------------------------------------------
-- 3. CORE TABLES
-- -------------------------------------------------------------
CREATE TABLE logins (
  -- -------------------------------------------------------------------------
  -- Identity
  -- -------------------------------------------------------------------------
  id              VARCHAR(50) PRIMARY KEY
                    DEFAULT gen_nano_id('logins'),
  company_code   TEXT NOT NULL,
  account_type   account_type_enum NOT NULL,
  email           CITEXT NOT NULL,
  password_hash   TEXT   NOT NULL,

  status          login_status_enum NOT NULL DEFAULT 'active',

  -- -------------------------------------------------------------------------
  -- MFA
  -- -------------------------------------------------------------------------
  mfa_skip         BOOLEAN NOT NULL DEFAULT FALSE,
  mfa_skip_reason  TEXT,
  mfa_method       mfa_method_enum DEFAULT 'email',

  -- -------------------------------------------------------------------------
  -- Security / access control
  -- -------------------------------------------------------------------------
  last_login_at    TIMESTAMPTZ,
  failed_attempts  INTEGER NOT NULL DEFAULT 0,
  locked_at        TIMESTAMPTZ,

  -- -------------------------------------------------------------------------
  -- Audit (NO foreign keys by design)
  -- -------------------------------------------------------------------------
  created_by       VARCHAR(50),
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_login_company_code_email
  ON logins (company_code, email);

  -- -------------------------------------------------------------------------
  -- Login History
  -- -------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS central_login_histories (
  id VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('central_login_histories'),
  login_id VARCHAR(100),
  attempted_company_code TEXT,
  attempted_account CITEXT,
  ip_address VARCHAR(50),
  central_user_id VARCHAR(100),
  user_agent TEXT,
  login_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  success BOOLEAN NOT NULL,
  failure_reason TEXT,
  created_by VARCHAR(100),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()

);

CREATE TABLE IF NOT EXISTS mfa_tokens (
  id TEXT PRIMARY KEY DEFAULT gen_nano_id('mfa_tokens'),

  _id TEXT NOT NULL
    REFERENCES logins(id) ON DELETE CASCADE,

  token TEXT NOT NULL,
  used BOOLEAN NOT NULL DEFAULT FALSE,
  expires_at TIMESTAMPTZ NOT NULL,

  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by TEXT
);

CREATE INDEX IF NOT EXISTS idx_mfa_token_login_id ON mfa_tokens(_id);
CREATE INDEX IF NOT EXISTS idx_mfa_token_token ON mfa_tokens(token);
CREATE INDEX IF NOT EXISTS idx_mfa_token_used ON mfa_tokens(used);
-- =======================================================

-- Central Users
CREATE TABLE central_users (
  id            VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('central_users'),
  login_id      VARCHAR(100) UNIQUE,
  -- Identity / governance
  username      TEXT UNIQUE NOT NULL,
  email         TEXT  NOT NULL,
  display_name  TEXT,
  role          central_user_role_enum NOT NULL DEFAULT 'superadmin',
  status        central_user_status_enum NOT NULL DEFAULT 'active',

  -- Audit
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at    TIMESTAMPTZ,
  created_by    VARCHAR(100),
  updated_by    VARCHAR(100),
  deleted_by    VARCHAR(100),

  is_deleted    BOOLEAN NOT NULL DEFAULT FALSE
);
