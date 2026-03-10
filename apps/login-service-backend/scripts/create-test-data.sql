-- Create test data for authentication system

-- Insert test company
INSERT INTO "company" ("id", "company_name", "company_code", "contact_email", "created_by", "created_at", "updated_by", "updated_at", "deleted_by", "deleted_at", "is_deleted")
VALUES (
    gen_nano_id('company','central'),
    'EC Test Company',
    'ECTEST',
    'admin@ectest.com',
    'system',
    now(),
    'system',
    now(),
    NULL,
    NULL,
    false
) ON CONFLICT ("company_code") DO NOTHING;

-- Insert central admin login (password is 'admin123')
INSERT INTO "logins" ("id", "company_code", "account_type", "email", "password_hash", "status", "mfa_skip", "mfa_skip_reason", "mfa_method", "last_login_at", "failed_attempts", "locked_at", "created_by", "created_at")
VALUES (
    gen_nano_id('logins'),
    'CENTRAL',
    'central_admin',
    'admin@theonelab.com',
    crypt('admin123', gen_salt('bf')),
    'active',
    true,
    'Development environment',
    'email',
    NULL,
    0,
    NULL,
    'system',
    now()
) ON CONFLICT ("email", "company_code") DO NOTHING;

-- Insert test login (password is 'password' hashed with bcrypt)
INSERT INTO "logins" ("id", "company_code", "account_type", "email", "password_hash", "status", "mfa_skip", "mfa_skip_reason", "mfa_method", "last_login_at", "failed_attempts", "locked_at", "created_by", "created_at")
VALUES (
    gen_nano_id('logins'),
    'ECTEST',
    'tenant_users',
    'corakwok.theonelab@gmail.com',
    '$2b$12$LQv3c1yqBWVHxkd0LQ4YCOdHrADTU.vodkN0jdi/kkgcqiipOwdin', -- password: 'password'
    'active',
    false,
    NULL,
    'email',
    NULL,
    0,
    NULL,
    'system',
    now()
) ON CONFLICT ("email", "company_code") DO NOTHING;