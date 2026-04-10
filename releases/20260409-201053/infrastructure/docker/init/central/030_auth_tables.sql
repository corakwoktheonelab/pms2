-- -------------------------------------------------------------
-- 3. CORE TABLES
-- -------------------------------------------------------------
CREATE TABLE login (
  -- -------------------------------------------------------------------------
  -- Identity
  -- -------------------------------------------------------------------------
  id              VARCHAR(50) PRIMARY KEY
                    DEFAULT gen_nano_id('login'),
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
  ON login (company_code, email);

  -- -------------------------------------------------------------------------
  -- Login History
  -- -------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS central_login_history (
  id VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('central_login_history'),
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

CREATE TABLE IF NOT EXISTS mfa_token (
  id TEXT PRIMARY KEY DEFAULT gen_nano_id('mfa_token'),

  _id TEXT NOT NULL
    REFERENCES login(id) ON DELETE CASCADE,

  token TEXT NOT NULL,
  used BOOLEAN NOT NULL DEFAULT FALSE,
  expires_at TIMESTAMPTZ NOT NULL,

  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by TEXT
);

CREATE INDEX IF NOT EXISTS idx_mfa_token_login_id ON mfa_token(_id);
CREATE INDEX IF NOT EXISTS idx_mfa_token_token ON mfa_token(token);
CREATE INDEX IF NOT EXISTS idx_mfa_token_used ON mfa_token(used);
-- =======================================================

-- Central Users
CREATE TABLE central_user (
  id            VARCHAR(100) PRIMARY KEY DEFAULT gen_nano_id('central_user'),
  login_id      VARCHAR(100) UNIQUE,
  -- Identity / governance
  username      TEXT UNIQUE NOT NULL,
  company_code  TEXT NOT NULL DEFAULT 'GLOBAL',
  email         TEXT  NOT NULL,
  display_name  TEXT,
  full_name     TEXT,
  phone_number  TEXT,
  tenant_id     VARCHAR(100),
  mfa_enabled   BOOLEAN NOT NULL DEFAULT FALSE,
  role          central_user_role_enum NOT NULL DEFAULT 'superadmin',
  failed_attempts INTEGER NOT NULL DEFAULT 0,
  locked_at     TIMESTAMPTZ,
  status        central_user_status_enum NOT NULL DEFAULT 'active',
  administrative_privileges JSONB,
  notes         TEXT,

  -- Audit
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at    TIMESTAMPTZ,
  created_by    VARCHAR(100),
  updated_by    VARCHAR(100),
  deleted_by    VARCHAR(100),

  is_deleted    BOOLEAN NOT NULL DEFAULT FALSE,

  CONSTRAINT central_user_company_code_email_key UNIQUE (company_code, email)
);

CREATE INDEX IF NOT EXISTS idx_central_user_company_email
  ON central_user (company_code, email);
