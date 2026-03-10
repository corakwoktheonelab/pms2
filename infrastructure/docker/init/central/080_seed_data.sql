-- =============================================================
-- central_db_seed_FIXED.sql
-- Purpose: Deterministic, re-runnable seed for central_db
-- Compatible: PostgreSQL 18 / central_v5.1 + central_patch_FINAL.sql
-- =============================================================

DO $$
DECLARE
  -- Login IDs
  login_root_id   TEXT;
  login_admin_id  TEXT;

  -- Central user IDs
  system_user_id  TEXT;
  root_user_id    TEXT;
  admin_user_id   TEXT;
BEGIN
  RAISE NOTICE '▶ Seeding central_db (IDEMPOTENT + ISO SAFE)';

  -- ============================================================
  -- 0. SYSTEM USER (AUTOMATION ACTOR)
  -- ============================================================
  SELECT id INTO system_user_id
  FROM central_users
  WHERE username = 'system';

  IF system_user_id IS NULL THEN
    system_user_id := gen_nano_id('central_users');
    INSERT INTO central_users (
      id, username, email, display_name, role, status, created_at
    ) VALUES (
      system_user_id,
      'system',
      'system@internal.local',
      'System Automation',
      'superadmin',
      'active',
      now()
    );
  END IF;

  -- ============================================================
  -- 1. CENTRAL ROOT USER
  -- ============================================================
  -- ============================================================
-- CENTRAL ADMIN (ROOT, MFA SKIPPED)
-- ============================================================
SELECT id INTO root_user_id
FROM central_users
WHERE email = 'root@hq.local';

IF root_user_id IS NULL THEN
  root_user_id := gen_nano_id('central_users');

  INSERT INTO central_users (
    id, username, email, display_name, role, status
  ) VALUES (
    root_user_id,
    'hq_root',
    'root@hq.local',
    'HQ Root Admin',
    'superadmin',
    'active'
  );
END IF;

SELECT id INTO login_root_id
FROM logins
WHERE email = 'root@hq.local';

IF login_root_id IS NULL THEN
  login_root_id := gen_nano_id('logins');

  INSERT INTO logins (
    id, company_code, account_type, email,
    password_hash, mfa_skip, status
  ) VALUES (
    login_root_id,
    'ADMIN',
    'central_admin',
    'root@hq.local',
    crypt('password', gen_salt('bf')),
    true,
    'active'
  );
END IF;

UPDATE central_users
SET login_id = login_root_id
WHERE id = root_user_id;


  -- ============================================================
  -- 2. LOGIN: ADMIN ROOT
  -- ============================================================
  -- ============================================================
-- CENTRAL ADMIN (HUMAN, MFA REQUIRED)
-- ============================================================
SELECT id INTO admin_user_id
FROM central_users
WHERE email = 'admin@hq.local';

IF admin_user_id IS NULL THEN
  admin_user_id := gen_nano_id('central_users');

  INSERT INTO central_users (
    id, username, email, display_name, role, status
  ) VALUES (
    admin_user_id,
    'hq_admin',
    'admin@hq.local',
    'HQ Admin',
    'superadmin',
    'active'
  );
END IF;

SELECT id INTO login_admin_id
FROM logins
WHERE email = 'admin@hq.local';

IF login_admin_id IS NULL THEN
  login_admin_id := gen_nano_id('logins');

  INSERT INTO logins (
    id, company_code, account_type, email,
    password_hash, mfa_skip, status
  ) VALUES (
    login_admin_id,
    'ADMIN',
    'central_admin',
    'admin@hq.local',
    crypt('password', gen_salt('bf')),
    true,
    'active'
  );
END IF;

UPDATE central_users
SET login_id = login_admin_id
WHERE id = admin_user_id;

SELECT id INTO admin_user_id
FROM central_users
WHERE email = 'admin@hq.local';

IF admin_user_id IS NULL THEN
  admin_user_id := gen_nano_id('central_users');

  INSERT INTO central_users (
    id, username, email, display_name, role, status
  ) VALUES (
    admin_user_id,
    'hq_admin',
    'admin@hq.local',
    'HQ Admin',
    'superadmin',
    'active'
  );
END IF;

SELECT id INTO login_admin_id
FROM logins
WHERE email = 'corakwok.theonelab@gmail.com';

IF login_admin_id IS NULL THEN
  login_admin_id := gen_nano_id('logins');

  INSERT INTO logins (
    id, company_code, account_type, email,
    password_hash, mfa_skip, status
  ) VALUES (
    login_admin_id,
    'ADMIN',
    'central_admin',
    'corakwok.theonelab@gmail.com',
    crypt('password', gen_salt('bf')),
    false,
    'active'
  );
END IF;

UPDATE central_users
SET login_id = login_admin_id
WHERE id = admin_user_id;


  RAISE NOTICE '✅ central_db seeded successfully (ADMIN/system demo only)';
END $$;
