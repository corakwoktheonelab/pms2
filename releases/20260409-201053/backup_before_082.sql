--
-- PostgreSQL database dump
--

\restrict Q5OYjWEZPBrsydvOOcceasVaO096HgfrkgM8e5BJMNZQvpTOw3pkN9KyarxGeS2

-- Dumped from database version 18.1
-- Dumped by pg_dump version 18.3 (Debian 18.3-1.pgdg13+1)

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: citext; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS citext WITH SCHEMA public;


--
-- Name: EXTENSION citext; Type: COMMENT; Schema: -; Owner: 
--

COMMENT ON EXTENSION citext IS 'data type for case-insensitive character strings';


--
-- Name: pgcrypto; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA public;


--
-- Name: EXTENSION pgcrypto; Type: COMMENT; Schema: -; Owner: 
--

COMMENT ON EXTENSION pgcrypto IS 'cryptographic functions';


--
-- Name: account_type_enum; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public.account_type_enum AS ENUM (
    'central_admin',
    'tenant_admin',
    'tenant_user'
);


ALTER TYPE public.account_type_enum OWNER TO postgres;

--
-- Name: central_user_role_enum; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public.central_user_role_enum AS ENUM (
    'superadmin',
    'central_admin',
    'tenant_admin',
    'tenant_user'
);


ALTER TYPE public.central_user_role_enum OWNER TO postgres;

--
-- Name: central_user_status_enum; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public.central_user_status_enum AS ENUM (
    'active',
    'inactive',
    'locked'
);


ALTER TYPE public.central_user_status_enum OWNER TO postgres;

--
-- Name: db_architecture_enum; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public.db_architecture_enum AS ENUM (
    'standard',
    'external'
);


ALTER TYPE public.db_architecture_enum OWNER TO postgres;

--
-- Name: db_ownership_enum; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public.db_ownership_enum AS ENUM (
    'provider',
    'client'
);


ALTER TYPE public.db_ownership_enum OWNER TO postgres;

--
-- Name: db_ssl_mode_enum; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public.db_ssl_mode_enum AS ENUM (
    'disable',
    'require',
    'verify_ca',
    'verify_full'
);


ALTER TYPE public.db_ssl_mode_enum OWNER TO postgres;

--
-- Name: login_status_enum; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public.login_status_enum AS ENUM (
    'active',
    'inactive',
    'locked',
    'failed',
    'disabled',
    'expried'
);


ALTER TYPE public.login_status_enum OWNER TO postgres;

--
-- Name: mfa_method_enum; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public.mfa_method_enum AS ENUM (
    'email',
    'sms',
    'totp'
);


ALTER TYPE public.mfa_method_enum OWNER TO postgres;

--
-- Name: provision_method_enum; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public.provision_method_enum AS ENUM (
    'automated',
    'manual'
);


ALTER TYPE public.provision_method_enum OWNER TO postgres;

--
-- Name: tenant_db_endpoint_status_enum; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public.tenant_db_endpoint_status_enum AS ENUM (
    'active',
    'draining',
    'disabled'
);


ALTER TYPE public.tenant_db_endpoint_status_enum OWNER TO postgres;

--
-- Name: tenant_license_status_enum; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public.tenant_license_status_enum AS ENUM (
    'active',
    'expired',
    'revoked'
);


ALTER TYPE public.tenant_license_status_enum OWNER TO postgres;

--
-- Name: tenant_plan_enum; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public.tenant_plan_enum AS ENUM (
    'starter',
    'professional',
    'enterprise'
);


ALTER TYPE public.tenant_plan_enum OWNER TO postgres;

--
-- Name: tenant_provision_status_enum; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public.tenant_provision_status_enum AS ENUM (
    'pending',
    'provisioning',
    'ready',
    'failed',
    'suspended'
);


ALTER TYPE public.tenant_provision_status_enum OWNER TO postgres;

--
-- Name: tenant_schema_migration_status_enum; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public.tenant_schema_migration_status_enum AS ENUM (
    'applied',
    'failed',
    'pending'
);


ALTER TYPE public.tenant_schema_migration_status_enum OWNER TO postgres;

--
-- Name: tenant_status_enum; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public.tenant_status_enum AS ENUM (
    'active',
    'suspended',
    'terminated'
);


ALTER TYPE public.tenant_status_enum OWNER TO postgres;

--
-- Name: tenant_user_approval_status_enum; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public.tenant_user_approval_status_enum AS ENUM (
    'pending',
    'approved',
    'rejected'
);


ALTER TYPE public.tenant_user_approval_status_enum OWNER TO postgres;

--
-- Name: tls_min_version_enum; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public.tls_min_version_enum AS ENUM (
    'tlsv1_2',
    'tlsv1_3'
);


ALTER TYPE public.tls_min_version_enum OWNER TO postgres;

--
-- Name: central_trg_insert_audit_log(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.central_trg_insert_audit_log() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
DECLARE
  v_payload jsonb;
  v_record_id text;
  v_tenant_id text;
  v_actor text;
BEGIN
  v_payload := CASE
    WHEN TG_OP = 'DELETE' THEN to_jsonb(OLD)
    ELSE to_jsonb(NEW)
  END;
  v_record_id := COALESCE(v_payload ->> 'id', '');
  v_tenant_id := NULLIF(v_payload ->> 'tenant_id', '');
  v_actor := COALESCE(
    NULLIF(current_setting('app.login_id', true), ''),
    NULLIF(current_setting('app.user_id', true), ''),
    NULLIF(v_payload ->> 'updated_by', ''),
    NULLIF(v_payload ->> 'created_by', ''),
    'system'
  );

  INSERT INTO central_audit_logs (
    tenant_id,
    event_type,
    summary,
    event_time,
    metadata,
    created_at,
    created_by,
    is_deleted
  )
  VALUES (
    v_tenant_id,
    TG_OP,
    format('%s on %s%s', TG_OP, TG_TABLE_NAME, CASE WHEN v_record_id <> '' THEN format(' (id=%s)', v_record_id) ELSE '' END),
    now(),
    jsonb_build_object(
      'table', TG_TABLE_NAME,
      'operation', TG_OP,
      'recordId', NULLIF(v_record_id, ''),
      'old', CASE WHEN TG_OP IN ('UPDATE', 'DELETE') THEN to_jsonb(OLD) ELSE NULL END,
      'new', CASE WHEN TG_OP IN ('INSERT', 'UPDATE') THEN to_jsonb(NEW) ELSE NULL END
    ),
    now(),
    v_actor,
    false
  );

  RETURN NULL;
END;
$$;


ALTER FUNCTION public.central_trg_insert_audit_log() OWNER TO postgres;

--
-- Name: fn_tenant_db_endpoint_touch(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_tenant_db_endpoint_touch() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
  NEW.updated_at := now();

  IF TG_OP = 'INSERT' THEN
    IF NEW.version IS NULL OR NEW.version < 1 THEN
      NEW.version := 1;
    END IF;
  ELSIF TG_OP = 'UPDATE' THEN
    IF NEW.version IS NULL OR NEW.version <= OLD.version THEN
      NEW.version := OLD.version + 1;
    END IF;
  END IF;

  IF NEW.updated_by IS NULL OR btrim(NEW.updated_by) = '' THEN
    NEW.updated_by := COALESCE(current_setting('app.user_id', true), NEW.created_by, 'system');
  END IF;

  RETURN NEW;
END;
$$;


ALTER FUNCTION public.fn_tenant_db_endpoint_touch() OWNER TO postgres;

--
-- Name: fn_tenant_db_endpoint_write_change_log(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_tenant_db_endpoint_write_change_log() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO tenant_db_change_log (
      tenant_code,
      version,
      action,
      changed_by,
      before_data,
      after_data
    ) VALUES (
      NEW.tenant_code,
      NEW.version,
      'insert',
      COALESCE(NEW.updated_by, NEW.created_by, 'system'),
      NULL,
      to_jsonb(NEW)
    );

    RETURN NEW;
  ELSIF TG_OP = 'UPDATE' THEN
    INSERT INTO tenant_db_change_log (
      tenant_code,
      version,
      action,
      changed_by,
      before_data,
      after_data
    ) VALUES (
      NEW.tenant_code,
      NEW.version,
      'update',
      COALESCE(NEW.updated_by, OLD.updated_by, 'system'),
      to_jsonb(OLD),
      to_jsonb(NEW)
    );

    RETURN NEW;
  ELSE
    INSERT INTO tenant_db_change_log (
      tenant_code,
      version,
      action,
      changed_by,
      before_data,
      after_data
    ) VALUES (
      OLD.tenant_code,
      OLD.version,
      'delete',
      COALESCE(OLD.updated_by, OLD.created_by, 'system'),
      to_jsonb(OLD),
      NULL
    );

    RETURN OLD;
  END IF;
END;
$$;


ALTER FUNCTION public.fn_tenant_db_endpoint_write_change_log() OWNER TO postgres;

--
-- Name: fn_write_central_audit_log(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_write_central_audit_log() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
DECLARE
  v_tenant_id TEXT;
BEGIN
  v_tenant_id := COALESCE(NEW.id, OLD.id);

  INSERT INTO central_audit_logs (
    tenant_id,
    event_type,
    summary,
    event_time,
    metadata,
    created_at,
    created_by,
    is_deleted
  )
  VALUES (
    v_tenant_id,
    TG_OP,
    TG_OP || ' on ' || TG_TABLE_NAME,
    now(),
    jsonb_build_object(
      'table', TG_TABLE_NAME,
      'operation', TG_OP,
      'old', CASE WHEN TG_OP <> 'INSERT' THEN to_jsonb(OLD) ELSE NULL END,
      'new', CASE WHEN TG_OP <> 'DELETE' THEN to_jsonb(NEW) ELSE NULL END
    ),
    now(),
    current_setting('app.user_id', true),
    false
  );

  RETURN NULL;
END;
$$;


ALTER FUNCTION public.fn_write_central_audit_log() OWNER TO postgres;

--
-- Name: gen_nano_id(text); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.gen_nano_id(tbl text) RETURNS text
    LANGUAGE plpgsql
    AS $$
DECLARE
  seq_val BIGINT;
  last_reset_date DATE;
  today TEXT := to_char(now(), 'YYYYMMDD');
  padded_seq TEXT;
BEGIN
  -- Fetch tracker row
  SELECT current_seq, date_trunc('day', updated_at)::date
  INTO seq_val, last_reset_date
  FROM id_sequence_tracker
  WHERE table_name = tbl;

  IF NOT FOUND THEN
    seq_val := 1;

    INSERT INTO id_sequence_tracker (table_name,  current_seq, updated_at)
    VALUES (tbl,  seq_val, now());

  ELSE
    IF last_reset_date < CURRENT_DATE THEN
      seq_val := 1;
    ELSE
      seq_val := seq_val + 1;
    END IF;

    UPDATE id_sequence_tracker
       SET current_seq = seq_val, updated_at = now()
     WHERE table_name = tbl;
  END IF;

  padded_seq := LPAD(seq_val::TEXT, 5, '0');

 
  RETURN tbl || '_' || today || '_' || padded_seq;

END;
$$;


ALTER FUNCTION public.gen_nano_id(tbl text) OWNER TO postgres;

--
-- Name: trg_set_audit_user(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.trg_set_audit_user() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.created_by IS NULL THEN
      NEW.created_by := current_setting('app.login_id', true);
    END IF;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    NEW.updated_by := current_setting('app.login_id', true);
  END IF;

  RETURN NEW;
END;
$$;


ALTER FUNCTION public.trg_set_audit_user() OWNER TO postgres;

--
-- Name: trg_set_deleted_flags(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.trg_set_deleted_flags() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
  IF OLD.deleted_at IS NULL AND NEW.deleted_at IS NOT NULL THEN
    IF NEW.deleted_by IS NULL THEN
      NEW.deleted_by := current_setting('app.login_id', true);
    END IF;
    -- flip is_deleted if column exists
    BEGIN
      PERFORM 1
      FROM information_schema.columns
      WHERE table_schema = 'public'
        AND table_name = TG_TABLE_NAME
        AND column_name = 'is_deleted';

      IF FOUND THEN
        NEW.is_deleted := TRUE;
      END IF;
    EXCEPTION WHEN others THEN
      -- ignore if is_deleted does not exist or is not writable
    END;
  END IF;
  RETURN NEW;
END;
$$;


ALTER FUNCTION public.trg_set_deleted_flags() OWNER TO postgres;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: tenant_license; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.tenant_license (
    id character varying(100) DEFAULT public.gen_nano_id('tenant_license'::text) NOT NULL,
    tenant_id character varying(100),
    max_users integer DEFAULT 100,
    modules jsonb DEFAULT '[]'::jsonb,
    expires_at timestamp with time zone,
    issued_at timestamp with time zone DEFAULT now() NOT NULL,
    status public.tenant_license_status_enum DEFAULT 'active'::public.tenant_license_status_enum NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    deleted_at timestamp with time zone,
    created_by character varying(100),
    updated_by character varying(100),
    deleted_by character varying(100),
    is_deleted boolean DEFAULT false NOT NULL
);


ALTER TABLE public.tenant_license OWNER TO postgres;

--
-- Name: tenant_registry; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.tenant_registry (
    id character varying(100) DEFAULT public.gen_nano_id('tenant_registry'::text) NOT NULL,
    company_code text NOT NULL,
    company_legal_name text NOT NULL,
    company_local_name text,
    primary_domain text,
    country_region text,
    business_account_number text,
    registered_address text,
    contact_person_name text,
    contact_position text,
    contact_phone_number text,
    contact_email text,
    company_website text,
    plan public.tenant_plan_enum NOT NULL,
    max_accounts integer DEFAULT 10 NOT NULL,
    subscription_years integer NOT NULL,
    storage_quota_gb integer NOT NULL,
    enabled_modules jsonb DEFAULT '{}'::jsonb NOT NULL,
    db_architecture public.db_architecture_enum DEFAULT 'standard'::public.db_architecture_enum NOT NULL,
    db_ownership public.db_ownership_enum DEFAULT 'provider'::public.db_ownership_enum NOT NULL,
    pg_version text,
    tenant_seq bigint,
    db_name text NOT NULL,
    db_host text,
    db_user text,
    db_password text,
    connection_verified_at timestamp with time zone,
    status public.tenant_status_enum DEFAULT 'active'::public.tenant_status_enum NOT NULL,
    provisioned_at timestamp with time zone DEFAULT now() NOT NULL,
    last_health_check timestamp with time zone,
    last_notified_at timestamp with time zone,
    created_by character varying(100),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_by character varying(100),
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    deleted_by character varying(100),
    deleted_at timestamp with time zone,
    is_deleted boolean DEFAULT false NOT NULL
);


ALTER TABLE public.tenant_registry OWNER TO postgres;

--
-- Name: active_tenant_license; Type: VIEW; Schema: public; Owner: postgres
--

CREATE VIEW public.active_tenant_license AS
 SELECT tl.id,
    tl.tenant_id,
    tl.max_users,
    tl.modules,
    tl.expires_at,
    tl.issued_at,
    tl.status,
    tl.created_at,
    tl.updated_at,
    tl.deleted_at,
    tl.created_by,
    tl.updated_by,
    tl.deleted_by,
    tl.is_deleted
   FROM (public.tenant_license tl
     JOIN public.tenant_registry tr ON (((tr.id)::text = (tl.tenant_id)::text)))
  WHERE ((tl.status = 'active'::public.tenant_license_status_enum) AND (tl.expires_at > now()) AND (tr.status = 'active'::public.tenant_status_enum));


ALTER VIEW public.active_tenant_license OWNER TO postgres;

--
-- Name: central_audit_logs; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.central_audit_logs (
    id character varying(100) DEFAULT public.gen_nano_id('central_audit_logs'::text) NOT NULL,
    tenant_id character varying(100),
    event_type text NOT NULL,
    summary text,
    event_time timestamp with time zone DEFAULT now() NOT NULL,
    metadata jsonb DEFAULT '{}'::jsonb,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    created_by character varying(100),
    is_deleted boolean DEFAULT false NOT NULL
);


ALTER TABLE public.central_audit_logs OWNER TO postgres;

--
-- Name: TABLE central_audit_logs; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON TABLE public.central_audit_logs IS 'Tracks applied. Maintained centrally in the central_db.';


--
-- Name: central_login_history; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.central_login_history (
    id character varying(100) DEFAULT public.gen_nano_id('central_login_history'::text) NOT NULL,
    login_id character varying(100),
    attempted_company_code text,
    attempted_account public.citext,
    ip_address character varying(50),
    central_user_id character varying(100),
    user_agent text,
    login_at timestamp with time zone DEFAULT now() NOT NULL,
    success boolean NOT NULL,
    failure_reason text,
    created_by character varying(100),
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.central_login_history OWNER TO postgres;

--
-- Name: central_user; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.central_user (
    id character varying(100) DEFAULT public.gen_nano_id('central_user'::text) NOT NULL,
    login_id character varying(100),
    username text NOT NULL,
    company_code text DEFAULT 'GLOBAL'::text NOT NULL,
    email text NOT NULL,
    display_name text,
    full_name text,
    phone_number text,
    tenant_id character varying(100),
    mfa_enabled boolean DEFAULT false NOT NULL,
    role public.central_user_role_enum DEFAULT 'superadmin'::public.central_user_role_enum NOT NULL,
    failed_attempts integer DEFAULT 0 NOT NULL,
    locked_at timestamp with time zone,
    status public.central_user_status_enum DEFAULT 'active'::public.central_user_status_enum NOT NULL,
    administrative_privileges jsonb,
    notes text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    deleted_at timestamp with time zone,
    created_by character varying(100),
    updated_by character varying(100),
    deleted_by character varying(100),
    is_deleted boolean DEFAULT false NOT NULL
);


ALTER TABLE public.central_user OWNER TO postgres;

--
-- Name: login; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.login (
    id character varying(50) DEFAULT public.gen_nano_id('login'::text) NOT NULL,
    company_code text NOT NULL,
    account_type public.account_type_enum NOT NULL,
    email public.citext NOT NULL,
    password_hash text NOT NULL,
    status public.login_status_enum DEFAULT 'active'::public.login_status_enum NOT NULL,
    mfa_skip boolean DEFAULT false NOT NULL,
    mfa_skip_reason text,
    mfa_method public.mfa_method_enum DEFAULT 'email'::public.mfa_method_enum,
    last_login_at timestamp with time zone,
    failed_attempts integer DEFAULT 0 NOT NULL,
    locked_at timestamp with time zone,
    created_by character varying(50),
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.login OWNER TO postgres;

--
-- Name: mfa_token; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.mfa_token (
    id text DEFAULT public.gen_nano_id('mfa_token'::text) NOT NULL,
    _id text NOT NULL,
    token text NOT NULL,
    used boolean DEFAULT false NOT NULL,
    expires_at timestamp with time zone NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    created_by text
);


ALTER TABLE public.mfa_token OWNER TO postgres;

--
-- Name: central_login_history_view; Type: VIEW; Schema: public; Owner: postgres
--

CREATE VIEW public.central_login_history_view AS
 SELECT clh.id AS login_history_id,
    clh.login_at,
    clh.success AS login_success,
        CASE
            WHEN clh.success THEN 'SUCCESS'::text
            ELSE 'FAILED'::text
        END AS login_result,
    clh.failure_reason,
    clh.ip_address,
    clh.user_agent,
    clh.attempted_company_code,
    clh.attempted_account,
    l.id AS login_id,
    COALESCE(l.company_code, clh.attempted_company_code) AS company_code,
    l.account_type,
    COALESCE(l.email, clh.attempted_account) AS login_email,
    l.status AS login_status,
    l.mfa_method,
    l.mfa_skip,
    l.mfa_skip_reason,
    mt.used AS mfa_token_used,
    mt.expires_at AS mfa_token_expires_at,
        CASE
            WHEN l.mfa_skip THEN 'SKIPPED'::text
            WHEN (mt.id IS NULL) THEN 'NOT_TRIGGERED'::text
            WHEN mt.used THEN 'VERIFIED'::text
            ELSE 'PENDING_OR_EXPIRED'::text
        END AS mfa_status,
    cu.id AS central_user_id,
    cu.username AS central_username,
    cu.display_name AS central_display_name,
    cu.role AS central_user_role,
    cu.status AS central_user_status,
    clh.created_at AS record_created_at
   FROM (((public.central_login_history clh
     LEFT JOIN public.login l ON (((l.id)::text = (clh.login_id)::text)))
     LEFT JOIN public.central_user cu ON ((((cu.id)::text = (clh.central_user_id)::text) AND (cu.is_deleted = false))))
     LEFT JOIN LATERAL ( SELECT mt_1.id,
            mt_1._id,
            mt_1.token,
            mt_1.used,
            mt_1.expires_at,
            mt_1.created_at,
            mt_1.created_by
           FROM public.mfa_token mt_1
          WHERE ((mt_1._id = (clh.login_id)::text) AND ((mt_1.created_at >= (clh.login_at - '00:02:00'::interval)) AND (mt_1.created_at <= (clh.login_at + '00:05:00'::interval))))
          ORDER BY mt_1.created_at DESC
         LIMIT 1) mt ON (true));


ALTER VIEW public.central_login_history_view OWNER TO postgres;

--
-- Name: id_sequence_tracker; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.id_sequence_tracker (
    id integer NOT NULL,
    table_name text NOT NULL,
    current_seq bigint DEFAULT 0 NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.id_sequence_tracker OWNER TO postgres;

--
-- Name: id_sequence_tracker_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.id_sequence_tracker_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.id_sequence_tracker_id_seq OWNER TO postgres;

--
-- Name: id_sequence_tracker_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.id_sequence_tracker_id_seq OWNED BY public.id_sequence_tracker.id;


--
-- Name: monitor_alert_log; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.monitor_alert_log (
    id bigint NOT NULL,
    profile_code text NOT NULL,
    vm_id text NOT NULL,
    vm_label text NOT NULL,
    host text NOT NULL,
    severity text NOT NULL,
    event_type text NOT NULL,
    message text NOT NULL,
    available_percent numeric(6,2),
    threshold_percent numeric(6,2),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    created_by text DEFAULT 'system-monitor'::text NOT NULL,
    CONSTRAINT monitor_alert_log_severity_check CHECK ((severity = ANY (ARRAY['info'::text, 'warning'::text, 'critical'::text])))
);


ALTER TABLE public.monitor_alert_log OWNER TO postgres;

--
-- Name: monitor_alert_log_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.monitor_alert_log_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.monitor_alert_log_id_seq OWNER TO postgres;

--
-- Name: monitor_alert_log_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.monitor_alert_log_id_seq OWNED BY public.monitor_alert_log.id;


--
-- Name: monitor_service_edge_profile; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.monitor_service_edge_profile (
    profile_code text NOT NULL,
    edge_id text NOT NULL,
    source_node_id text NOT NULL,
    target_node_id text NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    sort_order integer DEFAULT 100 NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_by text DEFAULT 'system'::text NOT NULL
);


ALTER TABLE public.monitor_service_edge_profile OWNER TO postgres;

--
-- Name: monitor_service_target_profile; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.monitor_service_target_profile (
    profile_code text NOT NULL,
    node_id text NOT NULL,
    layer character varying(8) NOT NULL,
    group_name text NOT NULL,
    label text NOT NULL,
    check_type text NOT NULL,
    endpoint_url text,
    host text,
    port integer,
    is_active boolean DEFAULT true NOT NULL,
    sort_order integer DEFAULT 100 NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_by text DEFAULT 'system'::text NOT NULL,
    display_endpoint_url text,
    display_host text,
    display_port integer,
    CONSTRAINT monitor_service_target_profile_check_type_check CHECK ((check_type = ANY (ARRAY['http'::text, 'tcp'::text])))
);


ALTER TABLE public.monitor_service_target_profile OWNER TO postgres;

--
-- Name: monitor_vm_storage_state; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.monitor_vm_storage_state (
    profile_code text NOT NULL,
    vm_id text NOT NULL,
    last_status text NOT NULL,
    last_available_percent numeric(6,2),
    last_checked_at timestamp with time zone DEFAULT now() NOT NULL,
    last_alert_at timestamp with time zone,
    CONSTRAINT monitor_vm_storage_state_last_status_check CHECK ((last_status = ANY (ARRAY['healthy'::text, 'critical'::text, 'unknown'::text])))
);


ALTER TABLE public.monitor_vm_storage_state OWNER TO postgres;

--
-- Name: monitor_vm_storage_target_profile; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.monitor_vm_storage_target_profile (
    profile_code text NOT NULL,
    vm_id text NOT NULL,
    label text NOT NULL,
    mode text NOT NULL,
    host text NOT NULL,
    path text DEFAULT '/'::text NOT NULL,
    ssh_user text,
    ssh_port integer,
    is_active boolean DEFAULT true NOT NULL,
    sort_order integer DEFAULT 100 NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_by text DEFAULT 'system'::text NOT NULL,
    CONSTRAINT monitor_vm_storage_target_profile_mode_check CHECK ((mode = ANY (ARRAY['local'::text, 'ssh'::text])))
);


ALTER TABLE public.monitor_vm_storage_target_profile OWNER TO postgres;

--
-- Name: tenant_db_change_log; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.tenant_db_change_log (
    id character varying(100) DEFAULT public.gen_nano_id('tenant_db_change_log'::text) NOT NULL,
    tenant_code character varying(32) NOT NULL,
    version bigint NOT NULL,
    action text NOT NULL,
    changed_by text,
    changed_at timestamp with time zone DEFAULT now() NOT NULL,
    before_data jsonb,
    after_data jsonb
);


ALTER TABLE public.tenant_db_change_log OWNER TO postgres;

--
-- Name: tenant_db_connection; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.tenant_db_connection (
    id character varying(100) DEFAULT public.gen_nano_id('tenant_db_connection'::text) NOT NULL,
    tenant_id character varying(100) NOT NULL,
    company_code text NOT NULL,
    connection_name text DEFAULT 'primary'::text NOT NULL,
    db_host text NOT NULL,
    db_port integer DEFAULT 5432 NOT NULL,
    db_name text NOT NULL,
    db_user text NOT NULL,
    db_password text NOT NULL,
    db_schema text DEFAULT 'public'::text NOT NULL,
    ssl_mode public.db_ssl_mode_enum DEFAULT 'require'::public.db_ssl_mode_enum NOT NULL,
    tls_min_version public.tls_min_version_enum DEFAULT 'tlsv1_3'::public.tls_min_version_enum NOT NULL,
    tls_verify_server_cert boolean DEFAULT true NOT NULL,
    tls_server_name text,
    tls_ca_cert_pem text,
    version bigint DEFAULT 1 NOT NULL,
    connection_verified_at timestamp with time zone,
    is_active boolean DEFAULT true NOT NULL,
    is_deleted boolean DEFAULT false NOT NULL,
    created_by character varying(100),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_by character varying(100),
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    deleted_by character varying(100),
    deleted_at timestamp with time zone
);


ALTER TABLE public.tenant_db_connection OWNER TO postgres;

--
-- Name: tenant_db_endpoint; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.tenant_db_endpoint (
    db_host text NOT NULL,
    db_port integer DEFAULT 5432 NOT NULL,
    db_name text NOT NULL,
    db_user text NOT NULL,
    db_password text,
    credential_ref text DEFAULT 'inline_encrypted'::text NOT NULL,
    ssl_mode public.db_ssl_mode_enum DEFAULT 'require'::public.db_ssl_mode_enum NOT NULL,
    tls_min_version public.tls_min_version_enum DEFAULT 'tlsv1_3'::public.tls_min_version_enum NOT NULL,
    tls_verify_server_cert boolean DEFAULT true NOT NULL,
    tls_server_name text,
    ca_cert_ref text,
    tls_ca_cert_pem text,
    connect_timeout_ms integer DEFAULT 3000 NOT NULL,
    pool_min integer DEFAULT 1 NOT NULL,
    pool_max integer DEFAULT 20 NOT NULL,
    status public.tenant_db_endpoint_status_enum DEFAULT 'active'::public.tenant_db_endpoint_status_enum NOT NULL,
    version bigint DEFAULT 1 NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    created_by text,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_by text DEFAULT 'system'::text NOT NULL,
    deleted_at timestamp with time zone,
    is_deleted boolean DEFAULT false NOT NULL,
    tenant_id character varying(100),
    CONSTRAINT ck_tenant_db_endpoint_credential_ref_nonempty CHECK ((length(TRIM(BOTH FROM credential_ref)) > 0)),
    CONSTRAINT ck_tenant_db_endpoint_pool_bounds CHECK (((pool_min >= 0) AND (pool_max >= 1) AND (pool_max >= pool_min))),
    CONSTRAINT ck_tenant_db_endpoint_timeout_positive CHECK ((connect_timeout_ms > 0)),
    CONSTRAINT ck_tenant_db_endpoint_version_positive CHECK ((version >= 1))
);


ALTER TABLE public.tenant_db_endpoint OWNER TO postgres;

--
-- Name: tenant_db_provision; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.tenant_db_provision (
    id character varying(50) DEFAULT public.gen_nano_id('tenant_db_provision'::text) NOT NULL,
    tenant_id character varying(50) NOT NULL,
    company_code text NOT NULL,
    db_name text NOT NULL,
    db_host text,
    provision_method public.provision_method_enum DEFAULT 'automated'::public.provision_method_enum NOT NULL,
    status public.tenant_provision_status_enum DEFAULT 'pending'::public.tenant_provision_status_enum NOT NULL,
    init_sql_version text,
    init_sql_checksum text,
    started_at timestamp with time zone,
    completed_at timestamp with time zone,
    failed_at timestamp with time zone,
    failure_reason text,
    executed_by text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    deleted_at timestamp with time zone,
    created_by character varying(100),
    updated_by character varying(100),
    deleted_by character varying(100),
    is_deleted boolean DEFAULT false NOT NULL
);


ALTER TABLE public.tenant_db_provision OWNER TO postgres;

--
-- Name: tenant_schema_migration; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.tenant_schema_migration (
    id character varying(100) DEFAULT public.gen_nano_id('tenant_schema_migration'::text) NOT NULL,
    tenant_id character varying(100) NOT NULL,
    company_code text NOT NULL,
    migration_name text NOT NULL,
    migration_file text,
    status public.tenant_schema_migration_status_enum DEFAULT 'applied'::public.tenant_schema_migration_status_enum NOT NULL,
    applied_at timestamp with time zone DEFAULT now() NOT NULL,
    notes text,
    applied_by character varying(100),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    deleted_at timestamp with time zone,
    created_by character varying(100),
    updated_by character varying(100),
    deleted_by character varying(100),
    is_deleted boolean DEFAULT false NOT NULL
);


ALTER TABLE public.tenant_schema_migration OWNER TO postgres;

--
-- Name: tenant_user_approval_request; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.tenant_user_approval_request (
    id character varying(100) DEFAULT public.gen_nano_id('tenant_user_approval_request'::text) NOT NULL,
    tenant_id character varying(100),
    company_code text NOT NULL,
    tenant_user_id text NOT NULL,
    requested_by character varying(100) NOT NULL,
    reviewed_by character varying(100),
    payload jsonb NOT NULL,
    status public.tenant_user_approval_status_enum DEFAULT 'pending'::public.tenant_user_approval_status_enum NOT NULL,
    reviewed_at timestamp with time zone,
    review_comment text,
    created_by character varying(100),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_by character varying(100),
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    deleted_by character varying(100),
    deleted_at timestamp with time zone,
    is_deleted boolean DEFAULT false NOT NULL
);


ALTER TABLE public.tenant_user_approval_request OWNER TO postgres;

--
-- Name: id_sequence_tracker id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.id_sequence_tracker ALTER COLUMN id SET DEFAULT nextval('public.id_sequence_tracker_id_seq'::regclass);


--
-- Name: monitor_alert_log id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.monitor_alert_log ALTER COLUMN id SET DEFAULT nextval('public.monitor_alert_log_id_seq'::regclass);


--
-- Data for Name: central_audit_logs; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.central_audit_logs (id, tenant_id, event_type, summary, event_time, metadata, created_at, created_by, is_deleted) FROM stdin;
central_audit_logs_20260316_00001	\N	INSERT	INSERT on central_user (id=central_user_20260316_00001)	2026-03-16 11:33:34.783415+00	{"new": {"id": "central_user_20260316_00001", "role": "superadmin", "email": "system@internal.local", "notes": null, "status": "active", "login_id": null, "username": "system", "full_name": null, "locked_at": null, "tenant_id": null, "created_at": "2026-03-16T11:33:34.783415+00:00", "created_by": null, "deleted_at": null, "deleted_by": null, "is_deleted": false, "updated_at": "2026-03-16T11:33:34.783415+00:00", "updated_by": null, "mfa_enabled": false, "company_code": "GLOBAL", "display_name": "System Automation", "phone_number": null, "failed_attempts": 0, "administrative_privileges": null}, "old": null, "table": "central_user", "recordId": "central_user_20260316_00001", "operation": "INSERT"}	2026-03-16 11:33:34.783415+00	system	f
central_audit_logs_20260316_00002	\N	INSERT	INSERT on central_user (id=central_user_20260316_00002)	2026-03-16 11:33:34.783415+00	{"new": {"id": "central_user_20260316_00002", "role": "superadmin", "email": "root@hq.local", "notes": null, "status": "active", "login_id": null, "username": "hq_root", "full_name": null, "locked_at": null, "tenant_id": null, "created_at": "2026-03-16T11:33:34.783415+00:00", "created_by": null, "deleted_at": null, "deleted_by": null, "is_deleted": false, "updated_at": "2026-03-16T11:33:34.783415+00:00", "updated_by": null, "mfa_enabled": false, "company_code": "GLOBAL", "display_name": "HQ Root Admin", "phone_number": null, "failed_attempts": 0, "administrative_privileges": null}, "old": null, "table": "central_user", "recordId": "central_user_20260316_00002", "operation": "INSERT"}	2026-03-16 11:33:34.783415+00	system	f
central_audit_logs_20260316_00003	\N	UPDATE	UPDATE on central_user (id=central_user_20260316_00002)	2026-03-16 11:33:34.783415+00	{"new": {"id": "central_user_20260316_00002", "role": "superadmin", "email": "root@hq.local", "notes": null, "status": "active", "login_id": "login_20260316_00001", "username": "hq_root", "full_name": null, "locked_at": null, "tenant_id": null, "created_at": "2026-03-16T11:33:34.783415+00:00", "created_by": null, "deleted_at": null, "deleted_by": null, "is_deleted": false, "updated_at": "2026-03-16T11:33:34.783415+00:00", "updated_by": null, "mfa_enabled": false, "company_code": "GLOBAL", "display_name": "HQ Root Admin", "phone_number": null, "failed_attempts": 0, "administrative_privileges": null}, "old": {"id": "central_user_20260316_00002", "role": "superadmin", "email": "root@hq.local", "notes": null, "status": "active", "login_id": null, "username": "hq_root", "full_name": null, "locked_at": null, "tenant_id": null, "created_at": "2026-03-16T11:33:34.783415+00:00", "created_by": null, "deleted_at": null, "deleted_by": null, "is_deleted": false, "updated_at": "2026-03-16T11:33:34.783415+00:00", "updated_by": null, "mfa_enabled": false, "company_code": "GLOBAL", "display_name": "HQ Root Admin", "phone_number": null, "failed_attempts": 0, "administrative_privileges": null}, "table": "central_user", "recordId": "central_user_20260316_00002", "operation": "UPDATE"}	2026-03-16 11:33:34.783415+00	system	f
central_audit_logs_20260316_00004	\N	INSERT	INSERT on central_user (id=central_user_20260316_00003)	2026-03-16 11:33:34.783415+00	{"new": {"id": "central_user_20260316_00003", "role": "superadmin", "email": "admin@hq.local", "notes": null, "status": "active", "login_id": null, "username": "hq_admin", "full_name": null, "locked_at": null, "tenant_id": null, "created_at": "2026-03-16T11:33:34.783415+00:00", "created_by": null, "deleted_at": null, "deleted_by": null, "is_deleted": false, "updated_at": "2026-03-16T11:33:34.783415+00:00", "updated_by": null, "mfa_enabled": false, "company_code": "GLOBAL", "display_name": "HQ Admin", "phone_number": null, "failed_attempts": 0, "administrative_privileges": null}, "old": null, "table": "central_user", "recordId": "central_user_20260316_00003", "operation": "INSERT"}	2026-03-16 11:33:34.783415+00	system	f
central_audit_logs_20260316_00005	\N	UPDATE	UPDATE on central_user (id=central_user_20260316_00003)	2026-03-16 11:33:34.783415+00	{"new": {"id": "central_user_20260316_00003", "role": "superadmin", "email": "admin@hq.local", "notes": null, "status": "active", "login_id": "login_20260316_00002", "username": "hq_admin", "full_name": null, "locked_at": null, "tenant_id": null, "created_at": "2026-03-16T11:33:34.783415+00:00", "created_by": null, "deleted_at": null, "deleted_by": null, "is_deleted": false, "updated_at": "2026-03-16T11:33:34.783415+00:00", "updated_by": null, "mfa_enabled": false, "company_code": "GLOBAL", "display_name": "HQ Admin", "phone_number": null, "failed_attempts": 0, "administrative_privileges": null}, "old": {"id": "central_user_20260316_00003", "role": "superadmin", "email": "admin@hq.local", "notes": null, "status": "active", "login_id": null, "username": "hq_admin", "full_name": null, "locked_at": null, "tenant_id": null, "created_at": "2026-03-16T11:33:34.783415+00:00", "created_by": null, "deleted_at": null, "deleted_by": null, "is_deleted": false, "updated_at": "2026-03-16T11:33:34.783415+00:00", "updated_by": null, "mfa_enabled": false, "company_code": "GLOBAL", "display_name": "HQ Admin", "phone_number": null, "failed_attempts": 0, "administrative_privileges": null}, "table": "central_user", "recordId": "central_user_20260316_00003", "operation": "UPDATE"}	2026-03-16 11:33:34.783415+00	system	f
central_audit_logs_20260316_00006	\N	UPDATE	UPDATE on central_user (id=central_user_20260316_00003)	2026-03-16 11:33:34.783415+00	{"new": {"id": "central_user_20260316_00003", "role": "superadmin", "email": "admin@hq.local", "notes": null, "status": "active", "login_id": "login_20260316_00003", "username": "hq_admin", "full_name": null, "locked_at": null, "tenant_id": null, "created_at": "2026-03-16T11:33:34.783415+00:00", "created_by": null, "deleted_at": null, "deleted_by": null, "is_deleted": false, "updated_at": "2026-03-16T11:33:34.783415+00:00", "updated_by": null, "mfa_enabled": false, "company_code": "GLOBAL", "display_name": "HQ Admin", "phone_number": null, "failed_attempts": 0, "administrative_privileges": null}, "old": {"id": "central_user_20260316_00003", "role": "superadmin", "email": "admin@hq.local", "notes": null, "status": "active", "login_id": "login_20260316_00002", "username": "hq_admin", "full_name": null, "locked_at": null, "tenant_id": null, "created_at": "2026-03-16T11:33:34.783415+00:00", "created_by": null, "deleted_at": null, "deleted_by": null, "is_deleted": false, "updated_at": "2026-03-16T11:33:34.783415+00:00", "updated_by": null, "mfa_enabled": false, "company_code": "GLOBAL", "display_name": "HQ Admin", "phone_number": null, "failed_attempts": 0, "administrative_privileges": null}, "table": "central_user", "recordId": "central_user_20260316_00003", "operation": "UPDATE"}	2026-03-16 11:33:34.783415+00	system	f
central_audit_logs_20260318_00007	tenant_registry_20260318_00001	INSERT	INSERT on tenant_db_provision (id=tenant_db_provision_20260318_00001)	2026-03-18 08:54:54.260405+00	{"new": {"id": "tenant_db_provision_20260318_00001", "status": "ready", "db_host": "host.docker.internal", "db_name": "tenant_00002", "failed_at": null, "tenant_id": "tenant_registry_20260318_00001", "created_at": "2026-03-18T08:54:54.252+00:00", "created_by": "central_user_20260316_00003", "deleted_at": null, "deleted_by": null, "is_deleted": false, "started_at": "2026-03-18T08:54:54.24+00:00", "updated_at": "2026-03-18T08:54:54.252+00:00", "updated_by": "central_user_20260316_00003", "executed_by": "central_user_20260316_00003", "company_code": "GDC", "completed_at": "2026-03-18T08:54:54.24+00:00", "failure_reason": null, "init_sql_version": null, "provision_method": "automated", "init_sql_checksum": null}, "old": null, "table": "tenant_db_provision", "recordId": "tenant_db_provision_20260318_00001", "operation": "INSERT"}	2026-03-18 08:54:54.260405+00	central_user_20260316_00003	f
central_audit_logs_20260318_00001	tenant_registry_20260316_00001	LOGIN_SUCCESS	LOGIN_SUCCESS | company=ADMIN | account=admin@hq.local	2026-03-18 08:51:59.486+00	{"action": "LOGIN_SUCCESS", "details": {"mq": {"queue": "q.audit.login", "dlqQueue": "q.audit.login.dlq", "exchange": "lims.topic", "retryCount": 0, "routingKey": "auth.login.success", "deliveryTag": 1}, "payload": {"user": {"id": "login_20260316_00002", "email": "admin@hq.local", "accountType": "central_admin", "companyCode": "ADMIN"}, "event": "LOGIN_SUCCESS", "context": {"ipAddress": "::ffff:172.20.0.9", "userAgent": "node"}, "metadata": {"service": "login-service", "timestamp": "2026-03-18T08:51:59.486Z"}}, "envelope": {"payload": {"user": {"id": "login_20260316_00002", "email": "admin@hq.local", "accountType": "central_admin", "companyCode": "ADMIN"}, "event": "LOGIN_SUCCESS", "context": {"ipAddress": "::ffff:172.20.0.9", "userAgent": "node"}, "metadata": {"service": "login-service", "timestamp": "2026-03-18T08:51:59.486Z"}}, "exchange": "lims.topic", "timestamp": "2026-03-18T08:51:59.488Z", "routingKey": "auth.login.success"}}, "entityId": "login_20260316_00002", "recordId": "login_20260316_00002", "tableName": "login", "entityType": "auth_login", "workflowType": "authentication"}	2026-03-18 08:51:59.879+00	system-monitor-backend	f
central_audit_logs_20260318_00002	\N	INSERT	INSERT on tenant_user_approval_request (id=tenant_user_approval_request_20260318_00001)	2026-03-18 08:54:12.070337+00	{"new": {"id": "tenant_user_approval_request_20260318_00001", "status": "pending", "payload": {"website": "https://www.glodacert.co", "tenantSeq": 2, "companyCode": "GDC", "requestedAt": "2026-03-18T08:54:12.069Z", "contactEmail": "cora.kwok@gmail.com", "coreServices": {"projectManagementSystem": true, "basicWorkflowManagementSystem": true}, "companyNameEn": "The One Testing Technology Co., Ltd.", "companyNameZh": "可達世", "countryRegion": "TW", "contactPosition": "General Manager", "telephoneNumber": "+8860978078383", "registrationPlan": "enterprise", "registrationType": "tenant_onboarding", "contactPersonName": "Cora Kwok", "preferredLanguage": "en", "primaryDomainName": "glodacert.co", "registeredAddress": "9F, No. 21 Zhongxiao 3rd Road", "additionalServices": {"sampleManagementSystem": true, "documentManagementSystem": true, "equipmentManagementSystem": false, "testSuiteManagementSystem": false, "customizeWorkflowManagementSystem": false}, "subscriptionPeriod": "5", "databaseHostingType": "service-provider", "businessAccountNumber": "90038978", "databaseConnectionDetails": {"host": "host.docker.internal", "port": 5444, "dbName": "tenant_00002", "pgVersion": "16", "tenantSeq": 2, "databaseName": "tenant_00002", "validationStatus": {"portAvailable": true, "hostAccessible": true, "databaseNameAvailable": true}, "connectionVerified": true}, "numberOfAuthorizedAccounts": 100}, "tenant_id": null, "created_at": "2026-03-18T08:54:12.070337+00:00", "created_by": null, "deleted_at": null, "deleted_by": null, "is_deleted": false, "updated_at": "2026-03-18T08:54:12.070337+00:00", "updated_by": null, "reviewed_at": null, "reviewed_by": null, "company_code": "GDC", "requested_by": "central_user_20260316_00001", "review_comment": null, "tenant_user_id": "registration-gdc-1773824052069"}, "old": null, "table": "tenant_user_approval_request", "recordId": "tenant_user_approval_request_20260318_00001", "operation": "INSERT"}	2026-03-18 08:54:12.070337+00	system	f
central_audit_logs_20260318_00003	tenant_registry_20260318_00001	UPDATE	UPDATE on tenant_user_approval_request (id=tenant_user_approval_request_20260318_00001)	2026-03-18 08:54:30.302501+00	{"new": {"id": "tenant_user_approval_request_20260318_00001", "status": "pending", "payload": {"website": "https://www.glodacert.co", "tenantSeq": 2, "companyCode": "GDC", "requestedAt": "2026-03-18T08:54:12.069Z", "contactEmail": "cora.kwok@gmail.com", "coreServices": {"projectManagementSystem": true, "basicWorkflowManagementSystem": true}, "companyNameEn": "The One Testing Technology Co., Ltd.", "companyNameZh": "可達世", "countryRegion": "TW", "contactPosition": "General Manager", "telephoneNumber": "+8860978078383", "registrationPlan": "enterprise", "registrationType": "tenant_onboarding", "contactPersonName": "Cora Kwok", "preferredLanguage": "en", "primaryDomainName": "glodacert.co", "registeredAddress": "9F, No. 21 Zhongxiao 3rd Road", "additionalServices": {"sampleManagementSystem": true, "documentManagementSystem": true, "equipmentManagementSystem": false, "testSuiteManagementSystem": false, "customizeWorkflowManagementSystem": false}, "subscriptionPeriod": "5", "databaseHostingType": "service-provider", "businessAccountNumber": "90038978", "databaseConnectionDetails": {"host": "host.docker.internal", "port": 5444, "dbName": "tenant_00002", "pgVersion": "16", "tenantSeq": 2, "databaseName": "tenant_00002", "validationStatus": {"portAvailable": true, "hostAccessible": true, "databaseNameAvailable": true}, "connectionVerified": true}, "numberOfAuthorizedAccounts": 100}, "tenant_id": "tenant_registry_20260318_00001", "created_at": "2026-03-18T08:54:12.070337+00:00", "created_by": null, "deleted_at": null, "deleted_by": null, "is_deleted": false, "updated_at": "2026-03-18T08:54:12.070337+00:00", "updated_by": null, "reviewed_at": null, "reviewed_by": null, "company_code": "GDC", "requested_by": "central_user_20260316_00001", "review_comment": null, "tenant_user_id": "registration-gdc-1773824052069"}, "old": {"id": "tenant_user_approval_request_20260318_00001", "status": "pending", "payload": {"website": "https://www.glodacert.co", "tenantSeq": 2, "companyCode": "GDC", "requestedAt": "2026-03-18T08:54:12.069Z", "contactEmail": "cora.kwok@gmail.com", "coreServices": {"projectManagementSystem": true, "basicWorkflowManagementSystem": true}, "companyNameEn": "The One Testing Technology Co., Ltd.", "companyNameZh": "可達世", "countryRegion": "TW", "contactPosition": "General Manager", "telephoneNumber": "+8860978078383", "registrationPlan": "enterprise", "registrationType": "tenant_onboarding", "contactPersonName": "Cora Kwok", "preferredLanguage": "en", "primaryDomainName": "glodacert.co", "registeredAddress": "9F, No. 21 Zhongxiao 3rd Road", "additionalServices": {"sampleManagementSystem": true, "documentManagementSystem": true, "equipmentManagementSystem": false, "testSuiteManagementSystem": false, "customizeWorkflowManagementSystem": false}, "subscriptionPeriod": "5", "databaseHostingType": "service-provider", "businessAccountNumber": "90038978", "databaseConnectionDetails": {"host": "host.docker.internal", "port": 5444, "dbName": "tenant_00002", "pgVersion": "16", "tenantSeq": 2, "databaseName": "tenant_00002", "validationStatus": {"portAvailable": true, "hostAccessible": true, "databaseNameAvailable": true}, "connectionVerified": true}, "numberOfAuthorizedAccounts": 100}, "tenant_id": null, "created_at": "2026-03-18T08:54:12.070337+00:00", "created_by": null, "deleted_at": null, "deleted_by": null, "is_deleted": false, "updated_at": "2026-03-18T08:54:12.070337+00:00", "updated_by": null, "reviewed_at": null, "reviewed_by": null, "company_code": "GDC", "requested_by": "central_user_20260316_00001", "review_comment": null, "tenant_user_id": "registration-gdc-1773824052069"}, "table": "tenant_user_approval_request", "recordId": "tenant_user_approval_request_20260318_00001", "operation": "UPDATE"}	2026-03-18 08:54:30.302501+00	system	f
central_audit_logs_20260318_00004	tenant_registry_20260318_00001	INSERT	INSERT on central_user (id=central_user_20260318_00001)	2026-03-18 08:54:30.538963+00	{"new": {"id": "central_user_20260318_00001", "role": "tenant_admin", "email": "cora.kwok@gmail.com", "notes": null, "status": "active", "login_id": "login_20260318_00001", "username": "cora.kwok_gdc", "full_name": "Cora Kwok", "locked_at": null, "tenant_id": "tenant_registry_20260318_00001", "created_at": "2026-03-18T08:54:30.538+00:00", "created_by": "central_user_20260316_00003", "deleted_at": null, "deleted_by": null, "is_deleted": false, "updated_at": "2026-03-18T08:54:30.538+00:00", "updated_by": null, "mfa_enabled": false, "company_code": "GDC", "display_name": "Cora Kwok", "phone_number": "+8860978078383", "failed_attempts": 0, "administrative_privileges": null}, "old": null, "table": "central_user", "recordId": "central_user_20260318_00001", "operation": "INSERT"}	2026-03-18 08:54:30.538963+00	central_user_20260316_00003	f
central_audit_logs_20260318_00005	tenant_registry_20260318_00001	UPDATE	UPDATE on tenant_registry	2026-03-18 08:54:53.66738+00	{"new": {"id": "tenant_registry_20260318_00001", "plan": "enterprise", "status": "active", "db_host": "host.docker.internal", "db_name": "tenant_00002", "db_user": "u_tenant_00002", "created_at": "2026-03-18T08:54:30.26612+00:00", "created_by": "central_user_20260316_00003", "deleted_at": null, "deleted_by": null, "is_deleted": false, "pg_version": "16", "tenant_seq": 2, "updated_at": "2026-03-18T08:54:53.666+00:00", "updated_by": null, "db_password": "postgres", "company_code": "GDC", "db_ownership": "provider", "max_accounts": 100, "contact_email": "cora.kwok@gmail.com", "country_region": "TW", "primary_domain": "glodacert.co", "provisioned_at": "2026-03-18T08:54:30.26612+00:00", "company_website": "https://www.glodacert.co", "db_architecture": "standard", "enabled_modules": {"sampleManagementSystem": true, "projectManagementSystem": true, "documentManagementSystem": true, "equipmentManagementSystem": false, "testSuiteManagementSystem": false, "basicWorkflowManagementSystem": true, "customizeWorkflowManagementSystem": false}, "contact_position": "General Manager", "last_notified_at": null, "storage_quota_gb": 100, "last_health_check": null, "company_legal_name": "The One Testing Technology Co., Ltd.", "company_local_name": "可達世", "registered_address": "9F, No. 21 Zhongxiao 3rd Road", "subscription_years": 5, "contact_person_name": "Cora Kwok", "contact_phone_number": "+8860978078383", "connection_verified_at": "2026-03-18T08:54:53.654+00:00", "business_account_number": "90038978"}, "old": {"id": "tenant_registry_20260318_00001", "plan": "enterprise", "status": "active", "db_host": "host.docker.internal", "db_name": "tenant_00002", "db_user": "", "created_at": "2026-03-18T08:54:30.26612+00:00", "created_by": "central_user_20260316_00003", "deleted_at": null, "deleted_by": null, "is_deleted": false, "pg_version": "16", "tenant_seq": 2, "updated_at": "2026-03-18T08:54:30.26612+00:00", "updated_by": null, "db_password": "", "company_code": "GDC", "db_ownership": "provider", "max_accounts": 100, "contact_email": "cora.kwok@gmail.com", "country_region": "TW", "primary_domain": "glodacert.co", "provisioned_at": "2026-03-18T08:54:30.26612+00:00", "company_website": "https://www.glodacert.co", "db_architecture": "standard", "enabled_modules": {"sampleManagementSystem": true, "projectManagementSystem": true, "documentManagementSystem": true, "equipmentManagementSystem": false, "testSuiteManagementSystem": false, "basicWorkflowManagementSystem": true, "customizeWorkflowManagementSystem": false}, "contact_position": "General Manager", "last_notified_at": null, "storage_quota_gb": 100, "last_health_check": null, "company_legal_name": "The One Testing Technology Co., Ltd.", "company_local_name": "可達世", "registered_address": "9F, No. 21 Zhongxiao 3rd Road", "subscription_years": 5, "contact_person_name": "Cora Kwok", "contact_phone_number": "+8860978078383", "connection_verified_at": null, "business_account_number": "90038978"}, "table": "tenant_registry", "operation": "UPDATE"}	2026-03-18 08:54:53.66738+00	\N	f
central_audit_logs_20260318_00006	tenant_registry_20260318_00001	INSERT	INSERT on tenant_license (id=tenant_license_20260318_00001)	2026-03-18 08:54:54.212569+00	{"new": {"id": "tenant_license_20260318_00001", "status": "active", "modules": {"core": {"projectManagementSystem": true, "basicWorkflowManagementSystem": true}, "additional": {"sampleManagementSystem": true, "documentManagementSystem": true, "equipmentManagementSystem": false, "testSuiteManagementSystem": false, "customizeWorkflowManagementSystem": false}}, "issued_at": "2026-03-18T08:54:54.177+00:00", "max_users": 100, "tenant_id": "tenant_registry_20260318_00001", "created_at": "2026-03-18T08:54:54.212569+00:00", "created_by": "central_user_20260316_00003", "deleted_at": null, "deleted_by": null, "expires_at": "2031-03-18T08:54:54.177+00:00", "is_deleted": false, "updated_at": "2026-03-18T08:54:54.212569+00:00", "updated_by": "central_user_20260316_00003"}, "old": null, "table": "tenant_license", "recordId": "tenant_license_20260318_00001", "operation": "INSERT"}	2026-03-18 08:54:54.212569+00	central_user_20260316_00003	f
central_audit_logs_20260318_00008	tenant_registry_20260318_00001	UPDATE	UPDATE on tenant_user_approval_request (id=tenant_user_approval_request_20260318_00001)	2026-03-18 08:54:54.285722+00	{"new": {"id": "tenant_user_approval_request_20260318_00001", "status": "approved", "payload": {"website": "https://www.glodacert.co", "tenantSeq": 2, "companyCode": "GDC", "requestedAt": "2026-03-18T08:54:12.069Z", "contactEmail": "cora.kwok@gmail.com", "coreServices": {"projectManagementSystem": true, "basicWorkflowManagementSystem": true}, "companyNameEn": "The One Testing Technology Co., Ltd.", "companyNameZh": "可達世", "countryRegion": "TW", "contactPosition": "General Manager", "telephoneNumber": "+8860978078383", "registrationPlan": "enterprise", "registrationType": "tenant_onboarding", "contactPersonName": "Cora Kwok", "preferredLanguage": "en", "primaryDomainName": "glodacert.co", "registeredAddress": "9F, No. 21 Zhongxiao 3rd Road", "additionalServices": {"sampleManagementSystem": true, "documentManagementSystem": true, "equipmentManagementSystem": false, "testSuiteManagementSystem": false, "customizeWorkflowManagementSystem": false}, "subscriptionPeriod": "5", "databaseHostingType": "service-provider", "businessAccountNumber": "90038978", "databaseConnectionDetails": {"host": "host.docker.internal", "port": 5444, "dbName": "tenant_00002", "pgVersion": "16", "tenantSeq": 2, "databaseName": "tenant_00002", "validationStatus": {"portAvailable": true, "hostAccessible": true, "databaseNameAvailable": true}, "connectionVerified": true}, "numberOfAuthorizedAccounts": 100}, "tenant_id": "tenant_registry_20260318_00001", "created_at": "2026-03-18T08:54:12.070337+00:00", "created_by": null, "deleted_at": null, "deleted_by": null, "is_deleted": false, "updated_at": "2026-03-18T08:54:12.070337+00:00", "updated_by": null, "reviewed_at": "2026-03-18T08:54:54.284+00:00", "reviewed_by": "central_user_20260316_00003", "company_code": "GDC", "requested_by": "central_user_20260316_00001", "review_comment": "Self-approved by central admin", "tenant_user_id": "registration-gdc-1773824052069"}, "old": {"id": "tenant_user_approval_request_20260318_00001", "status": "pending", "payload": {"website": "https://www.glodacert.co", "tenantSeq": 2, "companyCode": "GDC", "requestedAt": "2026-03-18T08:54:12.069Z", "contactEmail": "cora.kwok@gmail.com", "coreServices": {"projectManagementSystem": true, "basicWorkflowManagementSystem": true}, "companyNameEn": "The One Testing Technology Co., Ltd.", "companyNameZh": "可達世", "countryRegion": "TW", "contactPosition": "General Manager", "telephoneNumber": "+8860978078383", "registrationPlan": "enterprise", "registrationType": "tenant_onboarding", "contactPersonName": "Cora Kwok", "preferredLanguage": "en", "primaryDomainName": "glodacert.co", "registeredAddress": "9F, No. 21 Zhongxiao 3rd Road", "additionalServices": {"sampleManagementSystem": true, "documentManagementSystem": true, "equipmentManagementSystem": false, "testSuiteManagementSystem": false, "customizeWorkflowManagementSystem": false}, "subscriptionPeriod": "5", "databaseHostingType": "service-provider", "businessAccountNumber": "90038978", "databaseConnectionDetails": {"host": "host.docker.internal", "port": 5444, "dbName": "tenant_00002", "pgVersion": "16", "tenantSeq": 2, "databaseName": "tenant_00002", "validationStatus": {"portAvailable": true, "hostAccessible": true, "databaseNameAvailable": true}, "connectionVerified": true}, "numberOfAuthorizedAccounts": 100}, "tenant_id": "tenant_registry_20260318_00001", "created_at": "2026-03-18T08:54:12.070337+00:00", "created_by": null, "deleted_at": null, "deleted_by": null, "is_deleted": false, "updated_at": "2026-03-18T08:54:12.070337+00:00", "updated_by": null, "reviewed_at": null, "reviewed_by": null, "company_code": "GDC", "requested_by": "central_user_20260316_00001", "review_comment": null, "tenant_user_id": "registration-gdc-1773824052069"}, "table": "tenant_user_approval_request", "recordId": "tenant_user_approval_request_20260318_00001", "operation": "UPDATE"}	2026-03-18 08:54:54.285722+00	system	f
\.


--
-- Data for Name: central_login_history; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.central_login_history (id, login_id, attempted_company_code, attempted_account, ip_address, central_user_id, user_agent, login_at, success, failure_reason, created_by, created_at) FROM stdin;
central_login_history_20260316_00001	login_20260316_00002	ADMIN	admin@hq.local	::ffff:172.20.0.9	\N	node	2026-03-16 11:41:17.260721+00	t	\N	\N	2026-03-16 11:41:17.260721+00
central_login_history_20260316_00002	login_20260316_00002	ADMIN	admin@hq.local	::ffff:172.20.0.9	\N	node	2026-03-16 11:44:15.115298+00	t	\N	\N	2026-03-16 11:44:15.115298+00
central_login_history_20260316_00003	login_20260316_00002	ADMIN	admin@hq.local	::ffff:172.20.0.9	\N	node	2026-03-16 11:44:39.43504+00	t	\N	\N	2026-03-16 11:44:39.43504+00
central_login_history_20260316_00004	login_20260316_00002	ADMIN	admin@hq.local	::ffff:172.20.0.9	\N	node	2026-03-16 11:45:42.007543+00	t	\N	\N	2026-03-16 11:45:42.007543+00
central_login_history_20260316_00005	login_20260316_00002	ADMIN	admin@hq.local	::ffff:172.20.0.9	\N	node	2026-03-16 11:47:13.588099+00	t	\N	\N	2026-03-16 11:47:13.588099+00
central_login_history_20260316_00006	login_20260316_00002	ADMIN	admin@hq.local	::ffff:172.20.0.9	\N	node	2026-03-16 12:05:51.005734+00	t	\N	\N	2026-03-16 12:05:51.005734+00
central_login_history_20260316_00007	login_20260316_00002	ADMIN	admin@hq.local	::ffff:127.0.0.1	\N	node	2026-03-16 12:15:06.826706+00	t	\N	\N	2026-03-16 12:15:06.826706+00
central_login_history_20260317_00001	login_20260316_00002	ADMIN	admin@hq.local	::ffff:172.20.0.9	\N	node	2026-03-17 03:14:38.597121+00	t	\N	\N	2026-03-17 03:14:38.597121+00
central_login_history_20260317_00002	login_20260316_00002	ADMIN	admin@hq.local	::ffff:172.20.0.9	\N	node	2026-03-17 05:36:38.625667+00	t	\N	\N	2026-03-17 05:36:38.625667+00
central_login_history_20260317_00003	login_20260316_00002	ADMIN	admin@hq.local	::ffff:172.20.0.1	\N	node	2026-03-17 06:03:38.182899+00	t	\N	\N	2026-03-17 06:03:38.182899+00
central_login_history_20260317_00004	\N	HQ	admin@hq.local	::ffff:172.20.0.9	\N	node	2026-03-17 07:23:54.171199+00	f	INVALID_CREDENTIAL_LOGIN_NOT_FOUND	\N	2026-03-17 07:23:54.171199+00
central_login_history_20260317_00005	login_20260316_00002	ADMIN	admin@hq.local	::ffff:172.20.0.9	\N	node	2026-03-17 07:24:11.675212+00	t	\N	\N	2026-03-17 07:24:11.675212+00
central_login_history_20260318_00001	login_20260316_00002	ADMIN	admin@hq.local	::ffff:172.20.0.9	\N	node	2026-03-18 08:51:59.369186+00	t	\N	\N	2026-03-18 08:51:59.369186+00
\.


--
-- Data for Name: central_user; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.central_user (id, login_id, username, company_code, email, display_name, full_name, phone_number, tenant_id, mfa_enabled, role, failed_attempts, locked_at, status, administrative_privileges, notes, created_at, updated_at, deleted_at, created_by, updated_by, deleted_by, is_deleted) FROM stdin;
central_user_20260316_00001	\N	system	GLOBAL	system@internal.local	System Automation	\N	\N	\N	f	superadmin	0	\N	active	\N	\N	2026-03-16 11:33:34.783415+00	2026-03-16 11:33:34.783415+00	\N	\N	\N	\N	f
central_user_20260316_00002	login_20260316_00001	hq_root	GLOBAL	root@hq.local	HQ Root Admin	\N	\N	\N	f	superadmin	0	\N	active	\N	\N	2026-03-16 11:33:34.783415+00	2026-03-16 11:33:34.783415+00	\N	\N	\N	\N	f
central_user_20260316_00003	login_20260316_00003	hq_admin	GLOBAL	admin@hq.local	HQ Admin	\N	\N	\N	f	superadmin	0	\N	active	\N	\N	2026-03-16 11:33:34.783415+00	2026-03-16 11:33:34.783415+00	\N	\N	\N	\N	f
central_user_20260318_00001	login_20260318_00001	cora.kwok_gdc	GDC	cora.kwok@gmail.com	Cora Kwok	Cora Kwok	+8860978078383	tenant_registry_20260318_00001	f	tenant_admin	0	\N	active	\N	\N	2026-03-18 08:54:30.538+00	2026-03-18 08:54:30.538+00	\N	central_user_20260316_00003	\N	\N	f
\.


--
-- Data for Name: id_sequence_tracker; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.id_sequence_tracker (id, table_name, current_seq, created_at, updated_at) FROM stdin;
7	tenant_db_connection	1	2026-03-16 11:33:34.843387+00	2026-03-16 11:33:34.843387+00
9	central_login_history	1	2026-03-16 11:41:17.229922+00	2026-03-18 08:51:59.314534+00
1	tenant	2	2026-03-16 11:33:34.215383+00	2026-03-18 08:54:11.948128+00
10	tenant_user_approval_request	1	2026-03-18 08:54:12.070337+00	2026-03-18 08:54:12.070337+00
5	tenant_registry	1	2026-03-16 11:33:34.843387+00	2026-03-18 08:54:30.26612+00
4	login	1	2026-03-16 11:33:34.783415+00	2026-03-18 08:54:30.392288+00
2	central_user	1	2026-03-16 11:33:34.783415+00	2026-03-18 08:54:30.538963+00
12	tenant_license	1	2026-03-18 08:54:54.212569+00	2026-03-18 08:54:54.212569+00
13	tenant_db_provision	1	2026-03-18 08:54:54.260405+00	2026-03-18 08:54:54.260405+00
3	central_audit_logs	8	2026-03-16 11:33:34.783415+00	2026-03-18 08:54:54.285722+00
14	mfa_token	1	2026-03-18 08:54:54.364395+00	2026-03-18 08:54:54.364395+00
11	tenant_schema_migration	2	2026-03-18 08:54:53.69099+00	2026-03-18 11:00:30.312001+00
8	tenant_db_change_log	1	2026-03-16 11:33:34.843387+00	2026-03-20 03:52:30.206091+00
\.


--
-- Data for Name: login; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.login (id, company_code, account_type, email, password_hash, status, mfa_skip, mfa_skip_reason, mfa_method, last_login_at, failed_attempts, locked_at, created_by, created_at) FROM stdin;
login_20260316_00001	ADMIN	central_admin	root@hq.local	$2a$06$SsKVWGZWyKGI3QoSGqOLCeCNE/yQg2yhkbbSx5dK.IC9xmkhqLYOu	active	t	\N	email	\N	0	\N	\N	2026-03-16 11:33:34.783415+00
login_20260316_00003	ADMIN	central_admin	corakwok.theonelab@gmail.com	$2a$06$3Ivk1tVIzKEifop/enKmfOBjjBU9VWmqU1gUvPsdifb59LGuqDgPS	active	f	\N	email	\N	0	\N	\N	2026-03-16 11:33:34.783415+00
login_20260316_00002	ADMIN	central_admin	admin@hq.local	$2a$06$NTCIWfiJli751xKcokknru0UbPr0ysMDr4uilrQRQCxd0o8Tqrr7a	active	t	\N	email	2026-03-18 08:51:59.379+00	0	\N	\N	2026-03-16 11:33:34.783415+00
login_20260318_00001	GDC	tenant_admin	cora.kwok@gmail.com	$2b$10$rDtz./XLJ72fVZvlwXNTR.JpOzj8gdx.HXEmMjgDVV2jA8aePKJMS	active	f	PASSWORD_SETUP_REQUIRED	email	\N	0	\N	central_user_20260316_00003	2026-03-18 08:54:30.39+00
\.


--
-- Data for Name: mfa_token; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.mfa_token (id, _id, token, used, expires_at, created_at, created_by) FROM stdin;
mfa_token_20260318_00001	login_20260318_00001	ACT_af43d8827d9b2662246fc10c855f3466d789128f5f5726c0d7a998125065f578	f	2026-03-18 09:24:54.361+00	2026-03-18 08:54:54.363+00	\N
\.


--
-- Data for Name: monitor_alert_log; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.monitor_alert_log (id, profile_code, vm_id, vm_label, host, severity, event_type, message, available_percent, threshold_percent, created_at, created_by) FROM stdin;
\.


--
-- Data for Name: monitor_service_edge_profile; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.monitor_service_edge_profile (profile_code, edge_id, source_node_id, target_node_id, is_active, sort_order, updated_at, updated_by) FROM stdin;
uat	e-l0-sso-l1-sso	l0-sso-fe	l1-sso-be	t	10	2026-03-16 11:33:39.75133+00	seed
uat	e-l0-os-l1-sso	l0-os-fe	l1-sso-be	t	20	2026-03-16 11:33:39.75133+00	seed
uat	e-l0-tenant-mgmt-l2-service	l0-tenant-mgmt-fe	l2-service-be	t	30	2026-03-16 11:33:39.75133+00	seed
uat	e-l0-monitor-l1-monitor	l0-monitor-fe	l1-monitor-be	t	40	2026-03-16 11:33:39.75133+00	seed
uat	e-l1-sso-l2-central	l1-sso-be	l2-central-be	t	50	2026-03-16 11:33:39.75133+00	seed
uat	e-l1-monitor-l2-central	l1-monitor-be	l2-central-be	t	60	2026-03-16 11:33:39.75133+00	seed
uat	e-l1-monitor-l2-tenant	l1-monitor-be	l2-tenant-be	t	70	2026-03-16 11:33:39.75133+00	seed
uat	e-l1-monitor-l2-service	l1-monitor-be	l2-service-be	t	80	2026-03-16 11:33:39.75133+00	seed
uat	e-l2-central-l3-central	l2-central-be	l3-central-db	t	90	2026-03-16 11:33:39.75133+00	seed
uat	e-l2-tenant-l3-a	l2-tenant-be	l3-tenant-a-db	t	100	2026-03-16 11:33:39.75133+00	seed
uat	e-l2-tenant-l3-b	l2-tenant-be	l3-tenant-b-db	t	110	2026-03-16 11:33:39.75133+00	seed
uat	e-l2-tenant-l3-c	l2-tenant-be	l3-tenant-c-db	t	120	2026-03-16 11:33:39.75133+00	seed
\.


--
-- Data for Name: monitor_service_target_profile; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.monitor_service_target_profile (profile_code, node_id, layer, group_name, label, check_type, endpoint_url, host, port, is_active, sort_order, updated_at, updated_by, display_endpoint_url, display_host, display_port) FROM stdin;
uat	l0-sso-fe	L0	Frontend	SSO Login FE	http	http://10.14.1.22:49999/auth/login	\N	\N	t	10	2026-03-16 11:33:39.745635+00	seed	\N	\N	\N
uat	l0-os-fe	L0	Frontend	OS FE	http	http://10.14.1.22:40000/	\N	\N	t	20	2026-03-16 11:33:39.745635+00	seed	\N	\N	\N
uat	l0-tenant-mgmt-fe	L0	Frontend	Tenant Mgmt FE	http	http://10.14.1.22:41002/	\N	\N	t	30	2026-03-16 11:33:39.745635+00	seed	\N	\N	\N
uat	l0-monitor-fe	L0	Frontend	System Monitor FE	http	http://10.14.1.22:41003/	\N	\N	t	40	2026-03-16 11:33:39.745635+00	seed	\N	\N	\N
uat	l1-sso-be	L1	Service BE	SSO BE	http	http://10.14.1.21:39999/api-docs	\N	\N	t	50	2026-03-16 11:33:39.745635+00	seed	\N	\N	\N
uat	l1-monitor-be	L1	Service BE	System Monitor BE	http	http://10.14.1.21:31003/health	\N	\N	t	60	2026-03-16 11:33:39.745635+00	seed	\N	\N	\N
uat	l2-central-be	L2	Data BE	Central L1 BE	http	http://10.14.1.20:20001/api-docs	\N	\N	t	70	2026-03-16 11:33:39.745635+00	seed	\N	\N	\N
uat	l2-tenant-be	L2	Data BE	Tenant L1 BE	http	http://10.14.1.20:21001/health	\N	\N	t	80	2026-03-16 11:33:39.745635+00	seed	\N	\N	\N
uat	l2-service-be	L2	Service BE	Tenant Mgmt L2 BE	http	http://10.14.1.21:31002/health	\N	\N	t	90	2026-03-16 11:33:39.745635+00	seed	\N	\N	\N
uat	l3-central-db	L3	Database	Central DB	tcp	\N	10.14.1.17	10000	t	100	2026-03-16 11:33:39.745635+00	seed	\N	\N	\N
uat	l3-tenant-a-db	L4	Database	Tenant A DB	tcp	\N	10.14.1.18	10001	t	110	2026-03-16 11:33:39.745635+00	seed	\N	\N	\N
uat	l3-tenant-b-db	L4	Database	Tenant B DB	tcp	\N	10.14.1.19	10002	t	120	2026-03-16 11:33:39.745635+00	seed	\N	\N	\N
uat	l3-tenant-c-db	L4	Database	Tenant C DB	tcp	\N	10.14.1.25	10003	t	130	2026-03-16 11:33:39.745635+00	seed	\N	\N	\N
\.


--
-- Data for Name: monitor_vm_storage_state; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.monitor_vm_storage_state (profile_code, vm_id, last_status, last_available_percent, last_checked_at, last_alert_at) FROM stdin;
development	dev-vm	healthy	64.00	2026-03-18 09:00:26.301+00	\N
\.


--
-- Data for Name: monitor_vm_storage_target_profile; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.monitor_vm_storage_target_profile (profile_code, vm_id, label, mode, host, path, ssh_user, ssh_port, is_active, sort_order, updated_at, updated_by) FROM stdin;
development	dev-vm	Development VM ({hostname})	local	{hostname}	/	\N	\N	t	10	2026-03-16 11:33:39.758656+00	seed
uat	vm1-frontend	VM1 Frontend (10.14.1.22)	ssh	10.14.1.22	/	\N	22	t	10	2026-03-16 11:33:39.758656+00	seed
uat	vm2-service-be	VM2 Service BE (10.14.1.21)	ssh	10.14.1.21	/	\N	22	t	20	2026-03-16 11:33:39.758656+00	seed
uat	vm3-core-be	VM3 Core BE (10.14.1.20)	ssh	10.14.1.20	/	\N	22	t	30	2026-03-16 11:33:39.758656+00	seed
uat	vm4-central-db	VM4 Central DB (10.14.1.17)	ssh	10.14.1.17	/	\N	22	t	40	2026-03-16 11:33:39.758656+00	seed
uat	vm5-tenant-a-db	VM5 Tenant A DB (10.14.1.18)	ssh	10.14.1.18	/	\N	22	t	50	2026-03-16 11:33:39.758656+00	seed
uat	vm6-tenant-b-db	VM6 Tenant B DB (10.14.1.19)	ssh	10.14.1.19	/	\N	22	t	60	2026-03-16 11:33:39.758656+00	seed
uat	vm7-tenant-c-db	VM7 Tenant C DB (10.14.1.25)	ssh	10.14.1.25	/	\N	22	t	70	2026-03-16 11:33:39.758656+00	seed
\.


--
-- Data for Name: tenant_db_change_log; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.tenant_db_change_log (id, tenant_code, version, action, changed_by, changed_at, before_data, after_data) FROM stdin;
tenant_db_change_log_20260316_00001	ADMIN	1	insert	central_user_20260316_00003	2026-03-16 11:33:34.843387+00	\N	{"status": "active", "db_host": "tenant_00001_db", "db_name": "tenant_00001", "db_port": 5432, "db_user": "postgres", "version": 1, "pool_max": 20, "pool_min": 1, "ssl_mode": "disable", "created_at": "2026-03-16T11:33:34.843387+00:00", "created_by": "central_user_20260316_00003", "deleted_at": null, "is_deleted": false, "updated_at": "2026-03-16T11:33:34.843387+00:00", "updated_by": "central_user_20260316_00003", "ca_cert_ref": null, "db_password": "postgres", "tenant_code": "ADMIN", "credential_ref": "inline_encrypted", "tls_ca_cert_pem": null, "tls_min_version": "tlsv1_3", "tls_server_name": null, "connect_timeout_ms": 3000, "tls_verify_server_cert": false}
tenant_db_change_log_20260320_00001	ADMIN	2	update	central_user_20260316_00003	2026-03-20 03:52:30.206091+00	{"status": "active", "db_host": "tenant_00001_db", "db_name": "tenant_00001", "db_port": 5432, "db_user": "postgres", "version": 1, "pool_max": 20, "pool_min": 1, "ssl_mode": "disable", "tenant_id": null, "created_at": "2026-03-16T11:33:34.843387+00:00", "created_by": "central_user_20260316_00003", "deleted_at": null, "is_deleted": false, "updated_at": "2026-03-16T11:33:34.843387+00:00", "updated_by": "central_user_20260316_00003", "ca_cert_ref": null, "db_password": "postgres", "tenant_code": "ADMIN", "credential_ref": "inline_encrypted", "tls_ca_cert_pem": null, "tls_min_version": "tlsv1_3", "tls_server_name": null, "connect_timeout_ms": 3000, "tls_verify_server_cert": false}	{"status": "active", "db_host": "tenant_00001_db", "db_name": "tenant_00001", "db_port": 5432, "db_user": "postgres", "version": 2, "pool_max": 20, "pool_min": 1, "ssl_mode": "disable", "tenant_id": "tenant_registry_20260316_00001", "created_at": "2026-03-16T11:33:34.843387+00:00", "created_by": "central_user_20260316_00003", "deleted_at": null, "is_deleted": false, "updated_at": "2026-03-20T03:52:30.206091+00:00", "updated_by": "central_user_20260316_00003", "ca_cert_ref": null, "db_password": "postgres", "tenant_code": "ADMIN", "credential_ref": "inline_encrypted", "tls_ca_cert_pem": null, "tls_min_version": "tlsv1_3", "tls_server_name": null, "connect_timeout_ms": 3000, "tls_verify_server_cert": false}
\.


--
-- Data for Name: tenant_db_connection; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.tenant_db_connection (id, tenant_id, company_code, connection_name, db_host, db_port, db_name, db_user, db_password, db_schema, ssl_mode, tls_min_version, tls_verify_server_cert, tls_server_name, tls_ca_cert_pem, version, connection_verified_at, is_active, is_deleted, created_by, created_at, updated_by, updated_at, deleted_by, deleted_at) FROM stdin;
tenant_db_connection_20260316_00001	tenant_registry_20260316_00001	ADMIN	primary	tenant_00001_db	5432	tenant_00001	postgres	postgres	public	disable	tlsv1_3	f	\N	\N	1	2026-03-16 11:33:34.843387+00	t	f	central_user_20260316_00003	2026-03-16 11:33:34.843387+00	central_user_20260316_00003	2026-03-16 11:33:34.843387+00	\N	\N
\.


--
-- Data for Name: tenant_db_endpoint; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.tenant_db_endpoint (db_host, db_port, db_name, db_user, db_password, credential_ref, ssl_mode, tls_min_version, tls_verify_server_cert, tls_server_name, ca_cert_ref, tls_ca_cert_pem, connect_timeout_ms, pool_min, pool_max, status, version, created_at, created_by, updated_at, updated_by, deleted_at, is_deleted, tenant_id) FROM stdin;
tenant_00001_db	5432	tenant_00001	postgres	postgres	inline_encrypted	disable	tlsv1_3	f	\N	\N	\N	3000	1	20	active	2	2026-03-16 11:33:34.843387+00	central_user_20260316_00003	2026-03-20 03:52:30.206091+00	central_user_20260316_00003	\N	f	tenant_registry_20260316_00001
\.


--
-- Data for Name: tenant_db_provision; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.tenant_db_provision (id, tenant_id, company_code, db_name, db_host, provision_method, status, init_sql_version, init_sql_checksum, started_at, completed_at, failed_at, failure_reason, executed_by, created_at, updated_at, deleted_at, created_by, updated_by, deleted_by, is_deleted) FROM stdin;
tenant_db_provision_20260318_00001	tenant_registry_20260318_00001	GDC	tenant_00002	host.docker.internal	automated	ready	\N	\N	2026-03-18 08:54:54.24+00	2026-03-18 08:54:54.24+00	\N	\N	central_user_20260316_00003	2026-03-18 08:54:54.252+00	2026-03-18 08:54:54.252+00	\N	central_user_20260316_00003	central_user_20260316_00003	\N	f
\.


--
-- Data for Name: tenant_license; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.tenant_license (id, tenant_id, max_users, modules, expires_at, issued_at, status, created_at, updated_at, deleted_at, created_by, updated_by, deleted_by, is_deleted) FROM stdin;
tenant_license_20260318_00001	tenant_registry_20260318_00001	100	{"core": {"projectManagementSystem": true, "basicWorkflowManagementSystem": true}, "additional": {"sampleManagementSystem": true, "documentManagementSystem": true, "equipmentManagementSystem": false, "testSuiteManagementSystem": false, "customizeWorkflowManagementSystem": false}}	2031-03-18 08:54:54.177+00	2026-03-18 08:54:54.177+00	active	2026-03-18 08:54:54.212569+00	2026-03-18 08:54:54.212569+00	\N	central_user_20260316_00003	central_user_20260316_00003	\N	f
\.


--
-- Data for Name: tenant_registry; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.tenant_registry (id, company_code, company_legal_name, company_local_name, primary_domain, country_region, business_account_number, registered_address, contact_person_name, contact_position, contact_phone_number, contact_email, company_website, plan, max_accounts, subscription_years, storage_quota_gb, enabled_modules, db_architecture, db_ownership, pg_version, tenant_seq, db_name, db_host, db_user, db_password, connection_verified_at, status, provisioned_at, last_health_check, last_notified_at, created_by, created_at, updated_by, updated_at, deleted_by, deleted_at, is_deleted) FROM stdin;
tenant_registry_20260316_00001	ADMIN	HQ Internal Admin Workspace	HQ Internal Admin Workspace	admin.local	TW	ADMIN-00001	HQ	HQ Admin	Administrator	+886000000000	admin@hq.local	http://localhost:40000	enterprise	100	1	100	{}	standard	provider	18	1	tenant_00001	tenant_00001_db	postgres	postgres	2026-03-16 11:33:34.843387+00	active	2026-03-16 11:33:34.843387+00	\N	\N	central_user_20260316_00003	2026-03-16 11:33:34.843387+00	central_user_20260316_00003	2026-03-16 11:33:34.843387+00	\N	\N	f
tenant_registry_20260318_00001	GDC	The One Testing Technology Co., Ltd.	可達世	glodacert.co	TW	90038978	9F, No. 21 Zhongxiao 3rd Road	Cora Kwok	General Manager	+8860978078383	cora.kwok@gmail.com	https://www.glodacert.co	enterprise	100	5	100	{"sampleManagementSystem": true, "projectManagementSystem": true, "documentManagementSystem": true, "equipmentManagementSystem": false, "testSuiteManagementSystem": false, "basicWorkflowManagementSystem": true, "customizeWorkflowManagementSystem": false}	standard	provider	16	2	tenant_00002	host.docker.internal	u_tenant_00002	postgres	2026-03-18 08:54:53.654+00	active	2026-03-18 08:54:30.26612+00	\N	\N	central_user_20260316_00003	2026-03-18 08:54:30.26612+00	\N	2026-03-18 08:54:53.666+00	\N	\N	f
\.


--
-- Data for Name: tenant_schema_migration; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.tenant_schema_migration (id, tenant_id, company_code, migration_name, migration_file, status, applied_at, notes, applied_by, created_at, updated_at, deleted_at, created_by, updated_by, deleted_by, is_deleted) FROM stdin;
tenant_schema_migration_20260318_00001	tenant_registry_20260318_00001	GDC	tenant_onboarding_approval	\N	applied	2026-03-18 08:54:53.689+00	Auto-applied baseline for tenant onboarding approval	central_user_20260316_00003	2026-03-18 08:54:53.69099+00	2026-03-18 08:54:53.69099+00	\N	central_user_20260316_00003	\N	\N	f
tenant_schema_migration_20260318_00002	tenant_registry_20260316_00001	ADMIN	tenant_public_prisma_baseline_0d9b5d996030	packages/prisma/tenant/schema-version.json	applied	2026-03-18 11:00:30.312001+00	{"schemaModel":"database-per-tenant/public-schema","schemaNamespace":"public","composedSchemaPath":"packages/prisma/tenant/.composed.schema.prisma","bootstrapFiles":["docs/tenant_prisma_native_bootstrap.sql"],"composedSchemaSha256":"cfca5324a92d97db3ce4d06ffa5e0516db2ea5b156d6491d6ec2c3a083b471b1","bootstrapSha256":"ea1352b2d5f3da6fe3a0aaf3c23aad40fc53ec9de8618d4c916f7289fa7f3944","deploymentSha256":"0d9b5d996030c4823d161a76196d00a8b20f3743ae849e8d7878fbc798dd2d5c","dbName":"tenant_00001","dbHost":"10.14.1.18","dbPort":"10001"}	\N	2026-03-18 11:00:30.312001+00	2026-03-18 11:00:30.312001+00	\N	\N	\N	\N	f
\.


--
-- Data for Name: tenant_user_approval_request; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.tenant_user_approval_request (id, tenant_id, company_code, tenant_user_id, requested_by, reviewed_by, payload, status, reviewed_at, review_comment, created_by, created_at, updated_by, updated_at, deleted_by, deleted_at, is_deleted) FROM stdin;
tenant_user_approval_request_20260318_00001	tenant_registry_20260318_00001	GDC	registration-gdc-1773824052069	central_user_20260316_00001	central_user_20260316_00003	{"website": "https://www.glodacert.co", "tenantSeq": 2, "companyCode": "GDC", "requestedAt": "2026-03-18T08:54:12.069Z", "contactEmail": "cora.kwok@gmail.com", "coreServices": {"projectManagementSystem": true, "basicWorkflowManagementSystem": true}, "companyNameEn": "The One Testing Technology Co., Ltd.", "companyNameZh": "可達世", "countryRegion": "TW", "contactPosition": "General Manager", "telephoneNumber": "+8860978078383", "registrationPlan": "enterprise", "registrationType": "tenant_onboarding", "contactPersonName": "Cora Kwok", "preferredLanguage": "en", "primaryDomainName": "glodacert.co", "registeredAddress": "9F, No. 21 Zhongxiao 3rd Road", "additionalServices": {"sampleManagementSystem": true, "documentManagementSystem": true, "equipmentManagementSystem": false, "testSuiteManagementSystem": false, "customizeWorkflowManagementSystem": false}, "subscriptionPeriod": "5", "databaseHostingType": "service-provider", "businessAccountNumber": "90038978", "databaseConnectionDetails": {"host": "host.docker.internal", "port": 5444, "dbName": "tenant_00002", "pgVersion": "16", "tenantSeq": 2, "databaseName": "tenant_00002", "validationStatus": {"portAvailable": true, "hostAccessible": true, "databaseNameAvailable": true}, "connectionVerified": true}, "numberOfAuthorizedAccounts": 100}	approved	2026-03-18 08:54:54.284+00	Self-approved by central admin	\N	2026-03-18 08:54:12.070337+00	\N	2026-03-18 08:54:12.070337+00	\N	\N	f
\.


--
-- Name: id_sequence_tracker_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.id_sequence_tracker_id_seq', 14, true);


--
-- Name: monitor_alert_log_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.monitor_alert_log_id_seq', 1, false);


--
-- Name: central_audit_logs central_audit_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.central_audit_logs
    ADD CONSTRAINT central_audit_logs_pkey PRIMARY KEY (id);


--
-- Name: central_login_history central_login_history_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.central_login_history
    ADD CONSTRAINT central_login_history_pkey PRIMARY KEY (id);


--
-- Name: central_user central_user_company_code_email_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.central_user
    ADD CONSTRAINT central_user_company_code_email_key UNIQUE (company_code, email);


--
-- Name: central_user central_user_login_id_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.central_user
    ADD CONSTRAINT central_user_login_id_key UNIQUE (login_id);


--
-- Name: central_user central_user_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.central_user
    ADD CONSTRAINT central_user_pkey PRIMARY KEY (id);


--
-- Name: central_user central_user_username_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.central_user
    ADD CONSTRAINT central_user_username_key UNIQUE (username);


--
-- Name: id_sequence_tracker id_sequence_tracker_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.id_sequence_tracker
    ADD CONSTRAINT id_sequence_tracker_pkey PRIMARY KEY (id);


--
-- Name: id_sequence_tracker id_sequence_tracker_table_name_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.id_sequence_tracker
    ADD CONSTRAINT id_sequence_tracker_table_name_key UNIQUE (table_name);


--
-- Name: login login_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.login
    ADD CONSTRAINT login_pkey PRIMARY KEY (id);


--
-- Name: mfa_token mfa_token_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.mfa_token
    ADD CONSTRAINT mfa_token_pkey PRIMARY KEY (id);


--
-- Name: monitor_alert_log monitor_alert_log_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.monitor_alert_log
    ADD CONSTRAINT monitor_alert_log_pkey PRIMARY KEY (id);


--
-- Name: monitor_service_edge_profile monitor_service_edge_profile_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.monitor_service_edge_profile
    ADD CONSTRAINT monitor_service_edge_profile_pkey PRIMARY KEY (profile_code, edge_id);


--
-- Name: monitor_service_target_profile monitor_service_target_profile_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.monitor_service_target_profile
    ADD CONSTRAINT monitor_service_target_profile_pkey PRIMARY KEY (profile_code, node_id);


--
-- Name: monitor_vm_storage_state monitor_vm_storage_state_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.monitor_vm_storage_state
    ADD CONSTRAINT monitor_vm_storage_state_pkey PRIMARY KEY (profile_code, vm_id);


--
-- Name: monitor_vm_storage_target_profile monitor_vm_storage_target_profile_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.monitor_vm_storage_target_profile
    ADD CONSTRAINT monitor_vm_storage_target_profile_pkey PRIMARY KEY (profile_code, vm_id);


--
-- Name: tenant_db_change_log tenant_db_change_log_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tenant_db_change_log
    ADD CONSTRAINT tenant_db_change_log_pkey PRIMARY KEY (id);


--
-- Name: tenant_db_connection tenant_db_connection_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tenant_db_connection
    ADD CONSTRAINT tenant_db_connection_pkey PRIMARY KEY (id);


--
-- Name: tenant_db_provision tenant_db_provision_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tenant_db_provision
    ADD CONSTRAINT tenant_db_provision_pkey PRIMARY KEY (id);


--
-- Name: tenant_license tenant_license_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tenant_license
    ADD CONSTRAINT tenant_license_pkey PRIMARY KEY (id);


--
-- Name: tenant_registry tenant_registry_company_code_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tenant_registry
    ADD CONSTRAINT tenant_registry_company_code_key UNIQUE (company_code);


--
-- Name: tenant_registry tenant_registry_db_name_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tenant_registry
    ADD CONSTRAINT tenant_registry_db_name_key UNIQUE (db_name);


--
-- Name: tenant_registry tenant_registry_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tenant_registry
    ADD CONSTRAINT tenant_registry_pkey PRIMARY KEY (id);


--
-- Name: tenant_registry tenant_registry_tenant_seq_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tenant_registry
    ADD CONSTRAINT tenant_registry_tenant_seq_key UNIQUE (tenant_seq);


--
-- Name: tenant_schema_migration tenant_schema_migration_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tenant_schema_migration
    ADD CONSTRAINT tenant_schema_migration_pkey PRIMARY KEY (id);


--
-- Name: tenant_user_approval_request tenant_user_approval_request_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tenant_user_approval_request
    ADD CONSTRAINT tenant_user_approval_request_pkey PRIMARY KEY (id);


--
-- Name: tenant_db_connection uq_tenant_db_connection_company_conn_deleted; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tenant_db_connection
    ADD CONSTRAINT uq_tenant_db_connection_company_conn_deleted UNIQUE (company_code, connection_name, is_deleted);


--
-- Name: tenant_db_provision uq_tenant_db_provision_tenant; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tenant_db_provision
    ADD CONSTRAINT uq_tenant_db_provision_tenant UNIQUE (tenant_id);


--
-- Name: idx_approval_status; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_approval_status ON public.tenant_user_approval_request USING btree (status);


--
-- Name: idx_approval_tenant; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_approval_tenant ON public.tenant_user_approval_request USING btree (tenant_id);


--
-- Name: idx_central_user_company_email; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_central_user_company_email ON public.central_user USING btree (company_code, email);


--
-- Name: idx_idseqtracker_table; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_idseqtracker_table ON public.id_sequence_tracker USING btree (table_name);


--
-- Name: idx_login_company_code_email; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_login_company_code_email ON public.login USING btree (company_code, email);


--
-- Name: idx_mfa_token_login_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_mfa_token_login_id ON public.mfa_token USING btree (_id);


--
-- Name: idx_mfa_token_token; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_mfa_token_token ON public.mfa_token USING btree (token);


--
-- Name: idx_mfa_token_used; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_mfa_token_used ON public.mfa_token USING btree (used);


--
-- Name: idx_monitor_alert_log_profile_created_at; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_monitor_alert_log_profile_created_at ON public.monitor_alert_log USING btree (profile_code, created_at DESC);


--
-- Name: idx_tenant_db_change_log_tenant_changed_at; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_tenant_db_change_log_tenant_changed_at ON public.tenant_db_change_log USING btree (tenant_code, changed_at DESC);


--
-- Name: idx_tenant_db_connection_company_active; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_tenant_db_connection_company_active ON public.tenant_db_connection USING btree (company_code, is_active, is_deleted);


--
-- Name: idx_tenant_db_connection_tenant_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_tenant_db_connection_tenant_id ON public.tenant_db_connection USING btree (tenant_id);


--
-- Name: idx_tenant_db_endpoint_status; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_tenant_db_endpoint_status ON public.tenant_db_endpoint USING btree (status, is_deleted);


--
-- Name: idx_tenant_db_endpoint_updated_at; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_tenant_db_endpoint_updated_at ON public.tenant_db_endpoint USING btree (updated_at DESC);


--
-- Name: idx_tenant_db_provision_company_code; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_tenant_db_provision_company_code ON public.tenant_db_provision USING btree (company_code);


--
-- Name: idx_tenant_db_provision_status; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_tenant_db_provision_status ON public.tenant_db_provision USING btree (status);


--
-- Name: idx_tenant_migration_unique; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX idx_tenant_migration_unique ON public.tenant_schema_migration USING btree (company_code, migration_name);


--
-- Name: idx_tenant_registry_company_code_active; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX idx_tenant_registry_company_code_active ON public.tenant_registry USING btree (company_code) WHERE (deleted_at IS NULL);


--
-- Name: central_user trg_central_user_audit; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_central_user_audit BEFORE INSERT OR UPDATE ON public.central_user FOR EACH ROW EXECUTE FUNCTION public.trg_set_audit_user();


--
-- Name: central_user trg_central_user_audit_log; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_central_user_audit_log AFTER INSERT OR DELETE OR UPDATE ON public.central_user FOR EACH ROW EXECUTE FUNCTION public.central_trg_insert_audit_log();


--
-- Name: central_user trg_central_user_deleted; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_central_user_deleted BEFORE UPDATE ON public.central_user FOR EACH ROW WHEN (((old.deleted_at IS NULL) AND (new.deleted_at IS NOT NULL))) EXECUTE FUNCTION public.trg_set_deleted_flags();


--
-- Name: tenant_db_connection trg_tenant_db_connection_audit; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_tenant_db_connection_audit BEFORE INSERT OR UPDATE ON public.tenant_db_connection FOR EACH ROW EXECUTE FUNCTION public.trg_set_audit_user();


--
-- Name: tenant_db_connection trg_tenant_db_connection_deleted; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_tenant_db_connection_deleted BEFORE UPDATE ON public.tenant_db_connection FOR EACH ROW WHEN (((old.deleted_at IS NULL) AND (new.deleted_at IS NOT NULL))) EXECUTE FUNCTION public.trg_set_deleted_flags();


--
-- Name: tenant_db_endpoint trg_tenant_db_endpoint_audit; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_tenant_db_endpoint_audit AFTER INSERT OR DELETE OR UPDATE ON public.tenant_db_endpoint FOR EACH ROW EXECUTE FUNCTION public.fn_tenant_db_endpoint_write_change_log();


--
-- Name: tenant_db_endpoint trg_tenant_db_endpoint_touch; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_tenant_db_endpoint_touch BEFORE INSERT OR UPDATE ON public.tenant_db_endpoint FOR EACH ROW EXECUTE FUNCTION public.fn_tenant_db_endpoint_touch();


--
-- Name: tenant_db_provision trg_tenant_db_provision_audit; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_tenant_db_provision_audit BEFORE INSERT OR UPDATE ON public.tenant_db_provision FOR EACH ROW EXECUTE FUNCTION public.trg_set_audit_user();


--
-- Name: tenant_db_provision trg_tenant_db_provision_audit_log; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_tenant_db_provision_audit_log AFTER INSERT OR DELETE OR UPDATE ON public.tenant_db_provision FOR EACH ROW EXECUTE FUNCTION public.central_trg_insert_audit_log();


--
-- Name: tenant_db_provision trg_tenant_db_provision_deleted; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_tenant_db_provision_deleted BEFORE UPDATE ON public.tenant_db_provision FOR EACH ROW WHEN (((old.deleted_at IS NULL) AND (new.deleted_at IS NOT NULL))) EXECUTE FUNCTION public.trg_set_deleted_flags();


--
-- Name: tenant_license trg_tenant_license_audit; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_tenant_license_audit BEFORE INSERT OR UPDATE ON public.tenant_license FOR EACH ROW EXECUTE FUNCTION public.trg_set_audit_user();


--
-- Name: tenant_license trg_tenant_license_audit_log; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_tenant_license_audit_log AFTER INSERT OR DELETE OR UPDATE ON public.tenant_license FOR EACH ROW EXECUTE FUNCTION public.central_trg_insert_audit_log();


--
-- Name: tenant_license trg_tenant_license_deleted; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_tenant_license_deleted BEFORE UPDATE ON public.tenant_license FOR EACH ROW WHEN (((old.deleted_at IS NULL) AND (new.deleted_at IS NOT NULL))) EXECUTE FUNCTION public.trg_set_deleted_flags();


--
-- Name: tenant_registry trg_tenant_registry_audit; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_tenant_registry_audit BEFORE INSERT OR UPDATE ON public.tenant_registry FOR EACH ROW EXECUTE FUNCTION public.trg_set_audit_user();


--
-- Name: tenant_registry trg_tenant_registry_audit_log; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_tenant_registry_audit_log AFTER UPDATE ON public.tenant_registry FOR EACH ROW EXECUTE FUNCTION public.fn_write_central_audit_log();


--
-- Name: tenant_registry trg_tenant_registry_deleted; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_tenant_registry_deleted BEFORE UPDATE ON public.tenant_registry FOR EACH ROW WHEN (((old.deleted_at IS NULL) AND (new.deleted_at IS NOT NULL))) EXECUTE FUNCTION public.trg_set_deleted_flags();


--
-- Name: tenant_schema_migration trg_tenant_schema_migration_audit; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_tenant_schema_migration_audit BEFORE INSERT OR UPDATE ON public.tenant_schema_migration FOR EACH ROW EXECUTE FUNCTION public.trg_set_audit_user();


--
-- Name: tenant_schema_migration trg_tenant_schema_migration_deleted; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_tenant_schema_migration_deleted BEFORE UPDATE ON public.tenant_schema_migration FOR EACH ROW WHEN (((old.deleted_at IS NULL) AND (new.deleted_at IS NOT NULL))) EXECUTE FUNCTION public.trg_set_deleted_flags();


--
-- Name: tenant_user_approval_request trg_tenant_user_approval_request_audit; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_tenant_user_approval_request_audit BEFORE INSERT OR UPDATE ON public.tenant_user_approval_request FOR EACH ROW EXECUTE FUNCTION public.trg_set_audit_user();


--
-- Name: tenant_user_approval_request trg_tenant_user_approval_request_audit_log; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_tenant_user_approval_request_audit_log AFTER INSERT OR DELETE OR UPDATE ON public.tenant_user_approval_request FOR EACH ROW EXECUTE FUNCTION public.central_trg_insert_audit_log();


--
-- Name: tenant_user_approval_request trg_tenant_user_approval_request_deleted; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_tenant_user_approval_request_deleted BEFORE UPDATE ON public.tenant_user_approval_request FOR EACH ROW WHEN (((old.deleted_at IS NULL) AND (new.deleted_at IS NOT NULL))) EXECUTE FUNCTION public.trg_set_deleted_flags();


--
-- Name: central_audit_logs central_audit_logs_tenant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.central_audit_logs
    ADD CONSTRAINT central_audit_logs_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES public.tenant_registry(id) ON DELETE SET NULL;


--
-- Name: tenant_user_approval_request fk_approval_created_by; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tenant_user_approval_request
    ADD CONSTRAINT fk_approval_created_by FOREIGN KEY (created_by) REFERENCES public.central_user(id) ON DELETE SET NULL;


--
-- Name: tenant_user_approval_request fk_approval_deleted_by; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tenant_user_approval_request
    ADD CONSTRAINT fk_approval_deleted_by FOREIGN KEY (deleted_by) REFERENCES public.central_user(id) ON DELETE SET NULL;


--
-- Name: tenant_user_approval_request fk_approval_requested_by; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tenant_user_approval_request
    ADD CONSTRAINT fk_approval_requested_by FOREIGN KEY (requested_by) REFERENCES public.central_user(id) ON DELETE RESTRICT;


--
-- Name: tenant_user_approval_request fk_approval_reviewed_by; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tenant_user_approval_request
    ADD CONSTRAINT fk_approval_reviewed_by FOREIGN KEY (reviewed_by) REFERENCES public.central_user(id) ON DELETE SET NULL;


--
-- Name: tenant_user_approval_request fk_approval_tenant; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tenant_user_approval_request
    ADD CONSTRAINT fk_approval_tenant FOREIGN KEY (tenant_id) REFERENCES public.tenant_registry(id) ON DELETE RESTRICT;


--
-- Name: tenant_user_approval_request fk_approval_updated_by; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tenant_user_approval_request
    ADD CONSTRAINT fk_approval_updated_by FOREIGN KEY (updated_by) REFERENCES public.central_user(id) ON DELETE SET NULL;


--
-- Name: central_audit_logs fk_central_audit_logs_tenant_id; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.central_audit_logs
    ADD CONSTRAINT fk_central_audit_logs_tenant_id FOREIGN KEY (tenant_id) REFERENCES public.tenant_registry(id) ON DELETE SET NULL;


--
-- Name: central_login_history fk_central_login_history_created_by; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.central_login_history
    ADD CONSTRAINT fk_central_login_history_created_by FOREIGN KEY (created_by) REFERENCES public.central_user(id) ON DELETE SET NULL;


--
-- Name: central_login_history fk_central_login_history_login; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.central_login_history
    ADD CONSTRAINT fk_central_login_history_login FOREIGN KEY (login_id) REFERENCES public.login(id) ON DELETE SET NULL;


--
-- Name: central_user fk_central_user_created_by; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.central_user
    ADD CONSTRAINT fk_central_user_created_by FOREIGN KEY (created_by) REFERENCES public.central_user(id) ON DELETE SET NULL;


--
-- Name: central_user fk_central_user_deleted_by; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.central_user
    ADD CONSTRAINT fk_central_user_deleted_by FOREIGN KEY (deleted_by) REFERENCES public.central_user(id) ON DELETE SET NULL;


--
-- Name: central_user fk_central_user_login; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.central_user
    ADD CONSTRAINT fk_central_user_login FOREIGN KEY (login_id) REFERENCES public.login(id) ON DELETE SET NULL;


--
-- Name: central_user fk_central_user_updated_by; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.central_user
    ADD CONSTRAINT fk_central_user_updated_by FOREIGN KEY (updated_by) REFERENCES public.central_user(id) ON DELETE SET NULL;


--
-- Name: tenant_db_endpoint fk_endpoint_tenant_id; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tenant_db_endpoint
    ADD CONSTRAINT fk_endpoint_tenant_id FOREIGN KEY (tenant_id) REFERENCES public.tenant_registry(id) ON DELETE CASCADE;


--
-- Name: tenant_db_provision fk_tenant_db_provision_tenant; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tenant_db_provision
    ADD CONSTRAINT fk_tenant_db_provision_tenant FOREIGN KEY (tenant_id) REFERENCES public.tenant_registry(id) ON DELETE RESTRICT;


--
-- Name: tenant_license fk_tenant_license_created_by; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tenant_license
    ADD CONSTRAINT fk_tenant_license_created_by FOREIGN KEY (created_by) REFERENCES public.central_user(id) ON DELETE SET NULL;


--
-- Name: tenant_license fk_tenant_license_deleted_by; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tenant_license
    ADD CONSTRAINT fk_tenant_license_deleted_by FOREIGN KEY (deleted_by) REFERENCES public.central_user(id) ON DELETE SET NULL;


--
-- Name: tenant_license fk_tenant_license_tenant_id; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tenant_license
    ADD CONSTRAINT fk_tenant_license_tenant_id FOREIGN KEY (tenant_id) REFERENCES public.tenant_registry(id) ON DELETE CASCADE;


--
-- Name: tenant_license fk_tenant_license_updated_by; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tenant_license
    ADD CONSTRAINT fk_tenant_license_updated_by FOREIGN KEY (updated_by) REFERENCES public.central_user(id) ON DELETE SET NULL;


--
-- Name: tenant_registry fk_tenant_registry_created_by; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tenant_registry
    ADD CONSTRAINT fk_tenant_registry_created_by FOREIGN KEY (created_by) REFERENCES public.central_user(id) ON DELETE SET NULL;


--
-- Name: tenant_registry fk_tenant_registry_deleted_by; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tenant_registry
    ADD CONSTRAINT fk_tenant_registry_deleted_by FOREIGN KEY (deleted_by) REFERENCES public.central_user(id) ON DELETE SET NULL;


--
-- Name: tenant_registry fk_tenant_registry_updated_by; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tenant_registry
    ADD CONSTRAINT fk_tenant_registry_updated_by FOREIGN KEY (updated_by) REFERENCES public.central_user(id) ON DELETE SET NULL;


--
-- Name: tenant_schema_migration fk_tenant_schema_migration_created_by; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tenant_schema_migration
    ADD CONSTRAINT fk_tenant_schema_migration_created_by FOREIGN KEY (created_by) REFERENCES public.central_user(id) ON DELETE SET NULL;


--
-- Name: tenant_schema_migration fk_tenant_schema_migration_deleted_by; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tenant_schema_migration
    ADD CONSTRAINT fk_tenant_schema_migration_deleted_by FOREIGN KEY (deleted_by) REFERENCES public.central_user(id) ON DELETE SET NULL;


--
-- Name: tenant_schema_migration fk_tenant_schema_migration_tenant_id; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tenant_schema_migration
    ADD CONSTRAINT fk_tenant_schema_migration_tenant_id FOREIGN KEY (tenant_id) REFERENCES public.tenant_registry(id) ON DELETE CASCADE;


--
-- Name: tenant_schema_migration fk_tenant_schema_migration_updated_by; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tenant_schema_migration
    ADD CONSTRAINT fk_tenant_schema_migration_updated_by FOREIGN KEY (updated_by) REFERENCES public.central_user(id) ON DELETE SET NULL;


--
-- Name: mfa_token mfa_token__id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.mfa_token
    ADD CONSTRAINT mfa_token__id_fkey FOREIGN KEY (_id) REFERENCES public.login(id) ON DELETE CASCADE;


--
-- Name: tenant_db_connection tenant_db_connection_tenant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tenant_db_connection
    ADD CONSTRAINT tenant_db_connection_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES public.tenant_registry(id) ON DELETE CASCADE;


--
-- Name: tenant_license tenant_license_tenant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tenant_license
    ADD CONSTRAINT tenant_license_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES public.tenant_registry(id) ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--

\unrestrict Q5OYjWEZPBrsydvOOcceasVaO096HgfrkgM8e5BJMNZQvpTOw3pkN9KyarxGeS2

