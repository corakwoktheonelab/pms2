--
-- PostgreSQL database dump
--

\restrict b71T4kJKWXlldpOMwK8rkO4t5Po0GuJ86RHFRMGhPG394pVZUy5hZhaEl2LCEin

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
-- Name: BomDocumentStorageKind; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public."BomDocumentStorageKind" AS ENUM (
    'INLINE_JSON',
    'INLINE_TEXT',
    'EXTERNAL_URL',
    'OBJECT_STORAGE'
);


ALTER TYPE public."BomDocumentStorageKind" OWNER TO postgres;

--
-- Name: BomDocumentUploadStatus; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public."BomDocumentUploadStatus" AS ENUM (
    'PENDING_UPLOAD',
    'UPLOADED',
    'FAILED'
);


ALTER TYPE public."BomDocumentUploadStatus" OWNER TO postgres;

--
-- Name: BomType; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public."BomType" AS ENUM (
    'SBOM',
    'HBOM'
);


ALTER TYPE public."BomType" OWNER TO postgres;

--
-- Name: CaseSeverity; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public."CaseSeverity" AS ENUM (
    'CRITICAL',
    'HIGH',
    'MEDIUM'
);


ALTER TYPE public."CaseSeverity" OWNER TO postgres;

--
-- Name: CaseType; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public."CaseType" AS ENUM (
    'ACTIVELY_EXPLOITED_VULNERABILITY',
    'SEVERE_INCIDENT',
    'OTHER_VULNERABILITY'
);


ALTER TYPE public."CaseType" OWNER TO postgres;

--
-- Name: ProductMaintenanceLogType; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public."ProductMaintenanceLogType" AS ENUM (
    'SCAN',
    'TRIAGE',
    'MITIGATION',
    'SUBMISSION',
    'CUSTOMER_NOTICE',
    'ADVISORY'
);


ALTER TYPE public."ProductMaintenanceLogType" OWNER TO postgres;

--
-- Name: ReportArtifactType; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public."ReportArtifactType" AS ENUM (
    'EARLY_WARNING_24H',
    'NOTIFICATION_72H',
    'FINAL_REPORT',
    'USER_NOTIFICATION_DRAFT'
);


ALTER TYPE public."ReportArtifactType" OWNER TO postgres;

--
-- Name: ReportingClockType; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public."ReportingClockType" AS ENUM (
    'EARLY_WARNING_24H',
    'NOTIFICATION_72H',
    'FINAL_REPORT'
);


ALTER TYPE public."ReportingClockType" OWNER TO postgres;

--
-- Name: Tone; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public."Tone" AS ENUM (
    'NAVY',
    'TEAL',
    'ROSE',
    'AMBER',
    'GREEN'
);


ALTER TYPE public."Tone" OWNER TO postgres;

--
-- Name: WorkflowState; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public."WorkflowState" AS ENUM (
    'DONE',
    'ACTIVE',
    'PENDING',
    'NOT_NEEDED'
);


ALTER TYPE public."WorkflowState" OWNER TO postgres;

--
-- Name: account_type_enum; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public.account_type_enum AS ENUM (
    'central_admin',
    'tenant_admin',
    'tenant_user',
    'tenant_client'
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
-- Name: tenant_provision_saga_status_enum; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public.tenant_provision_saga_status_enum AS ENUM (
    'running',
    'completed',
    'failed'
);


ALTER TYPE public.tenant_provision_saga_status_enum OWNER TO postgres;

--
-- Name: tenant_provision_saga_step_status_enum; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public.tenant_provision_saga_step_status_enum AS ENUM (
    'pending',
    'in_progress',
    'completed',
    'failed'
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
DECLARE
  tid varchar(100);
  tcode varchar(32);
BEGIN
  tid := COALESCE(NEW.tenant_id, OLD.tenant_id);
  SELECT company_code INTO tcode FROM tenant_registry WHERE id = tid LIMIT 1;

  INSERT INTO tenant_db_change_log (
    tenant_id,
    tenant_code,
    version,
    action,
    changed_by,
    before_data,
    after_data
  ) VALUES (
    tid,
    tcode,
    COALESCE(NEW.version, OLD.version, 1),
    lower(TG_OP),
    COALESCE(NEW.updated_by, OLD.updated_by, 'system'),
    CASE WHEN TG_OP = 'INSERT' THEN NULL ELSE to_jsonb(OLD) END,
    CASE WHEN TG_OP = 'DELETE' THEN NULL ELSE to_jsonb(NEW) END
  );
  RETURN COALESCE(NEW, OLD);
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
    is_deleted boolean DEFAULT false NOT NULL,
    tenant_seq bigint,
    office_phone text,
    office_ext text,
    mobile_phone text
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
-- Name: auth_session; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.auth_session (
    session_id text NOT NULL,
    login_id text NOT NULL,
    email text NOT NULL,
    company_code text NOT NULL,
    issued_at timestamp with time zone DEFAULT now() NOT NULL,
    last_activity_at timestamp with time zone DEFAULT now() NOT NULL,
    expires_at timestamp with time zone NOT NULL,
    revoked boolean DEFAULT false NOT NULL,
    revoked_at timestamp with time zone
);


ALTER TABLE public.auth_session OWNER TO postgres;

--
-- Name: bom_baseline; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.bom_baseline (
    id text NOT NULL,
    tenant_id text NOT NULL,
    product_family_id text NOT NULL,
    baseline_type public."BomType" NOT NULL,
    name text NOT NULL,
    status text NOT NULL,
    mapping_quality text NOT NULL,
    coverage_summary text,
    last_upload_at timestamp with time zone,
    last_scan_at timestamp with time zone,
    owner_team text,
    notes text,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone NOT NULL
);


ALTER TABLE public.bom_baseline OWNER TO postgres;

--
-- Name: bom_baseline_component; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.bom_baseline_component (
    id text NOT NULL,
    tenant_id text NOT NULL,
    bom_baseline_id text NOT NULL,
    component_name text NOT NULL,
    component_version text,
    component_type text
);


ALTER TABLE public.bom_baseline_component OWNER TO postgres;

--
-- Name: bom_baseline_exception; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.bom_baseline_exception (
    id text NOT NULL,
    tenant_id text NOT NULL,
    bom_baseline_id text NOT NULL,
    exception_type text NOT NULL,
    summary text NOT NULL,
    status text NOT NULL,
    owner text,
    opened_at timestamp with time zone,
    closed_at timestamp with time zone
);


ALTER TABLE public.bom_baseline_exception OWNER TO postgres;

--
-- Name: bom_baseline_release; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.bom_baseline_release (
    id text NOT NULL,
    tenant_id text NOT NULL,
    bom_baseline_id text NOT NULL,
    product_release_id text NOT NULL
);


ALTER TABLE public.bom_baseline_release OWNER TO postgres;

--
-- Name: bom_document; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.bom_document (
    id text NOT NULL,
    tenant_id text NOT NULL,
    product_release_id text,
    bom_baseline_id text,
    document_kind public."BomType" NOT NULL,
    storage_kind public."BomDocumentStorageKind" NOT NULL,
    file_name text,
    content_type text,
    document_format text,
    raw_json jsonb,
    raw_text text,
    source_url text,
    checksum_sha256 text,
    size_bytes integer,
    external_reference text,
    scanner_status text,
    scanner_summary text,
    last_scanned_at timestamp with time zone,
    notes text,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone NOT NULL,
    original_file_name text,
    mime_type text,
    bucket_name text,
    object_key text,
    etag text,
    upload_status public."BomDocumentUploadStatus" DEFAULT 'UPLOADED'::public."BomDocumentUploadStatus" NOT NULL,
    uploaded_at timestamp with time zone
);


ALTER TABLE public.bom_document OWNER TO postgres;

--
-- Name: bom_document_scan_run; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.bom_document_scan_run (
    id text NOT NULL,
    tenant_id text NOT NULL,
    bom_document_id text NOT NULL,
    requested_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    completed_at timestamp with time zone,
    status text NOT NULL,
    scanner_base_url text,
    response_payload jsonb,
    error_message text
);


ALTER TABLE public.bom_document_scan_run OWNER TO postgres;

--
-- Name: bom_scan_log; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.bom_scan_log (
    id text NOT NULL,
    tenant_id text NOT NULL,
    bom_baseline_id text NOT NULL,
    scanned_at timestamp with time zone NOT NULL,
    status text NOT NULL,
    summary text NOT NULL,
    tone public."Tone" NOT NULL
);


ALTER TABLE public.bom_scan_log OWNER TO postgres;

--
-- Name: case_bom_baseline; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.case_bom_baseline (
    id text NOT NULL,
    tenant_id text NOT NULL,
    security_case_id text NOT NULL,
    bom_baseline_id text NOT NULL
);


ALTER TABLE public.case_bom_baseline OWNER TO postgres;

--
-- Name: case_cra_decision; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.case_cra_decision (
    id text NOT NULL,
    tenant_id text NOT NULL,
    security_case_id text NOT NULL,
    classification text NOT NULL,
    reportable boolean NOT NULL,
    rationale text NOT NULL,
    evidence text NOT NULL,
    approved_by text,
    decided_at timestamp with time zone,
    awareness_locked_at timestamp with time zone
);


ALTER TABLE public.case_cra_decision OWNER TO postgres;

--
-- Name: case_product_release; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.case_product_release (
    id text NOT NULL,
    tenant_id text NOT NULL,
    security_case_id text NOT NULL,
    product_release_id text NOT NULL
);


ALTER TABLE public.case_product_release OWNER TO postgres;

--
-- Name: case_public_advisory; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.case_public_advisory (
    id text NOT NULL,
    tenant_id text NOT NULL,
    security_case_id text NOT NULL,
    state public."WorkflowState" NOT NULL,
    owner text NOT NULL,
    audience text NOT NULL,
    channel text NOT NULL,
    target_release text,
    published_at timestamp with time zone,
    published_text text,
    rollout_status text,
    detail text NOT NULL
);


ALTER TABLE public.case_public_advisory OWNER TO postgres;

--
-- Name: case_reference; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.case_reference (
    id text NOT NULL,
    tenant_id text NOT NULL,
    security_case_id text NOT NULL,
    reference_text text NOT NULL,
    reference_url text
);


ALTER TABLE public.case_reference OWNER TO postgres;

--
-- Name: case_reporting_clock; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.case_reporting_clock (
    id text NOT NULL,
    tenant_id text NOT NULL,
    security_case_id text NOT NULL,
    clock_type public."ReportingClockType" NOT NULL,
    state public."WorkflowState" NOT NULL,
    owner text NOT NULL,
    due_at timestamp with time zone,
    due_text text,
    completed_at timestamp with time zone,
    detail text NOT NULL
);


ALTER TABLE public.case_reporting_clock OWNER TO postgres;

--
-- Name: case_timeline_event; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.case_timeline_event (
    id text NOT NULL,
    tenant_id text NOT NULL,
    security_case_id text NOT NULL,
    event_at timestamp with time zone NOT NULL,
    title text NOT NULL,
    detail text NOT NULL,
    tone public."Tone" NOT NULL
);


ALTER TABLE public.case_timeline_event OWNER TO postgres;

--
-- Name: case_user_notification; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.case_user_notification (
    id text NOT NULL,
    tenant_id text NOT NULL,
    security_case_id text NOT NULL,
    state public."WorkflowState" NOT NULL,
    owner text NOT NULL,
    target text NOT NULL,
    channel text NOT NULL,
    due_at timestamp with time zone,
    due_text text,
    completed_at timestamp with time zone,
    approved_by text,
    detail text NOT NULL
);


ALTER TABLE public.case_user_notification OWNER TO postgres;

--
-- Name: case_workflow_stage; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.case_workflow_stage (
    id text NOT NULL,
    tenant_id text NOT NULL,
    security_case_id text NOT NULL,
    stage_key text NOT NULL,
    label text NOT NULL,
    state public."WorkflowState" NOT NULL,
    owner text NOT NULL,
    detail text NOT NULL,
    due_text text,
    completed_at timestamp with time zone,
    evidence text,
    sort_order integer DEFAULT 0 NOT NULL
);


ALTER TABLE public.case_workflow_stage OWNER TO postgres;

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
    ip_address character varying(50),
    central_user_id character varying(100),
    user_agent text,
    login_at timestamp with time zone DEFAULT now() NOT NULL,
    success boolean NOT NULL,
    failure_reason text,
    created_by character varying(100),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    attempted_company_code text,
    attempted_account public.citext
);


ALTER TABLE public.central_login_history OWNER TO postgres;

--
-- Name: central_user; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.central_user (
    id character varying(100) DEFAULT public.gen_nano_id('central_user'::text) NOT NULL,
    login_id character varying(100),
    username text NOT NULL,
    email text NOT NULL,
    display_name text,
    role public.central_user_role_enum DEFAULT 'superadmin'::public.central_user_role_enum NOT NULL,
    status public.central_user_status_enum DEFAULT 'active'::public.central_user_status_enum NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    deleted_at timestamp with time zone,
    created_by character varying(100),
    updated_by character varying(100),
    deleted_by character varying(100),
    is_deleted boolean DEFAULT false NOT NULL,
    company_code text DEFAULT 'GLOBAL'::text NOT NULL,
    full_name text,
    phone_number text,
    tenant_id character varying(100),
    mfa_enabled boolean DEFAULT false NOT NULL,
    failed_attempts integer DEFAULT 0 NOT NULL,
    locked_at timestamp with time zone,
    administrative_privileges jsonb,
    notes text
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
    l.id AS login_id,
    l.company_code,
    l.account_type,
    l.email AS login_email,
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
-- Name: cra_service_schema_version; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.cra_service_schema_version (
    service_key text NOT NULL,
    scope_key text NOT NULL,
    migration_name text NOT NULL,
    checksum_sha256 text NOT NULL,
    applied_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    applied_by text,
    notes text
);


ALTER TABLE public.cra_service_schema_version OWNER TO postgres;

--
-- Name: cra_user_tenant_access; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.cra_user_tenant_access (
    id text NOT NULL,
    user_email text NOT NULL,
    user_sub text,
    source_company_code text,
    account_type text,
    target_company_code text NOT NULL,
    access_role text,
    is_default boolean DEFAULT false NOT NULL,
    status text DEFAULT 'active'::text NOT NULL,
    notes text,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.cra_user_tenant_access OWNER TO postgres;

--
-- Name: evidence_item; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.evidence_item (
    id text NOT NULL,
    tenant_id text NOT NULL,
    security_case_id text NOT NULL,
    product_release_id text,
    title text NOT NULL,
    evidence_type text NOT NULL,
    status text NOT NULL,
    owner text NOT NULL,
    updated_at timestamp with time zone NOT NULL,
    source text,
    summary text
);


ALTER TABLE public.evidence_item OWNER TO postgres;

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
-- Name: monitor_service_edge; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.monitor_service_edge (
    edge_id text NOT NULL,
    source_node_id text NOT NULL,
    target_node_id text NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    sort_order integer DEFAULT 100 NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_by text DEFAULT 'system'::text NOT NULL
);


ALTER TABLE public.monitor_service_edge OWNER TO postgres;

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
-- Name: monitor_service_target; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.monitor_service_target (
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
    CONSTRAINT monitor_service_target_check_type_check CHECK ((check_type = ANY (ARRAY['http'::text, 'tcp'::text])))
);


ALTER TABLE public.monitor_service_target OWNER TO postgres;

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
    environment_code text
);


ALTER TABLE public.os_service_registry OWNER TO postgres;

--
-- Name: product_family; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.product_family (
    id text NOT NULL,
    tenant_id text NOT NULL,
    code text NOT NULL,
    name text NOT NULL,
    category text NOT NULL,
    owner_team text,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone NOT NULL
);


ALTER TABLE public.product_family OWNER TO postgres;

--
-- Name: product_maintenance_log; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.product_maintenance_log (
    id text NOT NULL,
    tenant_id text NOT NULL,
    product_release_id text NOT NULL,
    logged_at timestamp with time zone NOT NULL,
    log_type public."ProductMaintenanceLogType" NOT NULL,
    title text NOT NULL,
    detail text NOT NULL,
    owner text NOT NULL,
    tone public."Tone" NOT NULL
);


ALTER TABLE public.product_maintenance_log OWNER TO postgres;

--
-- Name: product_release; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.product_release (
    id text NOT NULL,
    tenant_id text NOT NULL,
    product_family_id text NOT NULL,
    model text NOT NULL,
    variant text NOT NULL,
    release_version text NOT NULL,
    support_status text NOT NULL,
    region text,
    owner_team text,
    customer_deployments_count integer,
    customer_deployments_text text,
    exposure_summary text,
    evidence_readiness_percent integer,
    notes text,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone NOT NULL
);


ALTER TABLE public.product_release OWNER TO postgres;

--
-- Name: product_timeline_event; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.product_timeline_event (
    id text NOT NULL,
    tenant_id text NOT NULL,
    product_release_id text NOT NULL,
    event_at timestamp with time zone NOT NULL,
    title text NOT NULL,
    detail text NOT NULL,
    tone public."Tone" NOT NULL
);


ALTER TABLE public.product_timeline_event OWNER TO postgres;

--
-- Name: report_artifact; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.report_artifact (
    id text NOT NULL,
    tenant_id text NOT NULL,
    security_case_id text NOT NULL,
    report_type public."ReportArtifactType" NOT NULL,
    status text NOT NULL,
    deadline_text text,
    deadline_at timestamp with time zone,
    authority_scope text,
    owner text NOT NULL,
    package_readiness text,
    summary text,
    submitted_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone NOT NULL
);


ALTER TABLE public.report_artifact OWNER TO postgres;

--
-- Name: report_narrative_block; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.report_narrative_block (
    id text NOT NULL,
    tenant_id text NOT NULL,
    report_artifact_id text NOT NULL,
    title text NOT NULL,
    body text NOT NULL,
    sort_order integer DEFAULT 0 NOT NULL
);


ALTER TABLE public.report_narrative_block OWNER TO postgres;

--
-- Name: report_required_field; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.report_required_field (
    id text NOT NULL,
    tenant_id text NOT NULL,
    report_artifact_id text NOT NULL,
    label text NOT NULL,
    required boolean DEFAULT true NOT NULL,
    sort_order integer DEFAULT 0 NOT NULL
);


ALTER TABLE public.report_required_field OWNER TO postgres;

--
-- Name: report_timeline_event; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.report_timeline_event (
    id text NOT NULL,
    tenant_id text NOT NULL,
    report_artifact_id text NOT NULL,
    event_at timestamp with time zone NOT NULL,
    title text NOT NULL,
    detail text NOT NULL,
    tone public."Tone" NOT NULL
);


ALTER TABLE public.report_timeline_event OWNER TO postgres;

--
-- Name: security_case; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.security_case (
    id text NOT NULL,
    tenant_id text NOT NULL,
    product_family_id text,
    case_key text NOT NULL,
    vulnerability_id text,
    severity public."CaseSeverity" NOT NULL,
    status text NOT NULL,
    reportability_status text NOT NULL,
    awareness_at timestamp with time zone,
    awareness_locked_at timestamp with time zone,
    triage_at timestamp with time zone,
    next_statutory_deadline_text text,
    owner_team text,
    case_type public."CaseType" NOT NULL,
    discovery_source text,
    exploitability_summary text,
    customer_impact_summary text,
    mitigation_plan text,
    workaround text,
    communication_status text,
    authority_status text,
    evidence_status text,
    next_action text,
    next_due_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone NOT NULL
);


ALTER TABLE public.security_case OWNER TO postgres;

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
-- Name: service_file_asset; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.service_file_asset (
    id text DEFAULT public.gen_nano_id('service_file_asset'::text) NOT NULL,
    service_key text NOT NULL,
    company_code text NOT NULL,
    owner_user_id text,
    owner_email text,
    auth_mode text DEFAULT 'service'::text NOT NULL,
    resource_type text NOT NULL,
    document_kind text,
    status text DEFAULT 'PENDING_UPLOAD'::text NOT NULL,
    bucket_name text NOT NULL,
    object_key text NOT NULL,
    original_file_name text NOT NULL,
    content_type text,
    declared_size_bytes bigint,
    actual_size_bytes bigint,
    checksum_sha256 text,
    metadata_json jsonb DEFAULT '{}'::jsonb NOT NULL,
    completed_at timestamp with time zone,
    created_by text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_by text,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    deleted_by text,
    deleted_at timestamp with time zone,
    is_deleted boolean DEFAULT false NOT NULL
);


ALTER TABLE public.service_file_asset OWNER TO postgres;

--
-- Name: service_file_upload_session; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.service_file_upload_session (
    id text DEFAULT public.gen_nano_id('service_file_upload_session'::text) NOT NULL,
    asset_id text NOT NULL,
    service_key text NOT NULL,
    company_code text NOT NULL,
    status text DEFAULT 'OPEN'::text NOT NULL,
    expires_at timestamp with time zone NOT NULL,
    completed_at timestamp with time zone,
    request_payload_json jsonb DEFAULT '{}'::jsonb NOT NULL,
    validation_error text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.service_file_upload_session OWNER TO postgres;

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
-- Name: submission_log; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.submission_log (
    id text NOT NULL,
    tenant_id text NOT NULL,
    security_case_id text NOT NULL,
    report_artifact_id text,
    artefact_type text NOT NULL,
    destination text NOT NULL,
    submitted_at timestamp with time zone,
    submitted_text text,
    acknowledged_at timestamp with time zone,
    acknowledged_text text,
    receipt_id text,
    status text NOT NULL,
    owner text NOT NULL,
    notes text
);


ALTER TABLE public.submission_log OWNER TO postgres;

--
-- Name: tenant; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.tenant (
    id text NOT NULL,
    company_code text NOT NULL,
    name text NOT NULL,
    status text NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone NOT NULL
);


ALTER TABLE public.tenant OWNER TO postgres;

--
-- Name: tenant_db_change_log; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.tenant_db_change_log (
    id character varying(100) DEFAULT public.gen_nano_id('tenant_db_change_log'::text) NOT NULL,
    tenant_code character varying(32),
    version bigint NOT NULL,
    action text NOT NULL,
    changed_by text,
    changed_at timestamp with time zone DEFAULT now() NOT NULL,
    before_data jsonb,
    after_data jsonb,
    tenant_id character varying(100)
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
    tenant_id character varying(100) NOT NULL,
    site_code character varying(20) DEFAULT 'UAT'::character varying,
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
    id character varying(100) DEFAULT public.gen_nano_id('tenant_user_approval'::text) NOT NULL,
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
-- Name: upload_grouping; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.upload_grouping (
    id text NOT NULL,
    tenant_id text NOT NULL,
    product_family_id text NOT NULL,
    category text NOT NULL,
    owner text NOT NULL,
    note text
);


ALTER TABLE public.upload_grouping OWNER TO postgres;

--
-- Name: upload_grouping_release; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.upload_grouping_release (
    id text NOT NULL,
    tenant_id text NOT NULL,
    upload_grouping_id text NOT NULL,
    product_release_id text NOT NULL
);


ALTER TABLE public.upload_grouping_release OWNER TO postgres;

--
-- Name: upload_job; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.upload_job (
    id text NOT NULL,
    tenant_id text NOT NULL,
    upload_product_list_id text,
    upload_grouping_id text,
    upload_type public."BomType" NOT NULL,
    file_name text NOT NULL,
    status text NOT NULL,
    uploaded_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    owner text NOT NULL,
    summary text
);


ALTER TABLE public.upload_job OWNER TO postgres;

--
-- Name: upload_product_list; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.upload_product_list (
    id text NOT NULL,
    tenant_id text NOT NULL,
    label text NOT NULL,
    owner text NOT NULL,
    summary text
);


ALTER TABLE public.upload_product_list OWNER TO postgres;

--
-- Name: upload_product_list_grouping; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.upload_product_list_grouping (
    id text NOT NULL,
    tenant_id text NOT NULL,
    upload_product_list_id text NOT NULL,
    upload_grouping_id text NOT NULL
);


ALTER TABLE public.upload_product_list_grouping OWNER TO postgres;

--
-- Name: upload_product_list_item; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.upload_product_list_item (
    id text NOT NULL,
    tenant_id text NOT NULL,
    upload_product_list_id text NOT NULL,
    product_release_id text NOT NULL
);


ALTER TABLE public.upload_product_list_item OWNER TO postgres;

--
-- Name: workspace_preference; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.workspace_preference (
    id text NOT NULL,
    tenant_id text,
    scope text NOT NULL,
    key text NOT NULL,
    value jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone NOT NULL
);


ALTER TABLE public.workspace_preference OWNER TO postgres;

--
-- Name: id_sequence_tracker id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.id_sequence_tracker ALTER COLUMN id SET DEFAULT nextval('public.id_sequence_tracker_id_seq'::regclass);


--
-- Name: monitor_alert_log id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.monitor_alert_log ALTER COLUMN id SET DEFAULT nextval('public.monitor_alert_log_id_seq'::regclass);


--
-- Name: auth_session auth_session_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.auth_session
    ADD CONSTRAINT auth_session_pkey PRIMARY KEY (session_id);


--
-- Name: bom_baseline_component bom_baseline_component_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.bom_baseline_component
    ADD CONSTRAINT bom_baseline_component_pkey PRIMARY KEY (id);


--
-- Name: bom_baseline_exception bom_baseline_exception_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.bom_baseline_exception
    ADD CONSTRAINT bom_baseline_exception_pkey PRIMARY KEY (id);


--
-- Name: bom_baseline bom_baseline_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.bom_baseline
    ADD CONSTRAINT bom_baseline_pkey PRIMARY KEY (id);


--
-- Name: bom_baseline_release bom_baseline_release_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.bom_baseline_release
    ADD CONSTRAINT bom_baseline_release_pkey PRIMARY KEY (id);


--
-- Name: bom_document bom_document_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.bom_document
    ADD CONSTRAINT bom_document_pkey PRIMARY KEY (id);


--
-- Name: bom_document_scan_run bom_document_scan_run_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.bom_document_scan_run
    ADD CONSTRAINT bom_document_scan_run_pkey PRIMARY KEY (id);


--
-- Name: bom_scan_log bom_scan_log_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.bom_scan_log
    ADD CONSTRAINT bom_scan_log_pkey PRIMARY KEY (id);


--
-- Name: case_bom_baseline case_bom_baseline_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.case_bom_baseline
    ADD CONSTRAINT case_bom_baseline_pkey PRIMARY KEY (id);


--
-- Name: case_cra_decision case_cra_decision_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.case_cra_decision
    ADD CONSTRAINT case_cra_decision_pkey PRIMARY KEY (id);


--
-- Name: case_product_release case_product_release_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.case_product_release
    ADD CONSTRAINT case_product_release_pkey PRIMARY KEY (id);


--
-- Name: case_public_advisory case_public_advisory_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.case_public_advisory
    ADD CONSTRAINT case_public_advisory_pkey PRIMARY KEY (id);


--
-- Name: case_reference case_reference_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.case_reference
    ADD CONSTRAINT case_reference_pkey PRIMARY KEY (id);


--
-- Name: case_reporting_clock case_reporting_clock_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.case_reporting_clock
    ADD CONSTRAINT case_reporting_clock_pkey PRIMARY KEY (id);


--
-- Name: case_timeline_event case_timeline_event_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.case_timeline_event
    ADD CONSTRAINT case_timeline_event_pkey PRIMARY KEY (id);


--
-- Name: case_user_notification case_user_notification_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.case_user_notification
    ADD CONSTRAINT case_user_notification_pkey PRIMARY KEY (id);


--
-- Name: case_workflow_stage case_workflow_stage_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.case_workflow_stage
    ADD CONSTRAINT case_workflow_stage_pkey PRIMARY KEY (id);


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
-- Name: central_user central_user_email_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.central_user
    ADD CONSTRAINT central_user_email_key UNIQUE (email);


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
-- Name: cra_service_schema_version cra_service_schema_version_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.cra_service_schema_version
    ADD CONSTRAINT cra_service_schema_version_pkey PRIMARY KEY (service_key, scope_key, migration_name);


--
-- Name: cra_user_tenant_access cra_user_tenant_access_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.cra_user_tenant_access
    ADD CONSTRAINT cra_user_tenant_access_pkey PRIMARY KEY (id);


--
-- Name: evidence_item evidence_item_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.evidence_item
    ADD CONSTRAINT evidence_item_pkey PRIMARY KEY (id);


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
-- Name: login login_email_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.login
    ADD CONSTRAINT login_email_key UNIQUE (email);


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
-- Name: monitor_service_edge monitor_service_edge_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.monitor_service_edge
    ADD CONSTRAINT monitor_service_edge_pkey PRIMARY KEY (edge_id);


--
-- Name: monitor_service_edge_profile monitor_service_edge_profile_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.monitor_service_edge_profile
    ADD CONSTRAINT monitor_service_edge_profile_pkey PRIMARY KEY (profile_code, edge_id);


--
-- Name: monitor_service_target monitor_service_target_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.monitor_service_target
    ADD CONSTRAINT monitor_service_target_pkey PRIMARY KEY (node_id);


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
-- Name: os_service_registry os_service_registry_app_id_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.os_service_registry
    ADD CONSTRAINT os_service_registry_app_id_key UNIQUE (app_id);


--
-- Name: os_service_registry os_service_registry_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.os_service_registry
    ADD CONSTRAINT os_service_registry_pkey PRIMARY KEY (id);


--
-- Name: product_family product_family_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.product_family
    ADD CONSTRAINT product_family_pkey PRIMARY KEY (id);


--
-- Name: product_maintenance_log product_maintenance_log_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.product_maintenance_log
    ADD CONSTRAINT product_maintenance_log_pkey PRIMARY KEY (id);


--
-- Name: product_release product_release_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.product_release
    ADD CONSTRAINT product_release_pkey PRIMARY KEY (id);


--
-- Name: product_timeline_event product_timeline_event_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.product_timeline_event
    ADD CONSTRAINT product_timeline_event_pkey PRIMARY KEY (id);


--
-- Name: report_artifact report_artifact_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.report_artifact
    ADD CONSTRAINT report_artifact_pkey PRIMARY KEY (id);


--
-- Name: report_narrative_block report_narrative_block_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.report_narrative_block
    ADD CONSTRAINT report_narrative_block_pkey PRIMARY KEY (id);


--
-- Name: report_required_field report_required_field_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.report_required_field
    ADD CONSTRAINT report_required_field_pkey PRIMARY KEY (id);


--
-- Name: report_timeline_event report_timeline_event_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.report_timeline_event
    ADD CONSTRAINT report_timeline_event_pkey PRIMARY KEY (id);


--
-- Name: security_case security_case_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.security_case
    ADD CONSTRAINT security_case_pkey PRIMARY KEY (id);


--
-- Name: service_catalog_release service_catalog_release_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.service_catalog_release
    ADD CONSTRAINT service_catalog_release_pkey PRIMARY KEY (id);


--
-- Name: service_file_asset service_file_asset_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.service_file_asset
    ADD CONSTRAINT service_file_asset_pkey PRIMARY KEY (id);


--
-- Name: service_file_upload_session service_file_upload_session_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.service_file_upload_session
    ADD CONSTRAINT service_file_upload_session_pkey PRIMARY KEY (id);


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
-- Name: submission_log submission_log_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.submission_log
    ADD CONSTRAINT submission_log_pkey PRIMARY KEY (id);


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
-- Name: tenant_db_endpoint tenant_db_endpoint_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tenant_db_endpoint
    ADD CONSTRAINT tenant_db_endpoint_pkey PRIMARY KEY (tenant_id);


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
-- Name: tenant tenant_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tenant
    ADD CONSTRAINT tenant_pkey PRIMARY KEY (id);


--
-- Name: tenant_provision_saga tenant_provision_saga_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tenant_provision_saga
    ADD CONSTRAINT tenant_provision_saga_pkey PRIMARY KEY (id);


--
-- Name: tenant_provision_saga_step tenant_provision_saga_step_idempotency_key_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tenant_provision_saga_step
    ADD CONSTRAINT tenant_provision_saga_step_idempotency_key_key UNIQUE (idempotency_key);


--
-- Name: tenant_provision_saga_step tenant_provision_saga_step_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tenant_provision_saga_step
    ADD CONSTRAINT tenant_provision_saga_step_pkey PRIMARY KEY (id);


--
-- Name: tenant_provision_saga_step tenant_provision_saga_step_saga_id_step_name_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tenant_provision_saga_step
    ADD CONSTRAINT tenant_provision_saga_step_saga_id_step_name_key UNIQUE (saga_id, step_name);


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
-- Name: upload_grouping upload_grouping_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.upload_grouping
    ADD CONSTRAINT upload_grouping_pkey PRIMARY KEY (id);


--
-- Name: upload_grouping_release upload_grouping_release_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.upload_grouping_release
    ADD CONSTRAINT upload_grouping_release_pkey PRIMARY KEY (id);


--
-- Name: upload_job upload_job_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.upload_job
    ADD CONSTRAINT upload_job_pkey PRIMARY KEY (id);


--
-- Name: upload_product_list_grouping upload_product_list_grouping_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.upload_product_list_grouping
    ADD CONSTRAINT upload_product_list_grouping_pkey PRIMARY KEY (id);


--
-- Name: upload_product_list_item upload_product_list_item_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.upload_product_list_item
    ADD CONSTRAINT upload_product_list_item_pkey PRIMARY KEY (id);


--
-- Name: upload_product_list upload_product_list_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.upload_product_list
    ADD CONSTRAINT upload_product_list_pkey PRIMARY KEY (id);


--
-- Name: os_service_i18n uq_os_service_i18n_active; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.os_service_i18n
    ADD CONSTRAINT uq_os_service_i18n_active UNIQUE (service_id, locale, is_deleted);


--
-- Name: tenant_db_provision uq_tenant_db_provision_tenant; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tenant_db_provision
    ADD CONSTRAINT uq_tenant_db_provision_tenant UNIQUE (tenant_id);


--
-- Name: workspace_preference workspace_preference_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.workspace_preference
    ADD CONSTRAINT workspace_preference_pkey PRIMARY KEY (id);


--
-- Name: bom_baseline_component_tenant_id_bom_baseline_id_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX bom_baseline_component_tenant_id_bom_baseline_id_idx ON public.bom_baseline_component USING btree (tenant_id, bom_baseline_id);


--
-- Name: bom_baseline_exception_tenant_id_bom_baseline_id_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX bom_baseline_exception_tenant_id_bom_baseline_id_idx ON public.bom_baseline_exception USING btree (tenant_id, bom_baseline_id);


--
-- Name: bom_baseline_release_bom_baseline_id_product_release_id_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX bom_baseline_release_bom_baseline_id_product_release_id_key ON public.bom_baseline_release USING btree (bom_baseline_id, product_release_id);


--
-- Name: bom_baseline_tenant_id_product_family_id_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX bom_baseline_tenant_id_product_family_id_idx ON public.bom_baseline USING btree (tenant_id, product_family_id);


--
-- Name: bom_document_bucket_name_object_key_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX bom_document_bucket_name_object_key_key ON public.bom_document USING btree (bucket_name, object_key);


--
-- Name: bom_document_scan_run_tenant_id_bom_document_id_requested_a_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX bom_document_scan_run_tenant_id_bom_document_id_requested_a_idx ON public.bom_document_scan_run USING btree (tenant_id, bom_document_id, requested_at);


--
-- Name: bom_document_tenant_id_document_kind_created_at_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX bom_document_tenant_id_document_kind_created_at_idx ON public.bom_document USING btree (tenant_id, document_kind, created_at);


--
-- Name: bom_document_tenant_id_upload_status_created_at_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX bom_document_tenant_id_upload_status_created_at_idx ON public.bom_document USING btree (tenant_id, upload_status, created_at);


--
-- Name: bom_scan_log_tenant_id_bom_baseline_id_scanned_at_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX bom_scan_log_tenant_id_bom_baseline_id_scanned_at_idx ON public.bom_scan_log USING btree (tenant_id, bom_baseline_id, scanned_at);


--
-- Name: case_bom_baseline_security_case_id_bom_baseline_id_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX case_bom_baseline_security_case_id_bom_baseline_id_key ON public.case_bom_baseline USING btree (security_case_id, bom_baseline_id);


--
-- Name: case_cra_decision_security_case_id_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX case_cra_decision_security_case_id_key ON public.case_cra_decision USING btree (security_case_id);


--
-- Name: case_product_release_security_case_id_product_release_id_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX case_product_release_security_case_id_product_release_id_key ON public.case_product_release USING btree (security_case_id, product_release_id);


--
-- Name: case_public_advisory_security_case_id_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX case_public_advisory_security_case_id_key ON public.case_public_advisory USING btree (security_case_id);


--
-- Name: case_reference_tenant_id_security_case_id_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX case_reference_tenant_id_security_case_id_idx ON public.case_reference USING btree (tenant_id, security_case_id);


--
-- Name: case_reporting_clock_tenant_id_security_case_id_clock_type_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX case_reporting_clock_tenant_id_security_case_id_clock_type_idx ON public.case_reporting_clock USING btree (tenant_id, security_case_id, clock_type);


--
-- Name: case_timeline_event_tenant_id_security_case_id_event_at_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX case_timeline_event_tenant_id_security_case_id_event_at_idx ON public.case_timeline_event USING btree (tenant_id, security_case_id, event_at);


--
-- Name: case_user_notification_security_case_id_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX case_user_notification_security_case_id_key ON public.case_user_notification USING btree (security_case_id);


--
-- Name: case_workflow_stage_tenant_id_security_case_id_sort_order_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX case_workflow_stage_tenant_id_security_case_id_sort_order_idx ON public.case_workflow_stage USING btree (tenant_id, security_case_id, sort_order);


--
-- Name: cra_user_tenant_access_default_user_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX cra_user_tenant_access_default_user_idx ON public.cra_user_tenant_access USING btree (user_email) WHERE ((is_default = true) AND (status = 'active'::text));


--
-- Name: cra_user_tenant_access_target_company_code_status_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX cra_user_tenant_access_target_company_code_status_idx ON public.cra_user_tenant_access USING btree (target_company_code, status);


--
-- Name: cra_user_tenant_access_user_email_status_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX cra_user_tenant_access_user_email_status_idx ON public.cra_user_tenant_access USING btree (user_email, status);


--
-- Name: cra_user_tenant_access_user_email_target_company_code_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX cra_user_tenant_access_user_email_target_company_code_key ON public.cra_user_tenant_access USING btree (user_email, target_company_code);


--
-- Name: cra_user_tenant_access_user_sub_status_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX cra_user_tenant_access_user_sub_status_idx ON public.cra_user_tenant_access USING btree (user_sub, status);


--
-- Name: evidence_item_tenant_id_security_case_id_updated_at_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX evidence_item_tenant_id_security_case_id_updated_at_idx ON public.evidence_item USING btree (tenant_id, security_case_id, updated_at);


--
-- Name: idx_approval_status; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_approval_status ON public.tenant_user_approval_request USING btree (status);


--
-- Name: idx_approval_tenant; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_approval_tenant ON public.tenant_user_approval_request USING btree (tenant_id);


--
-- Name: idx_auth_session_expires_at; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_auth_session_expires_at ON public.auth_session USING btree (expires_at);


--
-- Name: idx_auth_session_login_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_auth_session_login_id ON public.auth_session USING btree (login_id);


--
-- Name: idx_idseqtracker_table; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_idseqtracker_table ON public.id_sequence_tracker USING btree (table_name);


--
-- Name: idx_login_company_account_type; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_login_company_account_type ON public.login USING btree (company_code, email, account_type);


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
-- Name: idx_os_service_registry_service_key_active; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_os_service_registry_service_key_active ON public.os_service_registry USING btree (service_key) WHERE ((service_key IS NOT NULL) AND (is_enabled = true) AND (deleted_at IS NULL));


--
-- Name: idx_service_catalog_release_slug_active; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_service_catalog_release_slug_active ON public.service_catalog_release USING btree (service_slug, published_at DESC) WHERE (deleted_at IS NULL);


--
-- Name: idx_service_file_asset_company_resource_status; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_service_file_asset_company_resource_status ON public.service_file_asset USING btree (company_code, resource_type, status, is_deleted);


--
-- Name: idx_service_file_asset_service_company_status; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_service_file_asset_service_company_status ON public.service_file_asset USING btree (service_key, company_code, status, is_deleted);


--
-- Name: idx_service_file_upload_session_asset_status; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_service_file_upload_session_asset_status ON public.service_file_upload_session USING btree (asset_id, status, expires_at);


--
-- Name: idx_service_file_upload_session_service_company_status; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_service_file_upload_session_service_company_status ON public.service_file_upload_session USING btree (service_key, company_code, status, expires_at);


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
-- Name: product_family_tenant_id_code_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX product_family_tenant_id_code_key ON public.product_family USING btree (tenant_id, code);


--
-- Name: product_maintenance_log_tenant_id_product_release_id_logged_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX product_maintenance_log_tenant_id_product_release_id_logged_idx ON public.product_maintenance_log USING btree (tenant_id, product_release_id, logged_at);


--
-- Name: product_release_tenant_id_model_release_version_variant_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX product_release_tenant_id_model_release_version_variant_key ON public.product_release USING btree (tenant_id, model, release_version, variant);


--
-- Name: product_timeline_event_tenant_id_product_release_id_event_a_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX product_timeline_event_tenant_id_product_release_id_event_a_idx ON public.product_timeline_event USING btree (tenant_id, product_release_id, event_at);


--
-- Name: report_artifact_tenant_id_security_case_id_report_type_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX report_artifact_tenant_id_security_case_id_report_type_idx ON public.report_artifact USING btree (tenant_id, security_case_id, report_type);


--
-- Name: report_narrative_block_tenant_id_report_artifact_id_sort_or_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX report_narrative_block_tenant_id_report_artifact_id_sort_or_idx ON public.report_narrative_block USING btree (tenant_id, report_artifact_id, sort_order);


--
-- Name: report_required_field_tenant_id_report_artifact_id_sort_ord_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX report_required_field_tenant_id_report_artifact_id_sort_ord_idx ON public.report_required_field USING btree (tenant_id, report_artifact_id, sort_order);


--
-- Name: report_timeline_event_tenant_id_report_artifact_id_event_at_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX report_timeline_event_tenant_id_report_artifact_id_event_at_idx ON public.report_timeline_event USING btree (tenant_id, report_artifact_id, event_at);


--
-- Name: security_case_tenant_id_case_key_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX security_case_tenant_id_case_key_key ON public.security_case USING btree (tenant_id, case_key);


--
-- Name: submission_log_tenant_id_security_case_id_submitted_at_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX submission_log_tenant_id_security_case_id_submitted_at_idx ON public.submission_log USING btree (tenant_id, security_case_id, submitted_at);


--
-- Name: tenant_company_code_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX tenant_company_code_key ON public.tenant USING btree (company_code);


--
-- Name: upload_grouping_release_upload_grouping_id_product_release__key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX upload_grouping_release_upload_grouping_id_product_release__key ON public.upload_grouping_release USING btree (upload_grouping_id, product_release_id);


--
-- Name: upload_grouping_tenant_id_product_family_id_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX upload_grouping_tenant_id_product_family_id_idx ON public.upload_grouping USING btree (tenant_id, product_family_id);


--
-- Name: upload_job_tenant_id_uploaded_at_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX upload_job_tenant_id_uploaded_at_idx ON public.upload_job USING btree (tenant_id, uploaded_at);


--
-- Name: upload_product_list_grouping_upload_product_list_id_upload__key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX upload_product_list_grouping_upload_product_list_id_upload__key ON public.upload_product_list_grouping USING btree (upload_product_list_id, upload_grouping_id);


--
-- Name: upload_product_list_item_upload_product_list_id_product_rel_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX upload_product_list_item_upload_product_list_id_product_rel_key ON public.upload_product_list_item USING btree (upload_product_list_id, product_release_id);


--
-- Name: upload_product_list_tenant_id_label_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX upload_product_list_tenant_id_label_idx ON public.upload_product_list USING btree (tenant_id, label);


--
-- Name: uq_service_catalog_release_source_repo_tag_active; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX uq_service_catalog_release_source_repo_tag_active ON public.service_catalog_release USING btree (source_provider, repo_full_name, release_tag) WHERE (is_deleted = false);


--
-- Name: uq_service_file_asset_bucket_object; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX uq_service_file_asset_bucket_object ON public.service_file_asset USING btree (bucket_name, object_key);


--
-- Name: uq_tenant_db_connection_company_conn_deleted; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX uq_tenant_db_connection_company_conn_deleted ON public.tenant_db_connection USING btree (company_code, connection_name, is_deleted);


--
-- Name: workspace_preference_tenant_id_scope_key_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX workspace_preference_tenant_id_scope_key_key ON public.workspace_preference USING btree (tenant_id, scope, key);


--
-- Name: central_user trg_central_user_audit; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_central_user_audit BEFORE INSERT OR UPDATE ON public.central_user FOR EACH ROW EXECUTE FUNCTION public.trg_set_audit_user();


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
-- Name: tenant_db_provision trg_tenant_db_provision_deleted; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_tenant_db_provision_deleted BEFORE UPDATE ON public.tenant_db_provision FOR EACH ROW WHEN (((old.deleted_at IS NULL) AND (new.deleted_at IS NOT NULL))) EXECUTE FUNCTION public.trg_set_deleted_flags();


--
-- Name: tenant_license trg_tenant_license_audit; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_tenant_license_audit BEFORE INSERT OR UPDATE ON public.tenant_license FOR EACH ROW EXECUTE FUNCTION public.trg_set_audit_user();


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
-- Name: tenant_user_approval_request trg_tenant_user_approval_request_deleted; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_tenant_user_approval_request_deleted BEFORE UPDATE ON public.tenant_user_approval_request FOR EACH ROW WHEN (((old.deleted_at IS NULL) AND (new.deleted_at IS NOT NULL))) EXECUTE FUNCTION public.trg_set_deleted_flags();


--
-- Name: bom_baseline_component bom_baseline_component_bom_baseline_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.bom_baseline_component
    ADD CONSTRAINT bom_baseline_component_bom_baseline_id_fkey FOREIGN KEY (bom_baseline_id) REFERENCES public.bom_baseline(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: bom_baseline_component bom_baseline_component_tenant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.bom_baseline_component
    ADD CONSTRAINT bom_baseline_component_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES public.tenant(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: bom_baseline_exception bom_baseline_exception_bom_baseline_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.bom_baseline_exception
    ADD CONSTRAINT bom_baseline_exception_bom_baseline_id_fkey FOREIGN KEY (bom_baseline_id) REFERENCES public.bom_baseline(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: bom_baseline_exception bom_baseline_exception_tenant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.bom_baseline_exception
    ADD CONSTRAINT bom_baseline_exception_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES public.tenant(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: bom_baseline bom_baseline_product_family_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.bom_baseline
    ADD CONSTRAINT bom_baseline_product_family_id_fkey FOREIGN KEY (product_family_id) REFERENCES public.product_family(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: bom_baseline_release bom_baseline_release_bom_baseline_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.bom_baseline_release
    ADD CONSTRAINT bom_baseline_release_bom_baseline_id_fkey FOREIGN KEY (bom_baseline_id) REFERENCES public.bom_baseline(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: bom_baseline_release bom_baseline_release_product_release_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.bom_baseline_release
    ADD CONSTRAINT bom_baseline_release_product_release_id_fkey FOREIGN KEY (product_release_id) REFERENCES public.product_release(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: bom_baseline_release bom_baseline_release_tenant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.bom_baseline_release
    ADD CONSTRAINT bom_baseline_release_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES public.tenant(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: bom_baseline bom_baseline_tenant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.bom_baseline
    ADD CONSTRAINT bom_baseline_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES public.tenant(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: bom_document bom_document_bom_baseline_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.bom_document
    ADD CONSTRAINT bom_document_bom_baseline_id_fkey FOREIGN KEY (bom_baseline_id) REFERENCES public.bom_baseline(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: bom_document bom_document_product_release_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.bom_document
    ADD CONSTRAINT bom_document_product_release_id_fkey FOREIGN KEY (product_release_id) REFERENCES public.product_release(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: bom_document_scan_run bom_document_scan_run_bom_document_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.bom_document_scan_run
    ADD CONSTRAINT bom_document_scan_run_bom_document_id_fkey FOREIGN KEY (bom_document_id) REFERENCES public.bom_document(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: bom_document_scan_run bom_document_scan_run_tenant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.bom_document_scan_run
    ADD CONSTRAINT bom_document_scan_run_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES public.tenant(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: bom_document bom_document_tenant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.bom_document
    ADD CONSTRAINT bom_document_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES public.tenant(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: bom_scan_log bom_scan_log_bom_baseline_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.bom_scan_log
    ADD CONSTRAINT bom_scan_log_bom_baseline_id_fkey FOREIGN KEY (bom_baseline_id) REFERENCES public.bom_baseline(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: bom_scan_log bom_scan_log_tenant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.bom_scan_log
    ADD CONSTRAINT bom_scan_log_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES public.tenant(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: case_bom_baseline case_bom_baseline_bom_baseline_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.case_bom_baseline
    ADD CONSTRAINT case_bom_baseline_bom_baseline_id_fkey FOREIGN KEY (bom_baseline_id) REFERENCES public.bom_baseline(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: case_bom_baseline case_bom_baseline_security_case_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.case_bom_baseline
    ADD CONSTRAINT case_bom_baseline_security_case_id_fkey FOREIGN KEY (security_case_id) REFERENCES public.security_case(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: case_bom_baseline case_bom_baseline_tenant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.case_bom_baseline
    ADD CONSTRAINT case_bom_baseline_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES public.tenant(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: case_cra_decision case_cra_decision_security_case_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.case_cra_decision
    ADD CONSTRAINT case_cra_decision_security_case_id_fkey FOREIGN KEY (security_case_id) REFERENCES public.security_case(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: case_cra_decision case_cra_decision_tenant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.case_cra_decision
    ADD CONSTRAINT case_cra_decision_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES public.tenant(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: case_product_release case_product_release_product_release_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.case_product_release
    ADD CONSTRAINT case_product_release_product_release_id_fkey FOREIGN KEY (product_release_id) REFERENCES public.product_release(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: case_product_release case_product_release_security_case_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.case_product_release
    ADD CONSTRAINT case_product_release_security_case_id_fkey FOREIGN KEY (security_case_id) REFERENCES public.security_case(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: case_product_release case_product_release_tenant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.case_product_release
    ADD CONSTRAINT case_product_release_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES public.tenant(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: case_public_advisory case_public_advisory_security_case_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.case_public_advisory
    ADD CONSTRAINT case_public_advisory_security_case_id_fkey FOREIGN KEY (security_case_id) REFERENCES public.security_case(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: case_public_advisory case_public_advisory_tenant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.case_public_advisory
    ADD CONSTRAINT case_public_advisory_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES public.tenant(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: case_reference case_reference_security_case_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.case_reference
    ADD CONSTRAINT case_reference_security_case_id_fkey FOREIGN KEY (security_case_id) REFERENCES public.security_case(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: case_reference case_reference_tenant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.case_reference
    ADD CONSTRAINT case_reference_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES public.tenant(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: case_reporting_clock case_reporting_clock_security_case_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.case_reporting_clock
    ADD CONSTRAINT case_reporting_clock_security_case_id_fkey FOREIGN KEY (security_case_id) REFERENCES public.security_case(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: case_reporting_clock case_reporting_clock_tenant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.case_reporting_clock
    ADD CONSTRAINT case_reporting_clock_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES public.tenant(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: case_timeline_event case_timeline_event_security_case_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.case_timeline_event
    ADD CONSTRAINT case_timeline_event_security_case_id_fkey FOREIGN KEY (security_case_id) REFERENCES public.security_case(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: case_timeline_event case_timeline_event_tenant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.case_timeline_event
    ADD CONSTRAINT case_timeline_event_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES public.tenant(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: case_user_notification case_user_notification_security_case_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.case_user_notification
    ADD CONSTRAINT case_user_notification_security_case_id_fkey FOREIGN KEY (security_case_id) REFERENCES public.security_case(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: case_user_notification case_user_notification_tenant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.case_user_notification
    ADD CONSTRAINT case_user_notification_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES public.tenant(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: case_workflow_stage case_workflow_stage_security_case_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.case_workflow_stage
    ADD CONSTRAINT case_workflow_stage_security_case_id_fkey FOREIGN KEY (security_case_id) REFERENCES public.security_case(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: case_workflow_stage case_workflow_stage_tenant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.case_workflow_stage
    ADD CONSTRAINT case_workflow_stage_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES public.tenant(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: central_audit_logs central_audit_logs_tenant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.central_audit_logs
    ADD CONSTRAINT central_audit_logs_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES public.tenant_registry(id) ON DELETE SET NULL;


--
-- Name: evidence_item evidence_item_product_release_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.evidence_item
    ADD CONSTRAINT evidence_item_product_release_id_fkey FOREIGN KEY (product_release_id) REFERENCES public.product_release(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: evidence_item evidence_item_security_case_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.evidence_item
    ADD CONSTRAINT evidence_item_security_case_id_fkey FOREIGN KEY (security_case_id) REFERENCES public.security_case(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: evidence_item evidence_item_tenant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.evidence_item
    ADD CONSTRAINT evidence_item_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES public.tenant(id) ON UPDATE CASCADE ON DELETE CASCADE;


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
-- Name: product_family product_family_tenant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.product_family
    ADD CONSTRAINT product_family_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES public.tenant(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: product_maintenance_log product_maintenance_log_product_release_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.product_maintenance_log
    ADD CONSTRAINT product_maintenance_log_product_release_id_fkey FOREIGN KEY (product_release_id) REFERENCES public.product_release(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: product_maintenance_log product_maintenance_log_tenant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.product_maintenance_log
    ADD CONSTRAINT product_maintenance_log_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES public.tenant(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: product_release product_release_product_family_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.product_release
    ADD CONSTRAINT product_release_product_family_id_fkey FOREIGN KEY (product_family_id) REFERENCES public.product_family(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: product_release product_release_tenant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.product_release
    ADD CONSTRAINT product_release_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES public.tenant(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: product_timeline_event product_timeline_event_product_release_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.product_timeline_event
    ADD CONSTRAINT product_timeline_event_product_release_id_fkey FOREIGN KEY (product_release_id) REFERENCES public.product_release(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: product_timeline_event product_timeline_event_tenant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.product_timeline_event
    ADD CONSTRAINT product_timeline_event_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES public.tenant(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: report_artifact report_artifact_security_case_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.report_artifact
    ADD CONSTRAINT report_artifact_security_case_id_fkey FOREIGN KEY (security_case_id) REFERENCES public.security_case(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: report_artifact report_artifact_tenant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.report_artifact
    ADD CONSTRAINT report_artifact_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES public.tenant(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: report_narrative_block report_narrative_block_report_artifact_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.report_narrative_block
    ADD CONSTRAINT report_narrative_block_report_artifact_id_fkey FOREIGN KEY (report_artifact_id) REFERENCES public.report_artifact(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: report_narrative_block report_narrative_block_tenant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.report_narrative_block
    ADD CONSTRAINT report_narrative_block_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES public.tenant(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: report_required_field report_required_field_report_artifact_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.report_required_field
    ADD CONSTRAINT report_required_field_report_artifact_id_fkey FOREIGN KEY (report_artifact_id) REFERENCES public.report_artifact(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: report_required_field report_required_field_tenant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.report_required_field
    ADD CONSTRAINT report_required_field_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES public.tenant(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: report_timeline_event report_timeline_event_report_artifact_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.report_timeline_event
    ADD CONSTRAINT report_timeline_event_report_artifact_id_fkey FOREIGN KEY (report_artifact_id) REFERENCES public.report_artifact(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: report_timeline_event report_timeline_event_tenant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.report_timeline_event
    ADD CONSTRAINT report_timeline_event_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES public.tenant(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: security_case security_case_product_family_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.security_case
    ADD CONSTRAINT security_case_product_family_id_fkey FOREIGN KEY (product_family_id) REFERENCES public.product_family(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: security_case security_case_tenant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.security_case
    ADD CONSTRAINT security_case_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES public.tenant(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: service_file_upload_session service_file_upload_session_asset_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.service_file_upload_session
    ADD CONSTRAINT service_file_upload_session_asset_id_fkey FOREIGN KEY (asset_id) REFERENCES public.service_file_asset(id) ON DELETE CASCADE;


--
-- Name: submission_log submission_log_report_artifact_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.submission_log
    ADD CONSTRAINT submission_log_report_artifact_id_fkey FOREIGN KEY (report_artifact_id) REFERENCES public.report_artifact(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: submission_log submission_log_security_case_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.submission_log
    ADD CONSTRAINT submission_log_security_case_id_fkey FOREIGN KEY (security_case_id) REFERENCES public.security_case(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: submission_log submission_log_tenant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.submission_log
    ADD CONSTRAINT submission_log_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES public.tenant(id) ON UPDATE CASCADE ON DELETE CASCADE;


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
-- Name: tenant_provision_saga_step tenant_provision_saga_step_saga_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tenant_provision_saga_step
    ADD CONSTRAINT tenant_provision_saga_step_saga_id_fkey FOREIGN KEY (saga_id) REFERENCES public.tenant_provision_saga(id) ON DELETE CASCADE;


--
-- Name: upload_grouping upload_grouping_product_family_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.upload_grouping
    ADD CONSTRAINT upload_grouping_product_family_id_fkey FOREIGN KEY (product_family_id) REFERENCES public.product_family(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: upload_grouping_release upload_grouping_release_product_release_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.upload_grouping_release
    ADD CONSTRAINT upload_grouping_release_product_release_id_fkey FOREIGN KEY (product_release_id) REFERENCES public.product_release(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: upload_grouping_release upload_grouping_release_tenant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.upload_grouping_release
    ADD CONSTRAINT upload_grouping_release_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES public.tenant(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: upload_grouping_release upload_grouping_release_upload_grouping_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.upload_grouping_release
    ADD CONSTRAINT upload_grouping_release_upload_grouping_id_fkey FOREIGN KEY (upload_grouping_id) REFERENCES public.upload_grouping(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: upload_grouping upload_grouping_tenant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.upload_grouping
    ADD CONSTRAINT upload_grouping_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES public.tenant(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: upload_job upload_job_tenant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.upload_job
    ADD CONSTRAINT upload_job_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES public.tenant(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: upload_job upload_job_upload_grouping_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.upload_job
    ADD CONSTRAINT upload_job_upload_grouping_id_fkey FOREIGN KEY (upload_grouping_id) REFERENCES public.upload_grouping(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: upload_job upload_job_upload_product_list_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.upload_job
    ADD CONSTRAINT upload_job_upload_product_list_id_fkey FOREIGN KEY (upload_product_list_id) REFERENCES public.upload_product_list(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: upload_product_list_grouping upload_product_list_grouping_tenant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.upload_product_list_grouping
    ADD CONSTRAINT upload_product_list_grouping_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES public.tenant(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: upload_product_list_grouping upload_product_list_grouping_upload_grouping_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.upload_product_list_grouping
    ADD CONSTRAINT upload_product_list_grouping_upload_grouping_id_fkey FOREIGN KEY (upload_grouping_id) REFERENCES public.upload_grouping(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: upload_product_list_grouping upload_product_list_grouping_upload_product_list_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.upload_product_list_grouping
    ADD CONSTRAINT upload_product_list_grouping_upload_product_list_id_fkey FOREIGN KEY (upload_product_list_id) REFERENCES public.upload_product_list(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: upload_product_list_item upload_product_list_item_product_release_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.upload_product_list_item
    ADD CONSTRAINT upload_product_list_item_product_release_id_fkey FOREIGN KEY (product_release_id) REFERENCES public.product_release(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: upload_product_list_item upload_product_list_item_tenant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.upload_product_list_item
    ADD CONSTRAINT upload_product_list_item_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES public.tenant(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: upload_product_list_item upload_product_list_item_upload_product_list_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.upload_product_list_item
    ADD CONSTRAINT upload_product_list_item_upload_product_list_id_fkey FOREIGN KEY (upload_product_list_id) REFERENCES public.upload_product_list(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: upload_product_list upload_product_list_tenant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.upload_product_list
    ADD CONSTRAINT upload_product_list_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES public.tenant(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: workspace_preference workspace_preference_tenant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.workspace_preference
    ADD CONSTRAINT workspace_preference_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES public.tenant(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--

\unrestrict b71T4kJKWXlldpOMwK8rkO4t5Po0GuJ86RHFRMGhPG394pVZUy5hZhaEl2LCEin

