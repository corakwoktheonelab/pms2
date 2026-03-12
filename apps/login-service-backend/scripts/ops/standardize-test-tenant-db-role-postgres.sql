-- Standardize a tenant database to:
-- 1. use postgres/postgres as the owner credential
-- 2. create database_users/postgres as the application credential
-- Run this inside each tenant DB container with the current owner user.
-- Safe to run multiple times.

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'postgres') THEN
    EXECUTE 'ALTER ROLE postgres WITH LOGIN PASSWORD ''postgres''';
  ELSE
    EXECUTE 'CREATE ROLE postgres WITH LOGIN PASSWORD ''postgres''';
  END IF;

  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'database_users') THEN
    EXECUTE 'ALTER ROLE database_users WITH LOGIN PASSWORD ''postgres''';
  ELSE
    EXECUTE 'CREATE ROLE database_users WITH LOGIN PASSWORD ''postgres''';
  END IF;

  EXECUTE format('GRANT ALL PRIVILEGES ON DATABASE %I TO postgres', current_database());
  EXECUTE format('GRANT CONNECT, TEMP ON DATABASE %I TO database_users', current_database());
  EXECUTE format('ALTER DATABASE %I OWNER TO postgres', current_database());
END $$;

ALTER SCHEMA public OWNER TO postgres;
GRANT USAGE, CREATE ON SCHEMA public TO postgres;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO postgres;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO postgres;
GRANT ALL PRIVILEGES ON ALL FUNCTIONS IN SCHEMA public TO postgres;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL PRIVILEGES ON TABLES TO postgres;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL PRIVILEGES ON SEQUENCES TO postgres;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL PRIVILEGES ON FUNCTIONS TO postgres;

GRANT USAGE ON SCHEMA public TO database_users;
GRANT SELECT, INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON ALL TABLES IN SCHEMA public TO database_users;
GRANT USAGE, SELECT, UPDATE ON ALL SEQUENCES IN SCHEMA public TO database_users;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO database_users;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON TABLES TO database_users;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT USAGE, SELECT, UPDATE ON SEQUENCES TO database_users;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT EXECUTE ON FUNCTIONS TO database_users;
