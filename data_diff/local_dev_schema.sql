--
-- PostgreSQL database dump
--

\restrict vgted8soRzpmg2S4moLHfxBidbYanMl5gE47yjwpZMkjUpmQdvbRCwcR5rdaxEO

-- Dumped from database version 18.3
-- Dumped by pg_dump version 18.3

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
-- Name: mq; Type: SCHEMA; Schema: -; Owner: postgres
--

CREATE SCHEMA mq;


ALTER SCHEMA mq OWNER TO postgres;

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
-- Name: mq_status; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public.mq_status AS ENUM (
    'queued',
    'published',
    'consumed',
    'success',
    'failed',
    'timeout'
);


ALTER TYPE public.mq_status OWNER TO postgres;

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
-- Name: tenant_provision_saga_status_enum; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public.tenant_provision_saga_status_enum AS ENUM (
    'running',
    'completed',
    'failed',
    'cancelled'
);


ALTER TYPE public.tenant_provision_saga_status_enum OWNER TO postgres;

--
-- Name: tenant_provision_saga_step_status_enum; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public.tenant_provision_saga_step_status_enum AS ENUM (
    'pending',
    'processing',
    'completed',
    'failed',
    'skipped'
);


ALTER TYPE public.tenant_provision_saga_step_status_enum OWNER TO postgres;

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
-- Name: prevent_request_log_publish(); Type: FUNCTION; Schema: mq; Owner: postgres
--

CREATE FUNCTION mq.prevent_request_log_publish() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
    BEGIN
      RAISE EXCEPTION
      'mq_request_log is deprecated for MQ publishing. Use mq_outbox.';
    END;
    $$;


ALTER FUNCTION mq.prevent_request_log_publish() OWNER TO postgres;

--
-- Name: set_updated_at(); Type: FUNCTION; Schema: mq; Owner: postgres
--

CREATE FUNCTION mq.set_updated_at() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;


ALTER FUNCTION mq.set_updated_at() OWNER TO postgres;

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
      tenant_id,
      version,
      action,
      changed_by,
      before_data,
      after_data
    ) VALUES (
      NEW.tenant_id,
      NEW.version,
      'insert',
      COALESCE(NEW.updated_by, NEW.created_by, 'system'),
      NULL,
      to_jsonb(NEW)
    );
    RETURN NEW;
  ELSIF TG_OP = 'UPDATE' THEN
    INSERT INTO tenant_db_change_log (
      tenant_id,
      version,
      action,
      changed_by,
      before_data,
      after_data
    ) VALUES (
      NEW.tenant_id,
      NEW.version,
      'update',
      COALESCE(NEW.updated_by, OLD.updated_by, 'system'),
      to_jsonb(OLD),
      to_jsonb(NEW)
    );
    RETURN NEW;
  ELSE
    INSERT INTO tenant_db_change_log (
      tenant_id,
      version,
      action,
      changed_by,
      before_data,
      after_data
    ) VALUES (
      OLD.tenant_id,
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
-- Name: set_updated_at(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.set_updated_at() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;


ALTER FUNCTION public.set_updated_at() OWNER TO postgres;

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
-- Name: mq_delivery_attempt; Type: TABLE; Schema: mq; Owner: postgres
--

CREATE TABLE mq.mq_delivery_attempt (
    id text DEFAULT public.gen_nano_id('mq_attempt'::text) NOT NULL,
    message_log_id text NOT NULL,
    attempt_no integer NOT NULL,
    queue_name text,
    consumer_service text NOT NULL,
    consumer_instance text,
    delivery_tag text,
    redelivered boolean DEFAULT false NOT NULL,
    started_at timestamp with time zone DEFAULT now() NOT NULL,
    finished_at timestamp with time zone,
    result_status text DEFAULT 'processing'::text NOT NULL,
    ack_status text DEFAULT 'pending'::text NOT NULL,
    error_code text,
    error_message text,
    error_detail jsonb,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE mq.mq_delivery_attempt OWNER TO postgres;

--
-- Name: TABLE mq_delivery_attempt; Type: COMMENT; Schema: mq; Owner: postgres
--

COMMENT ON TABLE mq.mq_delivery_attempt IS 'Records each consumer delivery / retry attempt for a message';


--
-- Name: mq_inbox; Type: TABLE; Schema: mq; Owner: postgres
--

CREATE TABLE mq.mq_inbox (
    id text DEFAULT public.gen_nano_id('mq_inbox'::text) NOT NULL,
    consumer_service text NOT NULL,
    consumer_instance text,
    request_id text NOT NULL,
    correlation_id text NOT NULL,
    causation_id text,
    event_name text NOT NULL,
    event_version text DEFAULT '1'::text NOT NULL,
    message_type text DEFAULT 'command'::text NOT NULL,
    exchange_name text,
    routing_key text,
    queue_name text,
    source_service text,
    target_service text,
    tenant_id text,
    tenant_code text,
    company_id text,
    user_id text,
    business_object_id text,
    headers jsonb DEFAULT '{}'::jsonb NOT NULL,
    request_payload jsonb,
    response_payload jsonb,
    process_status text DEFAULT 'received'::text NOT NULL,
    ack_status text DEFAULT 'pending'::text NOT NULL,
    retry_count integer DEFAULT 0 NOT NULL,
    first_received_at timestamp with time zone DEFAULT now() NOT NULL,
    last_received_at timestamp with time zone DEFAULT now() NOT NULL,
    completed_at timestamp with time zone,
    error_code text,
    error_message text,
    error_detail jsonb,
    last_error_at timestamp with time zone,
    created_by text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_by text,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    deleted_by text,
    deleted_at timestamp with time zone,
    is_deleted boolean DEFAULT false NOT NULL
);


ALTER TABLE mq.mq_inbox OWNER TO postgres;

--
-- Name: TABLE mq_inbox; Type: COMMENT; Schema: mq; Owner: postgres
--

COMMENT ON TABLE mq.mq_inbox IS 'Central consumer-side MQ inbox ledger for idempotency and processing state.';


--
-- Name: mq_message_log; Type: TABLE; Schema: mq; Owner: postgres
--

CREATE TABLE mq.mq_message_log (
    id text DEFAULT public.gen_nano_id('mq_msg'::text) NOT NULL,
    request_id text NOT NULL,
    correlation_id text NOT NULL,
    causation_id text,
    event_name text NOT NULL,
    event_version text DEFAULT '1'::text NOT NULL,
    message_type text DEFAULT 'event'::text NOT NULL,
    exchange_name text,
    routing_key text,
    queue_name text,
    source_service text NOT NULL,
    target_service text,
    producer_instance text,
    consumer_instance text,
    tenant_id text,
    tenant_code text,
    company_id text,
    user_id text,
    business_object_id text,
    workflow_instance_id text,
    request_payload jsonb,
    response_payload jsonb,
    headers jsonb DEFAULT '{}'::jsonb NOT NULL,
    publish_status text DEFAULT 'pending'::text NOT NULL,
    process_status text DEFAULT 'pending'::text NOT NULL,
    ack_status text DEFAULT 'pending'::text NOT NULL,
    retry_count integer DEFAULT 0 NOT NULL,
    max_retry_count integer DEFAULT 5 NOT NULL,
    error_code text,
    error_message text,
    error_detail jsonb,
    last_error_at timestamp with time zone,
    published_at timestamp with time zone,
    first_consumed_at timestamp with time zone,
    last_consumed_at timestamp with time zone,
    completed_at timestamp with time zone,
    expires_at timestamp with time zone,
    created_by text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_by text,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    deleted_by text,
    deleted_at timestamp with time zone,
    is_deleted boolean DEFAULT false NOT NULL
);


ALTER TABLE mq.mq_message_log OWNER TO postgres;

--
-- Name: TABLE mq_message_log; Type: COMMENT; Schema: mq; Owner: postgres
--

COMMENT ON TABLE mq.mq_message_log IS 'Enterprise MQ message ledger for tracing, retry, ack status, and observability';


--
-- Name: COLUMN mq_message_log.request_id; Type: COMMENT; Schema: mq; Owner: postgres
--

COMMENT ON COLUMN mq.mq_message_log.request_id IS 'Application-level request identifier carried across services';


--
-- Name: COLUMN mq_message_log.correlation_id; Type: COMMENT; Schema: mq; Owner: postgres
--

COMMENT ON COLUMN mq.mq_message_log.correlation_id IS 'Correlation identifier for end-to-end tracing across service boundaries';


--
-- Name: COLUMN mq_message_log.causation_id; Type: COMMENT; Schema: mq; Owner: postgres
--

COMMENT ON COLUMN mq.mq_message_log.causation_id IS 'Parent event / command id that caused this message';


--
-- Name: mq_outbox; Type: TABLE; Schema: mq; Owner: postgres
--

CREATE TABLE mq.mq_outbox (
    id text DEFAULT public.gen_nano_id('mq_outbox'::text) NOT NULL,
    request_id text NOT NULL,
    correlation_id text NOT NULL,
    causation_id text,
    event_name text NOT NULL,
    event_version text DEFAULT '1'::text NOT NULL,
    message_type text DEFAULT 'command'::text NOT NULL,
    exchange_name text,
    routing_key text,
    queue_name text,
    source_service text NOT NULL,
    target_service text,
    producer_instance text,
    tenant_id text,
    tenant_code text,
    company_id text,
    user_id text,
    business_object_id text,
    headers jsonb DEFAULT '{}'::jsonb NOT NULL,
    payload jsonb NOT NULL,
    publish_status text DEFAULT 'pending'::text CONSTRAINT mq_outbox_status_not_null NOT NULL,
    retry_count integer DEFAULT 0 NOT NULL,
    max_retry_count integer DEFAULT 10 NOT NULL,
    available_at timestamp with time zone DEFAULT now() NOT NULL,
    locked_at timestamp with time zone,
    locked_by text,
    published_at timestamp with time zone,
    last_error_at timestamp with time zone,
    error_code text,
    error_message text,
    error_detail jsonb,
    created_by text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_by text,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    deleted_by text,
    deleted_at timestamp with time zone,
    is_deleted boolean DEFAULT false NOT NULL
);


ALTER TABLE mq.mq_outbox OWNER TO postgres;

--
-- Name: TABLE mq_outbox; Type: COMMENT; Schema: mq; Owner: postgres
--

COMMENT ON TABLE mq.mq_outbox IS 'Central producer-side transactional outbox for MQ messages.';


--
-- Name: mq_processed_message; Type: TABLE; Schema: mq; Owner: postgres
--

CREATE TABLE mq.mq_processed_message (
    id text DEFAULT public.gen_nano_id('mq_processed'::text) NOT NULL,
    consumer_service text NOT NULL,
    request_id text NOT NULL,
    correlation_id text NOT NULL,
    processed_at timestamp with time zone DEFAULT now() NOT NULL,
    result_hash text,
    status text DEFAULT 'processed'::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE mq.mq_processed_message OWNER TO postgres;

--
-- Name: TABLE mq_processed_message; Type: COMMENT; Schema: mq; Owner: postgres
--

COMMENT ON TABLE mq.mq_processed_message IS 'Idempotency guard for at-least-once delivery';


--
-- Name: mq_request_log; Type: TABLE; Schema: mq; Owner: postgres
--

CREATE TABLE mq.mq_request_log (
    request_id text DEFAULT public.gen_nano_id('mq_req'::text) NOT NULL,
    tenant_code text,
    correlation_id text,
    topic text,
    action text,
    status public.mq_status NOT NULL,
    request_payload jsonb,
    response_payload jsonb,
    error_message text,
    retry_count integer DEFAULT 0,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE mq.mq_request_log OWNER TO postgres;

--
-- Name: TABLE mq_request_log; Type: COMMENT; Schema: mq; Owner: postgres
--

COMMENT ON TABLE mq.mq_request_log IS '⚠️ Deprecated for MQ delivery. Use mq_outbox instead.';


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
    office_phone text,
    office_ext text,
    mobile_phone text,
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
    is_deleted boolean DEFAULT false NOT NULL,
    tenant_db_name character varying(100)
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
    edge_kind text DEFAULT 'flow'::text NOT NULL,
    label text,
    line_style text DEFAULT 'solid'::text NOT NULL,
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
-- Name: os_service_i18n; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.os_service_i18n (
    id character varying(100) DEFAULT public.gen_nano_id('os_service_i18n'::text) NOT NULL,
    service_id character varying(100) NOT NULL,
    locale text NOT NULL,
    title text NOT NULL,
    badge text,
    description text,
    search_keywords jsonb DEFAULT '[]'::jsonb NOT NULL,
    created_by character varying(100),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_by character varying(100),
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    deleted_by character varying(100),
    deleted_at timestamp with time zone,
    is_deleted boolean DEFAULT false NOT NULL
);


ALTER TABLE public.os_service_i18n OWNER TO postgres;

--
-- Name: os_service_registry; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.os_service_registry (
    id character varying(100) DEFAULT public.gen_nano_id('os_service_registry'::text) NOT NULL,
    service_key text,
    app_id text NOT NULL,
    kind text DEFAULT 'micro'::text NOT NULL,
    launch_url text NOT NULL,
    icon_url text,
    auth_mode text DEFAULT 'none'::text NOT NULL,
    sort_order integer DEFAULT 1000 NOT NULL,
    requires_central_admin boolean DEFAULT false NOT NULL,
    allowed_account_types jsonb DEFAULT '[]'::jsonb NOT NULL,
    allowed_display_role_keys jsonb DEFAULT '[]'::jsonb NOT NULL,
    allowed_company_codes jsonb DEFAULT '[]'::jsonb NOT NULL,
    allowed_tenant_role_names jsonb DEFAULT '[]'::jsonb NOT NULL,
    search_keywords jsonb DEFAULT '[]'::jsonb NOT NULL,
    is_enabled boolean DEFAULT true NOT NULL,
    created_by character varying(100),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_by character varying(100),
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    deleted_by character varying(100),
    deleted_at timestamp with time zone,
    is_deleted boolean DEFAULT false NOT NULL,
    environment_code text DEFAULT 'shared'::text NOT NULL
);


ALTER TABLE public.os_service_registry OWNER TO postgres;

--
-- Name: service_catalog_release; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.service_catalog_release (
    id character varying(100) DEFAULT public.gen_nano_id('service_catalog_release'::text) NOT NULL,
    source_provider text DEFAULT 'gitea'::text NOT NULL,
    repo_owner text NOT NULL,
    repo_name text NOT NULL,
    repo_full_name text NOT NULL,
    release_external_id text,
    release_tag text NOT NULL,
    release_name text,
    release_body text,
    release_page_url text,
    release_api_url text,
    tarball_url text,
    zipball_url text,
    manifest_path text DEFAULT 'theone-service.manifest.json'::text NOT NULL,
    manifest_status text DEFAULT 'missing'::text NOT NULL,
    manifest_error text,
    manifest_json jsonb DEFAULT '{}'::jsonb NOT NULL,
    service_slug text,
    service_key text,
    display_name_zh text,
    display_name_en text,
    icon_url text,
    auth_mode text,
    kind text,
    route_mode text,
    route_slug text,
    frontend_image text,
    frontend_internal_port integer,
    backend_image text,
    backend_internal_port integer,
    is_prerelease boolean DEFAULT false NOT NULL,
    is_draft boolean DEFAULT false NOT NULL,
    published_at timestamp with time zone,
    synced_at timestamp with time zone DEFAULT now() NOT NULL,
    created_by character varying(100),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_by character varying(100),
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    deleted_by character varying(100),
    deleted_at timestamp with time zone,
    is_deleted boolean DEFAULT false NOT NULL
);


ALTER TABLE public.service_catalog_release OWNER TO postgres;

--
-- Name: service_install_operation; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.service_install_operation (
    id character varying(100) DEFAULT public.gen_nano_id('service_install_operation'::text) NOT NULL,
    installation_id character varying(100),
    operation_type text NOT NULL,
    status text DEFAULT 'queued'::text NOT NULL,
    progress_percent integer DEFAULT 0 NOT NULL,
    current_step text,
    started_at timestamp with time zone,
    finished_at timestamp with time zone,
    error_code text,
    error_message text,
    recovery_hint text,
    rollback_status text DEFAULT 'not_required'::text NOT NULL,
    rollback_plan jsonb DEFAULT '{}'::jsonb NOT NULL,
    rollback_completed_at timestamp with time zone,
    metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
    created_by character varying(100),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_by character varying(100),
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    deleted_by character varying(100),
    deleted_at timestamp with time zone,
    is_deleted boolean DEFAULT false NOT NULL
);


ALTER TABLE public.service_install_operation OWNER TO postgres;

--
-- Name: service_install_operation_log; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.service_install_operation_log (
    id character varying(100) DEFAULT public.gen_nano_id('service_install_operation_log'::text) NOT NULL,
    operation_id character varying(100) NOT NULL,
    log_order integer DEFAULT 1 NOT NULL,
    level text DEFAULT 'info'::text NOT NULL,
    phase text,
    message text NOT NULL,
    details jsonb DEFAULT '{}'::jsonb NOT NULL,
    occurred_at timestamp with time zone DEFAULT now() NOT NULL,
    created_by character varying(100),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_by character varying(100),
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    deleted_by character varying(100),
    deleted_at timestamp with time zone,
    is_deleted boolean DEFAULT false NOT NULL
);


ALTER TABLE public.service_install_operation_log OWNER TO postgres;

--
-- Name: service_installation; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.service_installation (
    id character varying(100) DEFAULT public.gen_nano_id('service_installation'::text) NOT NULL,
    environment_code text NOT NULL,
    service_slug text NOT NULL,
    app_id text,
    service_key text,
    catalog_release_id character varying(100),
    desired_state text DEFAULT 'installed'::text NOT NULL,
    install_status text DEFAULT 'draft'::text NOT NULL,
    planned_launch_url text,
    install_values jsonb DEFAULT '{}'::jsonb NOT NULL,
    notes text,
    last_error text,
    created_by character varying(100),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_by character varying(100),
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    deleted_by character varying(100),
    deleted_at timestamp with time zone,
    is_deleted boolean DEFAULT false NOT NULL
);


ALTER TABLE public.service_installation OWNER TO postgres;

--
-- Name: service_route_binding; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.service_route_binding (
    id character varying(100) DEFAULT public.gen_nano_id('service_route_binding'::text) NOT NULL,
    installation_id character varying(100) NOT NULL,
    route_mode text DEFAULT 'port'::text NOT NULL,
    route_host text,
    route_path text,
    public_url text,
    ingress_provider text,
    binding_metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    created_by character varying(100),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_by character varying(100),
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    deleted_by character varying(100),
    deleted_at timestamp with time zone,
    is_deleted boolean DEFAULT false NOT NULL
);


ALTER TABLE public.service_route_binding OWNER TO postgres;

--
-- Name: service_runtime_allocation; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.service_runtime_allocation (
    id character varying(100) DEFAULT public.gen_nano_id('service_runtime_allocation'::text) NOT NULL,
    installation_id character varying(100),
    component text NOT NULL,
    runtime_name text,
    container_name text,
    internal_port integer,
    host_port integer,
    health_url text,
    health_status text DEFAULT 'unknown'::text NOT NULL,
    runtime_metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
    created_by character varying(100),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_by character varying(100),
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    deleted_by character varying(100),
    deleted_at timestamp with time zone,
    is_deleted boolean DEFAULT false NOT NULL
);


ALTER TABLE public.service_runtime_allocation OWNER TO postgres;

--
-- Name: tenant_db_change_log; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.tenant_db_change_log (
    id character varying(100) DEFAULT public.gen_nano_id('tenant_db_change_log'::text) NOT NULL,
    tenant_id character varying(100) NOT NULL,
    version bigint NOT NULL,
    action text NOT NULL,
    changed_by text,
    changed_at timestamp with time zone DEFAULT now() NOT NULL,
    before_data jsonb,
    after_data jsonb
);


ALTER TABLE public.tenant_db_change_log OWNER TO postgres;

--
-- Name: tenant_db_endpoint; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.tenant_db_endpoint (
    tenant_id character varying(100) NOT NULL,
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
    deleted_by text,
    site_code character varying(20) DEFAULT 'UAT'::character varying,
    CONSTRAINT ck_tenant_db_endpoint_credential_ref_nonempty CHECK ((length(TRIM(BOTH FROM credential_ref)) > 0)),
    CONSTRAINT ck_tenant_db_endpoint_pool_bounds CHECK (((pool_min >= 0) AND (pool_max >= 1) AND (pool_max >= pool_min))),
    CONSTRAINT ck_tenant_db_endpoint_timeout_positive CHECK ((connect_timeout_ms > 0)),
    CONSTRAINT ck_tenant_db_endpoint_version_positive CHECK ((version >= 1))
);


ALTER TABLE public.tenant_db_endpoint OWNER TO postgres;

--
-- Name: tenant_db_migration; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.tenant_db_migration (
    id character varying(64) NOT NULL,
    migration_name character varying(255) NOT NULL,
    migration_file character varying(255),
    status character varying(50) NOT NULL,
    started_at timestamp without time zone,
    completed_at timestamp without time zone,
    applied_by character varying(100),
    notes text
);


ALTER TABLE public.tenant_db_migration OWNER TO postgres;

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
-- Name: tenant_provision_saga; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.tenant_provision_saga (
    id character varying(100) DEFAULT public.gen_nano_id('tenant_provision_saga'::text) NOT NULL,
    saga_type character varying(50) NOT NULL,
    request_id character varying(100),
    tenant_id character varying(100),
    tenant_code character varying(50),
    company_code character varying(50),
    status public.tenant_provision_saga_status_enum DEFAULT 'running'::public.tenant_provision_saga_status_enum NOT NULL,
    current_step character varying(50),
    context_payload jsonb,
    last_error_code character varying(100),
    last_error_message text,
    retry_count integer DEFAULT 0 NOT NULL,
    started_at timestamp with time zone DEFAULT now() NOT NULL,
    completed_at timestamp with time zone,
    failed_at timestamp with time zone,
    created_by character varying(100),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_by character varying(100),
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    deleted_by character varying(100),
    deleted_at timestamp with time zone,
    is_deleted boolean DEFAULT false NOT NULL
);


ALTER TABLE public.tenant_provision_saga OWNER TO postgres;

--
-- Name: tenant_provision_saga_step; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.tenant_provision_saga_step (
    id character varying(100) DEFAULT public.gen_nano_id('tenant_provision_saga_step'::text) NOT NULL,
    saga_id character varying(100) NOT NULL,
    step_name character varying(50) NOT NULL,
    status public.tenant_provision_saga_step_status_enum DEFAULT 'pending'::public.tenant_provision_saga_step_status_enum NOT NULL,
    attempt_count integer DEFAULT 0 NOT NULL,
    idempotency_key character varying(200) NOT NULL,
    input_payload jsonb,
    output_payload jsonb,
    error_message text,
    started_at timestamp with time zone,
    completed_at timestamp with time zone,
    failed_at timestamp with time zone,
    created_by character varying(100),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_by character varying(100),
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    deleted_by character varying(100),
    deleted_at timestamp with time zone,
    is_deleted boolean DEFAULT false NOT NULL
);


ALTER TABLE public.tenant_provision_saga_step OWNER TO postgres;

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
    tenant_id character varying(100) NOT NULL,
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
-- Name: mq_delivery_attempt mq_delivery_attempt_pkey; Type: CONSTRAINT; Schema: mq; Owner: postgres
--

ALTER TABLE ONLY mq.mq_delivery_attempt
    ADD CONSTRAINT mq_delivery_attempt_pkey PRIMARY KEY (id);


--
-- Name: mq_inbox mq_inbox_pkey; Type: CONSTRAINT; Schema: mq; Owner: postgres
--

ALTER TABLE ONLY mq.mq_inbox
    ADD CONSTRAINT mq_inbox_pkey PRIMARY KEY (id);


--
-- Name: mq_message_log mq_message_log_pkey; Type: CONSTRAINT; Schema: mq; Owner: postgres
--

ALTER TABLE ONLY mq.mq_message_log
    ADD CONSTRAINT mq_message_log_pkey PRIMARY KEY (id);


--
-- Name: mq_message_log mq_message_log_request_id_key; Type: CONSTRAINT; Schema: mq; Owner: postgres
--

ALTER TABLE ONLY mq.mq_message_log
    ADD CONSTRAINT mq_message_log_request_id_key UNIQUE (request_id);


--
-- Name: mq_outbox mq_outbox_pkey; Type: CONSTRAINT; Schema: mq; Owner: postgres
--

ALTER TABLE ONLY mq.mq_outbox
    ADD CONSTRAINT mq_outbox_pkey PRIMARY KEY (id);


--
-- Name: mq_outbox mq_outbox_request_id_key; Type: CONSTRAINT; Schema: mq; Owner: postgres
--

ALTER TABLE ONLY mq.mq_outbox
    ADD CONSTRAINT mq_outbox_request_id_key UNIQUE (request_id);


--
-- Name: mq_processed_message mq_processed_message_pkey; Type: CONSTRAINT; Schema: mq; Owner: postgres
--

ALTER TABLE ONLY mq.mq_processed_message
    ADD CONSTRAINT mq_processed_message_pkey PRIMARY KEY (id);


--
-- Name: mq_request_log mq_request_log_pkey; Type: CONSTRAINT; Schema: mq; Owner: postgres
--

ALTER TABLE ONLY mq.mq_request_log
    ADD CONSTRAINT mq_request_log_pkey PRIMARY KEY (request_id);


--
-- Name: mq_delivery_attempt uq_mq_delivery_attempt; Type: CONSTRAINT; Schema: mq; Owner: postgres
--

ALTER TABLE ONLY mq.mq_delivery_attempt
    ADD CONSTRAINT uq_mq_delivery_attempt UNIQUE (message_log_id, attempt_no);


--
-- Name: mq_inbox uq_mq_inbox_consumer_request; Type: CONSTRAINT; Schema: mq; Owner: postgres
--

ALTER TABLE ONLY mq.mq_inbox
    ADD CONSTRAINT uq_mq_inbox_consumer_request UNIQUE (consumer_service, request_id);


--
-- Name: mq_processed_message uq_mq_processed_message; Type: CONSTRAINT; Schema: mq; Owner: postgres
--

ALTER TABLE ONLY mq.mq_processed_message
    ADD CONSTRAINT uq_mq_processed_message UNIQUE (consumer_service, request_id);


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
-- Name: os_service_i18n os_service_i18n_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.os_service_i18n
    ADD CONSTRAINT os_service_i18n_pkey PRIMARY KEY (id);


--
-- Name: os_service_registry os_service_registry_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.os_service_registry
    ADD CONSTRAINT os_service_registry_pkey PRIMARY KEY (id);


--
-- Name: service_catalog_release service_catalog_release_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.service_catalog_release
    ADD CONSTRAINT service_catalog_release_pkey PRIMARY KEY (id);


--
-- Name: service_install_operation_log service_install_operation_log_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.service_install_operation_log
    ADD CONSTRAINT service_install_operation_log_pkey PRIMARY KEY (id);


--
-- Name: service_install_operation service_install_operation_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.service_install_operation
    ADD CONSTRAINT service_install_operation_pkey PRIMARY KEY (id);


--
-- Name: service_installation service_installation_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.service_installation
    ADD CONSTRAINT service_installation_pkey PRIMARY KEY (id);


--
-- Name: service_route_binding service_route_binding_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.service_route_binding
    ADD CONSTRAINT service_route_binding_pkey PRIMARY KEY (id);


--
-- Name: service_runtime_allocation service_runtime_allocation_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.service_runtime_allocation
    ADD CONSTRAINT service_runtime_allocation_pkey PRIMARY KEY (id);


--
-- Name: tenant_db_change_log tenant_db_change_log_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tenant_db_change_log
    ADD CONSTRAINT tenant_db_change_log_pkey PRIMARY KEY (id);


--
-- Name: tenant_db_endpoint tenant_db_endpoint_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tenant_db_endpoint
    ADD CONSTRAINT tenant_db_endpoint_pkey PRIMARY KEY (tenant_id);


--
-- Name: tenant_db_migration tenant_db_migration_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tenant_db_migration
    ADD CONSTRAINT tenant_db_migration_pkey PRIMARY KEY (id);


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
-- Name: tenant_provision_saga tenant_provision_saga_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tenant_provision_saga
    ADD CONSTRAINT tenant_provision_saga_pkey PRIMARY KEY (id);


--
-- Name: tenant_provision_saga_step tenant_provision_saga_step_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tenant_provision_saga_step
    ADD CONSTRAINT tenant_provision_saga_step_pkey PRIMARY KEY (id);


--
-- Name: tenant_registry tenant_registry_company_code_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tenant_registry
    ADD CONSTRAINT tenant_registry_company_code_key UNIQUE (company_code);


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
-- Name: os_service_i18n uq_os_service_i18n_active; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.os_service_i18n
    ADD CONSTRAINT uq_os_service_i18n_active UNIQUE (service_id, locale, is_deleted);


--
-- Name: os_service_registry uq_os_service_registry_environment_app; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.os_service_registry
    ADD CONSTRAINT uq_os_service_registry_environment_app UNIQUE (environment_code, app_id);


--
-- Name: tenant_db_endpoint uq_tenant_endpoint; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tenant_db_endpoint
    ADD CONSTRAINT uq_tenant_endpoint UNIQUE (tenant_id);


--
-- Name: tenant_provision_saga_step uq_tenant_provision_saga_step; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tenant_provision_saga_step
    ADD CONSTRAINT uq_tenant_provision_saga_step UNIQUE (saga_id, step_name);


--
-- Name: tenant_provision_saga_step uq_tenant_provision_saga_step_idempotency; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tenant_provision_saga_step
    ADD CONSTRAINT uq_tenant_provision_saga_step_idempotency UNIQUE (idempotency_key);


--
-- Name: idx_mq_delivery_attempt_consumer_service_started_at; Type: INDEX; Schema: mq; Owner: postgres
--

CREATE INDEX idx_mq_delivery_attempt_consumer_service_started_at ON mq.mq_delivery_attempt USING btree (consumer_service, started_at DESC);


--
-- Name: idx_mq_delivery_attempt_message_log_id; Type: INDEX; Schema: mq; Owner: postgres
--

CREATE INDEX idx_mq_delivery_attempt_message_log_id ON mq.mq_delivery_attempt USING btree (message_log_id);


--
-- Name: idx_mq_inbox_process_status_last_received_at; Type: INDEX; Schema: mq; Owner: postgres
--

CREATE INDEX idx_mq_inbox_process_status_last_received_at ON mq.mq_inbox USING btree (process_status, last_received_at DESC);


--
-- Name: idx_mq_inbox_request_id; Type: INDEX; Schema: mq; Owner: postgres
--

CREATE INDEX idx_mq_inbox_request_id ON mq.mq_inbox USING btree (request_id);


--
-- Name: idx_mq_inbox_tenant_code_created_at; Type: INDEX; Schema: mq; Owner: postgres
--

CREATE INDEX idx_mq_inbox_tenant_code_created_at ON mq.mq_inbox USING btree (tenant_code, created_at DESC);


--
-- Name: idx_mq_message_log_business_object_id; Type: INDEX; Schema: mq; Owner: postgres
--

CREATE INDEX idx_mq_message_log_business_object_id ON mq.mq_message_log USING btree (business_object_id);


--
-- Name: idx_mq_message_log_correlation_id; Type: INDEX; Schema: mq; Owner: postgres
--

CREATE INDEX idx_mq_message_log_correlation_id ON mq.mq_message_log USING btree (correlation_id);


--
-- Name: idx_mq_message_log_event_name_created_at; Type: INDEX; Schema: mq; Owner: postgres
--

CREATE INDEX idx_mq_message_log_event_name_created_at ON mq.mq_message_log USING btree (event_name, created_at DESC);


--
-- Name: idx_mq_message_log_failed_only; Type: INDEX; Schema: mq; Owner: postgres
--

CREATE INDEX idx_mq_message_log_failed_only ON mq.mq_message_log USING btree (created_at DESC) WHERE (process_status = 'failed'::text);


--
-- Name: idx_mq_message_log_process_status_created_at; Type: INDEX; Schema: mq; Owner: postgres
--

CREATE INDEX idx_mq_message_log_process_status_created_at ON mq.mq_message_log USING btree (process_status, created_at DESC);


--
-- Name: idx_mq_message_log_request_id; Type: INDEX; Schema: mq; Owner: postgres
--

CREATE INDEX idx_mq_message_log_request_id ON mq.mq_message_log USING btree (request_id);


--
-- Name: idx_mq_message_log_source_service_created_at; Type: INDEX; Schema: mq; Owner: postgres
--

CREATE INDEX idx_mq_message_log_source_service_created_at ON mq.mq_message_log USING btree (source_service, created_at DESC);


--
-- Name: idx_mq_message_log_target_service_created_at; Type: INDEX; Schema: mq; Owner: postgres
--

CREATE INDEX idx_mq_message_log_target_service_created_at ON mq.mq_message_log USING btree (target_service, created_at DESC);


--
-- Name: idx_mq_message_log_tenant_code_created_at; Type: INDEX; Schema: mq; Owner: postgres
--

CREATE INDEX idx_mq_message_log_tenant_code_created_at ON mq.mq_message_log USING btree (tenant_code, created_at DESC);


--
-- Name: idx_mq_outbox_correlation_id; Type: INDEX; Schema: mq; Owner: postgres
--

CREATE INDEX idx_mq_outbox_correlation_id ON mq.mq_outbox USING btree (correlation_id);


--
-- Name: idx_mq_outbox_pending_only; Type: INDEX; Schema: mq; Owner: postgres
--

CREATE INDEX idx_mq_outbox_pending_only ON mq.mq_outbox USING btree (available_at, created_at) WHERE (publish_status = ANY (ARRAY['pending'::text, 'failed'::text]));


--
-- Name: idx_mq_outbox_polling; Type: INDEX; Schema: mq; Owner: postgres
--

CREATE INDEX idx_mq_outbox_polling ON mq.mq_outbox USING btree (publish_status, available_at, created_at) WHERE (publish_status = ANY (ARRAY['pending'::text, 'failed'::text]));


--
-- Name: idx_mq_outbox_request_id; Type: INDEX; Schema: mq; Owner: postgres
--

CREATE INDEX idx_mq_outbox_request_id ON mq.mq_outbox USING btree (request_id);


--
-- Name: idx_mq_outbox_tenant_code_created_at; Type: INDEX; Schema: mq; Owner: postgres
--

CREATE INDEX idx_mq_outbox_tenant_code_created_at ON mq.mq_outbox USING btree (tenant_code, created_at DESC);


--
-- Name: idx_mq_processed_message_consumer_request; Type: INDEX; Schema: mq; Owner: postgres
--

CREATE INDEX idx_mq_processed_message_consumer_request ON mq.mq_processed_message USING btree (consumer_service, request_id);


--
-- Name: idx_mq_request_log_correlation_id; Type: INDEX; Schema: mq; Owner: postgres
--

CREATE INDEX idx_mq_request_log_correlation_id ON mq.mq_request_log USING btree (correlation_id);


--
-- Name: idx_mq_request_log_created_at; Type: INDEX; Schema: mq; Owner: postgres
--

CREATE INDEX idx_mq_request_log_created_at ON mq.mq_request_log USING btree (created_at);


--
-- Name: idx_mq_request_log_status; Type: INDEX; Schema: mq; Owner: postgres
--

CREATE INDEX idx_mq_request_log_status ON mq.mq_request_log USING btree (status);


--
-- Name: idx_mq_request_log_tenant_code; Type: INDEX; Schema: mq; Owner: postgres
--

CREATE INDEX idx_mq_request_log_tenant_code ON mq.mq_request_log USING btree (tenant_code);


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
-- Name: idx_os_service_i18n_locale_active; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_os_service_i18n_locale_active ON public.os_service_i18n USING btree (locale, service_id) WHERE (deleted_at IS NULL);


--
-- Name: idx_os_service_registry_active; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_os_service_registry_active ON public.os_service_registry USING btree (sort_order, app_id) WHERE ((is_enabled = true) AND (deleted_at IS NULL));


--
-- Name: idx_os_service_registry_env_enabled_sort; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_os_service_registry_env_enabled_sort ON public.os_service_registry USING btree (environment_code, is_enabled, is_deleted, sort_order);


--
-- Name: idx_os_service_registry_env_service_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_os_service_registry_env_service_key ON public.os_service_registry USING btree (environment_code, service_key);


--
-- Name: idx_os_service_registry_service_key_active; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_os_service_registry_service_key_active ON public.os_service_registry USING btree (service_key) WHERE ((service_key IS NOT NULL) AND (is_enabled = true) AND (deleted_at IS NULL));


--
-- Name: idx_service_catalog_release_slug_active; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_service_catalog_release_slug_active ON public.service_catalog_release USING btree (service_slug, published_at DESC) WHERE (deleted_at IS NULL);


--
-- Name: idx_service_install_operation_installation_active; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_service_install_operation_installation_active ON public.service_install_operation USING btree (installation_id, created_at DESC) WHERE (deleted_at IS NULL);


--
-- Name: idx_service_install_operation_log_operation_active; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_service_install_operation_log_operation_active ON public.service_install_operation_log USING btree (operation_id, log_order, occurred_at) WHERE (deleted_at IS NULL);


--
-- Name: idx_service_install_operation_status_active; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_service_install_operation_status_active ON public.service_install_operation USING btree (status, rollback_status, created_at DESC) WHERE (deleted_at IS NULL);


--
-- Name: idx_service_installation_env_slug_active; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_service_installation_env_slug_active ON public.service_installation USING btree (environment_code, service_slug, created_at DESC) WHERE (deleted_at IS NULL);


--
-- Name: idx_service_installation_status_active; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_service_installation_status_active ON public.service_installation USING btree (install_status, desired_state) WHERE (deleted_at IS NULL);


--
-- Name: idx_service_route_binding_installation_active; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_service_route_binding_installation_active ON public.service_route_binding USING btree (installation_id, route_mode) WHERE (deleted_at IS NULL);


--
-- Name: idx_service_runtime_allocation_installation_active; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_service_runtime_allocation_installation_active ON public.service_runtime_allocation USING btree (installation_id, component) WHERE (deleted_at IS NULL);


--
-- Name: idx_tenant_db_change_log_tenant_changed_at; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_tenant_db_change_log_tenant_changed_at ON public.tenant_db_change_log USING btree (tenant_id, changed_at DESC);


--
-- Name: idx_tenant_db_endpoint_status; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_tenant_db_endpoint_status ON public.tenant_db_endpoint USING btree (status, is_deleted);


--
-- Name: idx_tenant_db_endpoint_tenant_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_tenant_db_endpoint_tenant_id ON public.tenant_db_endpoint USING btree (tenant_id);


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
-- Name: idx_tenant_provision_saga_company_code; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_tenant_provision_saga_company_code ON public.tenant_provision_saga USING btree (company_code);


--
-- Name: idx_tenant_provision_saga_request_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_tenant_provision_saga_request_id ON public.tenant_provision_saga USING btree (request_id);


--
-- Name: idx_tenant_provision_saga_status; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_tenant_provision_saga_status ON public.tenant_provision_saga USING btree (status);


--
-- Name: idx_tenant_provision_saga_step_name; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_tenant_provision_saga_step_name ON public.tenant_provision_saga_step USING btree (step_name);


--
-- Name: idx_tenant_provision_saga_step_saga_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_tenant_provision_saga_step_saga_id ON public.tenant_provision_saga_step USING btree (saga_id);


--
-- Name: idx_tenant_provision_saga_step_status; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_tenant_provision_saga_step_status ON public.tenant_provision_saga_step USING btree (status);


--
-- Name: idx_tenant_provision_saga_tenant_code; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_tenant_provision_saga_tenant_code ON public.tenant_provision_saga USING btree (tenant_code);


--
-- Name: idx_tenant_provision_saga_tenant_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_tenant_provision_saga_tenant_id ON public.tenant_provision_saga USING btree (tenant_id);


--
-- Name: idx_tenant_registry_company_code_active; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX idx_tenant_registry_company_code_active ON public.tenant_registry USING btree (company_code) WHERE (deleted_at IS NULL);


--
-- Name: idx_tenant_registry_tenant_db_name; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_tenant_registry_tenant_db_name ON public.tenant_registry USING btree (tenant_db_name);


--
-- Name: uq_service_catalog_release_source_repo_tag_active; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX uq_service_catalog_release_source_repo_tag_active ON public.service_catalog_release USING btree (source_provider, repo_full_name, release_tag) WHERE (is_deleted = false);


--
-- Name: mq_inbox trg_mq_inbox_set_updated_at; Type: TRIGGER; Schema: mq; Owner: postgres
--

CREATE TRIGGER trg_mq_inbox_set_updated_at BEFORE UPDATE ON mq.mq_inbox FOR EACH ROW EXECUTE FUNCTION mq.set_updated_at();


--
-- Name: mq_message_log trg_mq_message_log_set_updated_at; Type: TRIGGER; Schema: mq; Owner: postgres
--

CREATE TRIGGER trg_mq_message_log_set_updated_at BEFORE UPDATE ON mq.mq_message_log FOR EACH ROW EXECUTE FUNCTION mq.set_updated_at();


--
-- Name: mq_outbox trg_mq_outbox_set_updated_at; Type: TRIGGER; Schema: mq; Owner: postgres
--

CREATE TRIGGER trg_mq_outbox_set_updated_at BEFORE UPDATE ON mq.mq_outbox FOR EACH ROW EXECUTE FUNCTION mq.set_updated_at();


--
-- Name: mq_request_log trg_mq_request_log_updated_at; Type: TRIGGER; Schema: mq; Owner: postgres
--

CREATE TRIGGER trg_mq_request_log_updated_at BEFORE UPDATE ON mq.mq_request_log FOR EACH ROW EXECUTE FUNCTION mq.set_updated_at();


--
-- Name: mq_request_log trg_prevent_request_log_publish; Type: TRIGGER; Schema: mq; Owner: postgres
--

CREATE TRIGGER trg_prevent_request_log_publish BEFORE INSERT ON mq.mq_request_log FOR EACH ROW EXECUTE FUNCTION mq.prevent_request_log_publish();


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
-- Name: mq_delivery_attempt fk_mq_delivery_attempt_message_log; Type: FK CONSTRAINT; Schema: mq; Owner: postgres
--

ALTER TABLE ONLY mq.mq_delivery_attempt
    ADD CONSTRAINT fk_mq_delivery_attempt_message_log FOREIGN KEY (message_log_id) REFERENCES mq.mq_message_log(id) ON DELETE CASCADE;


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
-- Name: os_service_i18n fk_os_service_i18n_created_by; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.os_service_i18n
    ADD CONSTRAINT fk_os_service_i18n_created_by FOREIGN KEY (created_by) REFERENCES public.central_user(id) ON DELETE SET NULL;


--
-- Name: os_service_i18n fk_os_service_i18n_deleted_by; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.os_service_i18n
    ADD CONSTRAINT fk_os_service_i18n_deleted_by FOREIGN KEY (deleted_by) REFERENCES public.central_user(id) ON DELETE SET NULL;


--
-- Name: os_service_i18n fk_os_service_i18n_service_id; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.os_service_i18n
    ADD CONSTRAINT fk_os_service_i18n_service_id FOREIGN KEY (service_id) REFERENCES public.os_service_registry(id) ON DELETE CASCADE;


--
-- Name: os_service_i18n fk_os_service_i18n_updated_by; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.os_service_i18n
    ADD CONSTRAINT fk_os_service_i18n_updated_by FOREIGN KEY (updated_by) REFERENCES public.central_user(id) ON DELETE SET NULL;


--
-- Name: os_service_registry fk_os_service_registry_created_by; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.os_service_registry
    ADD CONSTRAINT fk_os_service_registry_created_by FOREIGN KEY (created_by) REFERENCES public.central_user(id) ON DELETE SET NULL;


--
-- Name: os_service_registry fk_os_service_registry_deleted_by; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.os_service_registry
    ADD CONSTRAINT fk_os_service_registry_deleted_by FOREIGN KEY (deleted_by) REFERENCES public.central_user(id) ON DELETE SET NULL;


--
-- Name: os_service_registry fk_os_service_registry_updated_by; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.os_service_registry
    ADD CONSTRAINT fk_os_service_registry_updated_by FOREIGN KEY (updated_by) REFERENCES public.central_user(id) ON DELETE SET NULL;


--
-- Name: service_catalog_release fk_service_catalog_release_created_by; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.service_catalog_release
    ADD CONSTRAINT fk_service_catalog_release_created_by FOREIGN KEY (created_by) REFERENCES public.central_user(id) ON DELETE SET NULL;


--
-- Name: service_catalog_release fk_service_catalog_release_deleted_by; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.service_catalog_release
    ADD CONSTRAINT fk_service_catalog_release_deleted_by FOREIGN KEY (deleted_by) REFERENCES public.central_user(id) ON DELETE SET NULL;


--
-- Name: service_catalog_release fk_service_catalog_release_updated_by; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.service_catalog_release
    ADD CONSTRAINT fk_service_catalog_release_updated_by FOREIGN KEY (updated_by) REFERENCES public.central_user(id) ON DELETE SET NULL;


--
-- Name: service_install_operation fk_service_install_operation_created_by; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.service_install_operation
    ADD CONSTRAINT fk_service_install_operation_created_by FOREIGN KEY (created_by) REFERENCES public.central_user(id) ON DELETE SET NULL;


--
-- Name: service_install_operation fk_service_install_operation_deleted_by; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.service_install_operation
    ADD CONSTRAINT fk_service_install_operation_deleted_by FOREIGN KEY (deleted_by) REFERENCES public.central_user(id) ON DELETE SET NULL;


--
-- Name: service_install_operation fk_service_install_operation_installation_id; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.service_install_operation
    ADD CONSTRAINT fk_service_install_operation_installation_id FOREIGN KEY (installation_id) REFERENCES public.service_installation(id) ON DELETE CASCADE;


--
-- Name: service_install_operation_log fk_service_install_operation_log_created_by; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.service_install_operation_log
    ADD CONSTRAINT fk_service_install_operation_log_created_by FOREIGN KEY (created_by) REFERENCES public.central_user(id) ON DELETE SET NULL;


--
-- Name: service_install_operation_log fk_service_install_operation_log_deleted_by; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.service_install_operation_log
    ADD CONSTRAINT fk_service_install_operation_log_deleted_by FOREIGN KEY (deleted_by) REFERENCES public.central_user(id) ON DELETE SET NULL;


--
-- Name: service_install_operation_log fk_service_install_operation_log_operation_id; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.service_install_operation_log
    ADD CONSTRAINT fk_service_install_operation_log_operation_id FOREIGN KEY (operation_id) REFERENCES public.service_install_operation(id) ON DELETE CASCADE;


--
-- Name: service_install_operation_log fk_service_install_operation_log_updated_by; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.service_install_operation_log
    ADD CONSTRAINT fk_service_install_operation_log_updated_by FOREIGN KEY (updated_by) REFERENCES public.central_user(id) ON DELETE SET NULL;


--
-- Name: service_install_operation fk_service_install_operation_updated_by; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.service_install_operation
    ADD CONSTRAINT fk_service_install_operation_updated_by FOREIGN KEY (updated_by) REFERENCES public.central_user(id) ON DELETE SET NULL;


--
-- Name: service_installation fk_service_installation_catalog_release_id; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.service_installation
    ADD CONSTRAINT fk_service_installation_catalog_release_id FOREIGN KEY (catalog_release_id) REFERENCES public.service_catalog_release(id) ON DELETE SET NULL;


--
-- Name: service_installation fk_service_installation_created_by; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.service_installation
    ADD CONSTRAINT fk_service_installation_created_by FOREIGN KEY (created_by) REFERENCES public.central_user(id) ON DELETE SET NULL;


--
-- Name: service_installation fk_service_installation_deleted_by; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.service_installation
    ADD CONSTRAINT fk_service_installation_deleted_by FOREIGN KEY (deleted_by) REFERENCES public.central_user(id) ON DELETE SET NULL;


--
-- Name: service_installation fk_service_installation_updated_by; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.service_installation
    ADD CONSTRAINT fk_service_installation_updated_by FOREIGN KEY (updated_by) REFERENCES public.central_user(id) ON DELETE SET NULL;


--
-- Name: service_route_binding fk_service_route_binding_created_by; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.service_route_binding
    ADD CONSTRAINT fk_service_route_binding_created_by FOREIGN KEY (created_by) REFERENCES public.central_user(id) ON DELETE SET NULL;


--
-- Name: service_route_binding fk_service_route_binding_deleted_by; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.service_route_binding
    ADD CONSTRAINT fk_service_route_binding_deleted_by FOREIGN KEY (deleted_by) REFERENCES public.central_user(id) ON DELETE SET NULL;


--
-- Name: service_route_binding fk_service_route_binding_installation_id; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.service_route_binding
    ADD CONSTRAINT fk_service_route_binding_installation_id FOREIGN KEY (installation_id) REFERENCES public.service_installation(id) ON DELETE CASCADE;


--
-- Name: service_route_binding fk_service_route_binding_updated_by; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.service_route_binding
    ADD CONSTRAINT fk_service_route_binding_updated_by FOREIGN KEY (updated_by) REFERENCES public.central_user(id) ON DELETE SET NULL;


--
-- Name: service_runtime_allocation fk_service_runtime_allocation_created_by; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.service_runtime_allocation
    ADD CONSTRAINT fk_service_runtime_allocation_created_by FOREIGN KEY (created_by) REFERENCES public.central_user(id) ON DELETE SET NULL;


--
-- Name: service_runtime_allocation fk_service_runtime_allocation_deleted_by; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.service_runtime_allocation
    ADD CONSTRAINT fk_service_runtime_allocation_deleted_by FOREIGN KEY (deleted_by) REFERENCES public.central_user(id) ON DELETE SET NULL;


--
-- Name: service_runtime_allocation fk_service_runtime_allocation_installation_id; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.service_runtime_allocation
    ADD CONSTRAINT fk_service_runtime_allocation_installation_id FOREIGN KEY (installation_id) REFERENCES public.service_installation(id) ON DELETE CASCADE;


--
-- Name: service_runtime_allocation fk_service_runtime_allocation_updated_by; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.service_runtime_allocation
    ADD CONSTRAINT fk_service_runtime_allocation_updated_by FOREIGN KEY (updated_by) REFERENCES public.central_user(id) ON DELETE SET NULL;


--
-- Name: tenant_db_change_log fk_tenant_db_change_log_tenant_id; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tenant_db_change_log
    ADD CONSTRAINT fk_tenant_db_change_log_tenant_id FOREIGN KEY (tenant_id) REFERENCES public.tenant_db_endpoint(tenant_id) ON DELETE CASCADE;


--
-- Name: tenant_db_endpoint fk_tenant_db_endpoint; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tenant_db_endpoint
    ADD CONSTRAINT fk_tenant_db_endpoint FOREIGN KEY (tenant_id) REFERENCES public.tenant_registry(id) ON DELETE CASCADE;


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
-- Name: tenant_db_endpoint tenant_db_endpoint_tenant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tenant_db_endpoint
    ADD CONSTRAINT tenant_db_endpoint_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES public.tenant_registry(id) ON DELETE CASCADE;


--
-- Name: tenant_license tenant_license_tenant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tenant_license
    ADD CONSTRAINT tenant_license_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES public.tenant_registry(id) ON DELETE CASCADE;


--
-- Name: tenant_provision_saga_step tenant_provision_saga_step_saga_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tenant_provision_saga_step
    ADD CONSTRAINT tenant_provision_saga_step_saga_id_fkey FOREIGN KEY (saga_id) REFERENCES public.tenant_provision_saga(id) ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--

\unrestrict vgted8soRzpmg2S4moLHfxBidbYanMl5gE47yjwpZMkjUpmQdvbRCwcR5rdaxEO

