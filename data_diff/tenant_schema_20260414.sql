--
-- PostgreSQL database dump
--

\restrict hug0pxr5fesaFoxtRetsdMdcj8XiEi9quKiF9QAFruIFOAl7U0g4v7XFZEsrPE6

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
-- Name: AuditLogAction; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public."AuditLogAction" AS ENUM (
    'create',
    'update',
    'delete',
    'system'
);


ALTER TYPE public."AuditLogAction" OWNER TO postgres;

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
-- Name: CraTeamRole; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public."CraTeamRole" AS ENUM (
    'PRODUCT_LINE_MANAGER',
    'PSIRT_MANAGER',
    'COMPLIANCE_MANAGER'
);


ALTER TYPE public."CraTeamRole" OWNER TO postgres;

--
-- Name: DelegationStatus; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public."DelegationStatus" AS ENUM (
    'active',
    'revoked',
    'expired'
);


ALTER TYPE public."DelegationStatus" OWNER TO postgres;

--
-- Name: DepartmentStatus; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public."DepartmentStatus" AS ENUM (
    'active',
    'inactive'
);


ALTER TYPE public."DepartmentStatus" OWNER TO postgres;

--
-- Name: DocumentStatus; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public."DocumentStatus" AS ENUM (
    'draft',
    'published',
    'archived'
);


ALTER TYPE public."DocumentStatus" OWNER TO postgres;

--
-- Name: EquipmentStatus; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public."EquipmentStatus" AS ENUM (
    'active',
    'inactive',
    'maintenance'
);


ALTER TYPE public."EquipmentStatus" OWNER TO postgres;

--
-- Name: LeaveRequestStatus; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public."LeaveRequestStatus" AS ENUM (
    'pending',
    'approved',
    'rejected',
    'cancelled'
);


ALTER TYPE public."LeaveRequestStatus" OWNER TO postgres;

--
-- Name: LeaveTypeStatus; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public."LeaveTypeStatus" AS ENUM (
    'active',
    'inactive'
);


ALTER TYPE public."LeaveTypeStatus" OWNER TO postgres;

--
-- Name: PermissionCategory; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public."PermissionCategory" AS ENUM (
    'core',
    'workflow',
    'hr',
    'lims'
);


ALTER TYPE public."PermissionCategory" OWNER TO postgres;

--
-- Name: PermissionStatus; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public."PermissionStatus" AS ENUM (
    'active',
    'inactive'
);


ALTER TYPE public."PermissionStatus" OWNER TO postgres;

--
-- Name: PersonalShiftStatus; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public."PersonalShiftStatus" AS ENUM (
    'active',
    'inactive'
);


ALTER TYPE public."PersonalShiftStatus" OWNER TO postgres;

--
-- Name: PersonalStatus; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public."PersonalStatus" AS ENUM (
    'active',
    'inactive'
);


ALTER TYPE public."PersonalStatus" OWNER TO postgres;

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
-- Name: ReportExportFormat; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public."ReportExportFormat" AS ENUM (
    'DOCX',
    'JSON'
);


ALTER TYPE public."ReportExportFormat" OWNER TO postgres;

--
-- Name: ReportExportJobStatus; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public."ReportExportJobStatus" AS ENUM (
    'QUEUED',
    'PROCESSING',
    'READY',
    'FAILED'
);


ALTER TYPE public."ReportExportJobStatus" OWNER TO postgres;

--
-- Name: ReportExportStorageKind; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public."ReportExportStorageKind" AS ENUM (
    'INLINE_RESPONSE',
    'OBJECT_STORAGE'
);


ALTER TYPE public."ReportExportStorageKind" OWNER TO postgres;

--
-- Name: ReportSubmissionMode; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public."ReportSubmissionMode" AS ENUM (
    'MANUAL_SRP',
    'SRP_API'
);


ALTER TYPE public."ReportSubmissionMode" OWNER TO postgres;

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
-- Name: RoleStatus; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public."RoleStatus" AS ENUM (
    'active',
    'inactive'
);


ALTER TYPE public."RoleStatus" OWNER TO postgres;

--
-- Name: RoleType; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public."RoleType" AS ENUM (
    'system',
    'custom'
);


ALTER TYPE public."RoleType" OWNER TO postgres;

--
-- Name: SampleStatus; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public."SampleStatus" AS ENUM (
    'draft',
    'received',
    'processing',
    'completed',
    'cancelled'
);


ALTER TYPE public."SampleStatus" OWNER TO postgres;

--
-- Name: TestResultStatus; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public."TestResultStatus" AS ENUM (
    'pending',
    'processing',
    'completed',
    'invalid'
);


ALTER TYPE public."TestResultStatus" OWNER TO postgres;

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
-- Name: WorkflowApprovalMode; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public."WorkflowApprovalMode" AS ENUM (
    'single',
    'all',
    'any'
);


ALTER TYPE public."WorkflowApprovalMode" OWNER TO postgres;

--
-- Name: WorkflowInstanceStatus; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public."WorkflowInstanceStatus" AS ENUM (
    'pending',
    'approved',
    'rejected'
);


ALTER TYPE public."WorkflowInstanceStatus" OWNER TO postgres;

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
-- Name: WorkflowStepStatus; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public."WorkflowStepStatus" AS ENUM (
    'pending',
    'in_progress',
    'completed',
    'rejected',
    'skipped'
);


ALTER TYPE public."WorkflowStepStatus" OWNER TO postgres;

--
-- Name: WorkflowTaskStatus; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public."WorkflowTaskStatus" AS ENUM (
    'pending',
    'approved',
    'rejected'
);


ALTER TYPE public."WorkflowTaskStatus" OWNER TO postgres;

--
-- Name: column_exists(text, text); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.column_exists(tbl text, col text) RETURNS boolean
    LANGUAGE plpgsql
    AS $$
DECLARE
  cnt INT;
BEGIN
  SELECT COUNT(*) INTO cnt
  FROM information_schema.columns
  WHERE table_name = tbl
    AND column_name = col;

  RETURN cnt > 0;
END;
$$;


ALTER FUNCTION public.column_exists(tbl text, col text) OWNER TO postgres;

--
-- Name: gen_nano_id(text); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.gen_nano_id(tbl text) RETURNS text
    LANGUAGE plpgsql
    AS $$
DECLARE
  seq_val BIGINT;
  last_reset DATE;
  ymd TEXT := to_char(now(), 'YYYYMMDD');
  padded TEXT;
BEGIN
  SELECT current_seq, date_trunc('day', updated_at)::date
  INTO seq_val, last_reset
  FROM id_sequence_tracker
  WHERE table_name = tbl;

  IF NOT FOUND THEN
    seq_val := 1;
    INSERT INTO id_sequence_tracker (table_name, current_seq)
    VALUES (tbl,  seq_val);

  ELSE
    IF last_reset < CURRENT_DATE THEN
      seq_val := 1;
    ELSE
      seq_val := seq_val + 1;
    END IF;

    UPDATE id_sequence_tracker
      SET current_seq = seq_val, updated_at = now()
      WHERE table_name = tbl;
  END IF;

  padded := LPAD(seq_val::TEXT, 5, '0');

  
  RETURN tbl || '_' || ymd || '_' || padded;
 
END $$;


ALTER FUNCTION public.gen_nano_id(tbl text) OWNER TO postgres;

--
-- Name: jsonb_deep_merge(jsonb, jsonb); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.jsonb_deep_merge(a jsonb, b jsonb) RETURNS jsonb
    LANGUAGE sql
    AS $$
  SELECT jsonb_object_agg(
      COALESCE(k1, k2),
      CASE
        WHEN v1 IS NULL THEN v2
        WHEN v2 IS NULL THEN v1
        WHEN jsonb_typeof(v1)='object' AND jsonb_typeof(v2)='object'
          THEN jsonb_deep_merge(v1, v2)
        ELSE v2
      END
  )
  FROM jsonb_each(a) AS x(k1,v1)
  FULL JOIN jsonb_each(b) AS y(k2,v2)
    ON k1 = k2;
$$;


ALTER FUNCTION public.jsonb_deep_merge(a jsonb, b jsonb) OWNER TO postgres;

--
-- Name: trg_insert_audit_log(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.trg_insert_audit_log() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
DECLARE
  act audit_log_action_enum;
  rec_id TEXT;
BEGIN
  ----------------------------------------------------------------------
  -- Determine action
  ----------------------------------------------------------------------
  IF TG_OP = 'INSERT' THEN
    act := 'create';
  ELSIF TG_OP = 'UPDATE' THEN
    act := 'update';
  ELSIF TG_OP = 'DELETE' THEN
    act := 'delete';
  ELSE
    act := 'system';
  END IF;

  ----------------------------------------------------------------------
  -- Determine record id (safe)
  ----------------------------------------------------------------------
  BEGIN
    rec_id := COALESCE(NEW.id, OLD.id);
  EXCEPTION WHEN undefined_column THEN
    RETURN NULL;
  END;

  ----------------------------------------------------------------------
  -- Insert audit log
  ----------------------------------------------------------------------
  
  INSERT INTO tenant_audit_logs (
    id, action, table_name, record_id,
    old_data, new_data,
    ip_address, user_agent,
    description, performed_by, performed_at
  )
  VALUES (
    gen_nano_id('tenant_audit_logs'),
    act,
    TG_TABLE_NAME,
    rec_id,
    to_jsonb(OLD),
    to_jsonb(NEW),
    current_setting('app.ip_address', true),
    current_setting('app.user_agent', true),
    'Audit event on table ' || TG_TABLE_NAME,
    current_setting('app.tenant_user_id', true),
    now()
  );

  RETURN NULL;
  EXCEPTION WHEN others THEN
    -- Swallow all exceptions to avoid breaking main transaction
    RETURN NULL;
  


  ----------------------------------------------------------------------
  -- Skip system tables AND hard-delete tables
  ----------------------------------------------------------------------
  BEGIN
  IF TG_TABLE_NAME IN (
      'id_sequence_tracker',
      'tenant_audit_logs',
      'workflow_action_log',
      'tenant_schema_migration'
  ) THEN
    RETURN NULL;
  END IF;
  END;
  ----------------------------------------------------------------------
  -- If table lacks deleted_at → this is a hard-delete table → skip
  ----------------------------------------------------------------------
  -- Only soft-delete tables (must have deleted_at)
  IF NOT column_exists(TG_TABLE_NAME, 'deleted_at') THEN
    RETURN NULL;
  END IF;




  ----------------------------------------------------------------------
  -- Identify action
  ----------------------------------------------------------------------
  -- Determine action
  IF TG_OP = 'INSERT' THEN
    act := 'create';
  ELSIF TG_OP = 'UPDATE' THEN
    act := 'update';
  ELSIF TG_OP = 'DELETE' THEN
    act := 'delete';
  ELSE
    act := 'system';
  END IF;

  ----------------------------------------------------------------------
  -- Determine record ID (skip if table has no id)
  ----------------------------------------------------------------------
  -- Determine record id
  BEGIN
    rec_id := COALESCE(NEW.id, OLD.id);
  EXCEPTION WHEN undefined_column THEN
    RETURN NULL;
  END;


  

  ----------------------------------------------------------------------
  -- Insert audit log entry
  ----------------------------------------------------------------------
 INSERT INTO tenant_audit_logs (
    id, action, table_name, record_id,
    old_data, new_data,
    ip_address, user_agent,
    description, performed_by, performed_at
  )
  VALUES (
    gen_nano_id('tenant_audit_logs'),
    act,
    TG_TABLE_NAME,
    rec_id,
    to_jsonb(OLD),
    to_jsonb(NEW),
    current_setting('app.ip_address', true),
    current_setting('app.user_agent', true),
    'Audit event on table ' || TG_TABLE_NAME,
    current_setting('app.tenant_user_id', true),
    now()
  );

  RETURN NULL;
END;
$$;


ALTER FUNCTION public.trg_insert_audit_log() OWNER TO postgres;

--
-- Name: trg_set_audit_user(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.trg_set_audit_user() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
  ----------------------------------------------------------------------
  -- INSERT: created_by / created_at
  ----------------------------------------------------------------------
  IF TG_OP = 'INSERT' THEN

    IF column_exists(TG_TABLE_NAME, 'created_by') THEN
      IF NEW.created_by IS NULL THEN
        NEW.created_by := current_setting('app.tenant_user_id', true);
      END IF;
    END IF;

    IF column_exists(TG_TABLE_NAME, 'created_at') THEN
      NEW.created_at := COALESCE(NEW.created_at, now());
    END IF;
  END IF;


  ----------------------------------------------------------------------
  -- UPDATE: updated_by / updated_at
  ----------------------------------------------------------------------
  IF TG_OP = 'UPDATE' THEN

    IF column_exists(TG_TABLE_NAME, 'updated_by') THEN
      NEW.updated_by := current_setting('app.tenant_user_id', true);
    END IF;

    IF column_exists(TG_TABLE_NAME, 'updated_at') THEN
      NEW.updated_at := now();
    END IF;
  END IF;

  RETURN NEW;
END $$;


ALTER FUNCTION public.trg_set_audit_user() OWNER TO postgres;

--
-- Name: trg_set_deleted_flags(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.trg_set_deleted_flags() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
  -- If table does not support soft delete → do nothing
  IF NOT column_exists(TG_TABLE_NAME, 'deleted_at') THEN
    RETURN NEW;
  END IF;

  -- Soft delete
  IF OLD.deleted_at IS NULL AND NEW.deleted_at IS NOT NULL THEN

    IF column_exists(TG_TABLE_NAME, 'deleted_by') THEN
      NEW.deleted_by := current_setting('app.tenant_user_id', true);
    END IF;

    IF column_exists(TG_TABLE_NAME, 'is_deleted') THEN
      NEW.is_deleted := TRUE;
    END IF;

  END IF;

  RETURN NEW;
END $$;


ALTER FUNCTION public.trg_set_deleted_flags() OWNER TO postgres;

SET default_tablespace = '';

SET default_table_access_method = heap;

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
    uploaded_at timestamp with time zone,
    storage_provider text DEFAULT 'LEGACY_DIRECT'::text NOT NULL,
    file_asset_id text,
    upload_session_id text,
    bom_number text,
    logical_bom_key text,
    version_label text,
    is_current_version boolean DEFAULT true NOT NULL
);


ALTER TABLE public.bom_document OWNER TO postgres;

--
-- Name: bom_document_product_link; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.bom_document_product_link (
    id text NOT NULL,
    tenant_id text NOT NULL,
    bom_document_id text NOT NULL,
    product_release_id text NOT NULL,
    linkage_role text,
    linkage_source text,
    linkage_status text DEFAULT 'ACTIVE'::text NOT NULL,
    linked_by_user_id text,
    linked_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    unlinked_at timestamp with time zone,
    notes text
);


ALTER TABLE public.bom_document_product_link OWNER TO postgres;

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
-- Name: bom_document_version; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.bom_document_version (
    id text NOT NULL,
    tenant_id text NOT NULL,
    bom_document_id text NOT NULL,
    version_order integer DEFAULT 1 NOT NULL,
    version_label text,
    storage_provider text,
    file_asset_id text,
    upload_session_id text,
    bucket_name text,
    object_key text,
    file_name text,
    original_file_name text,
    mime_type text,
    content_type text,
    document_format text,
    size_bytes integer,
    checksum_sha256 text,
    etag text,
    external_reference text,
    scanner_status text,
    scanner_summary text,
    uploaded_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.bom_document_version OWNER TO postgres;

--
-- Name: bom_finding_impact_snapshot; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.bom_finding_impact_snapshot (
    id text NOT NULL,
    tenant_id text NOT NULL,
    bom_document_id text NOT NULL,
    product_release_id text NOT NULL,
    bom_document_scan_run_id text,
    security_case_id text,
    snapshot_type text DEFAULT 'SCAN_FINDING'::text NOT NULL,
    source_reference text,
    snapshot_payload jsonb,
    captured_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.bom_finding_impact_snapshot OWNER TO postgres;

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
-- Name: business_object; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.business_object (
    id character varying(100) DEFAULT public.gen_nano_id('business_object'::text) NOT NULL,
    object_type text NOT NULL,
    table_name text NOT NULL,
    record_id character varying(100) NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    created_by character varying(100)
);


ALTER TABLE public.business_object OWNER TO postgres;

--
-- Name: calendar_exception; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.calendar_exception (
    id character varying(100) DEFAULT public.gen_nano_id('calendar_exception'::text) NOT NULL,
    date date NOT NULL,
    description text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    created_by character varying(100)
);


ALTER TABLE public.calendar_exception OWNER TO postgres;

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
    awareness_locked_at timestamp with time zone,
    qualification_state text,
    reporting_path_type text,
    evidence_basis text,
    reclassified_from text,
    reclassified_to text,
    reclassification_reason text,
    decided_by_user_id text
);


ALTER TABLE public.case_cra_decision OWNER TO postgres;

--
-- Name: case_decision_history; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.case_decision_history (
    id text NOT NULL,
    tenant_id text NOT NULL,
    security_case_id text NOT NULL,
    from_qualification_state text,
    to_qualification_state text NOT NULL,
    from_reporting_path_type text,
    to_reporting_path_type text NOT NULL,
    reason text,
    evidence_basis text,
    decided_by_user_id text,
    decided_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.case_decision_history OWNER TO postgres;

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
    detail text NOT NULL,
    starts_at timestamp with time zone,
    internal_target_at timestamp with time zone,
    submitted_at timestamp with time zone,
    overdue_at timestamp with time zone,
    legal_basis text,
    lane_state text,
    editable_now boolean DEFAULT false NOT NULL,
    current_package_id text,
    sequence_order integer DEFAULT 0 NOT NULL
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
    detail text NOT NULL,
    notice_package_id text,
    approval_state text,
    publish_state text,
    published_at timestamp with time zone,
    published_by_user_id text,
    owner_user_id text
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
-- Name: cp_audit_log; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.cp_audit_log (
    id text NOT NULL,
    entity_type text NOT NULL,
    entity_id text NOT NULL,
    action text NOT NULL,
    before_data jsonb,
    after_data jsonb,
    actor text,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.cp_audit_log OWNER TO postgres;

--
-- Name: cp_deliverable_plan; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.cp_deliverable_plan (
    deliverable_code text NOT NULL,
    planned_week text,
    planned_due_date date,
    owner_display text,
    notes text,
    updated_by text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.cp_deliverable_plan OWNER TO postgres;

--
-- Name: cp_document; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.cp_document (
    id text NOT NULL,
    workspace_id text NOT NULL,
    doc_code text NOT NULL,
    doc_title text NOT NULL,
    current_version_no integer DEFAULT 0 NOT NULL,
    published_version_no integer DEFAULT 0 NOT NULL,
    is_archived boolean DEFAULT false NOT NULL,
    created_by text,
    updated_by text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.cp_document OWNER TO postgres;

--
-- Name: cp_document_version; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.cp_document_version (
    id text NOT NULL,
    document_id text NOT NULL,
    version_no integer NOT NULL,
    schema_version integer DEFAULT 1 NOT NULL,
    payload jsonb DEFAULT '{}'::jsonb NOT NULL,
    checksum text,
    created_by text,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.cp_document_version OWNER TO postgres;

--
-- Name: cp_project_profile; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.cp_project_profile (
    id text NOT NULL,
    project_name text,
    project_start_date date,
    planned_end_date date,
    timezone text DEFAULT 'Asia/Hong_Kong'::text NOT NULL,
    updated_by text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.cp_project_profile OWNER TO postgres;

--
-- Name: cp_workspace; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.cp_workspace (
    id text NOT NULL,
    workspace_name text NOT NULL,
    status text DEFAULT 'active'::text NOT NULL,
    created_by text,
    updated_by text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.cp_workspace OWNER TO postgres;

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
-- Name: cra_team_member; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.cra_team_member (
    id text NOT NULL,
    tenant_id text NOT NULL,
    login_id text,
    user_email text NOT NULL,
    display_name text,
    cra_role public."CraTeamRole" NOT NULL,
    status text DEFAULT 'active'::text NOT NULL,
    notes text,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.cra_team_member OWNER TO postgres;

--
-- Name: delegation; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.delegation (
    id character varying(100) DEFAULT public.gen_nano_id('delegation'::text) NOT NULL,
    delegator_id character varying(100) NOT NULL,
    delegatee_id character varying(100) NOT NULL,
    status public."DelegationStatus" DEFAULT 'active'::public."DelegationStatus",
    start_date date NOT NULL,
    end_date date NOT NULL,
    created_by character varying(100),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_by character varying(100),
    updated_at timestamp with time zone,
    deleted_by character varying(100),
    deleted_at timestamp with time zone,
    is_deleted boolean DEFAULT false
);


ALTER TABLE public.delegation OWNER TO postgres;

--
-- Name: department; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.department (
    id character varying(100) DEFAULT public.gen_nano_id('department'::text) NOT NULL,
    department_name text NOT NULL,
    parent_id character varying(100),
    status public."DepartmentStatus" DEFAULT 'active'::public."DepartmentStatus" NOT NULL,
    created_by character varying(100),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_by character varying(100),
    updated_at timestamp with time zone,
    deleted_by character varying(100),
    deleted_at timestamp with time zone,
    is_deleted boolean DEFAULT false
);


ALTER TABLE public.department OWNER TO postgres;

--
-- Name: document; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.document (
    id character varying(100) DEFAULT public.gen_nano_id('document'::text) NOT NULL,
    document_code text,
    document_name text,
    business_object_id character varying(100),
    document_status public."DocumentStatus" DEFAULT 'draft'::public."DocumentStatus",
    isdeleted boolean DEFAULT false,
    deleted_at timestamp with time zone,
    deleted_by character varying(100),
    created_by character varying(100),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_by character varying(100),
    updated_at timestamp with time zone
);


ALTER TABLE public.document OWNER TO postgres;

--
-- Name: document_type; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.document_type (
    id character varying(100) DEFAULT public.gen_nano_id('document_type'::text) NOT NULL,
    type_code text NOT NULL,
    type_name text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    created_by character varying(100)
);


ALTER TABLE public.document_type OWNER TO postgres;

--
-- Name: equipment; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.equipment (
    id character varying(100) DEFAULT public.gen_nano_id('equipment'::text) NOT NULL,
    equipment_code text NOT NULL,
    equipment_name text NOT NULL,
    equipment_type text,
    serial_number text,
    location text,
    equipment_status public."EquipmentStatus" DEFAULT 'active'::public."EquipmentStatus",
    manager_personal_id character varying(100),
    calibration_required boolean DEFAULT false,
    calibration_interval_days integer,
    isdeleted boolean DEFAULT false,
    deleted_at timestamp with time zone,
    deleted_by character varying(100),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    created_by character varying(100),
    updated_by character varying(100)
);


ALTER TABLE public.equipment OWNER TO postgres;

--
-- Name: equipment_calibration; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.equipment_calibration (
    id character varying(100) DEFAULT public.gen_nano_id('equip_cal'::text) NOT NULL,
    equipment_id character varying(100) NOT NULL,
    calibration_date date NOT NULL,
    next_calibration_date date,
    calibration_doc_id character varying(100),
    result text,
    isdeleted boolean DEFAULT false,
    deleted_at timestamp with time zone,
    deleted_by character varying(100),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    created_by character varying(100),
    updated_by character varying(100)
);


ALTER TABLE public.equipment_calibration OWNER TO postgres;

--
-- Name: equipment_maintenance; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.equipment_maintenance (
    id character varying(100) DEFAULT public.gen_nano_id('equip_maint'::text) NOT NULL,
    equipment_id character varying(100) NOT NULL,
    maintenance_date date NOT NULL,
    maintenance_type text,
    remark text,
    isdeleted boolean DEFAULT false,
    deleted_at timestamp with time zone,
    deleted_by character varying(100),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    created_by character varying(100),
    updated_by character varying(100)
);


ALTER TABLE public.equipment_maintenance OWNER TO postgres;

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
-- Name: lane_draft_state; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.lane_draft_state (
    id text NOT NULL,
    tenant_id text NOT NULL,
    security_case_id text NOT NULL,
    lane_type text NOT NULL,
    draft_json jsonb NOT NULL,
    updated_by_user_id text,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.lane_draft_state OWNER TO postgres;

--
-- Name: leave_request; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.leave_request (
    id character varying(100) DEFAULT public.gen_nano_id('leave_request'::text) NOT NULL,
    personal_id character varying(100) NOT NULL,
    leave_type_id character varying(100) NOT NULL,
    status public."LeaveRequestStatus" DEFAULT 'pending'::public."LeaveRequestStatus",
    start_date date NOT NULL,
    end_date date NOT NULL,
    reason text,
    created_by character varying(100),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_by character varying(100),
    updated_at timestamp with time zone,
    deleted_by character varying(100),
    deleted_at timestamp with time zone,
    is_deleted boolean DEFAULT false
);


ALTER TABLE public.leave_request OWNER TO postgres;

--
-- Name: leave_type; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.leave_type (
    id character varying(100) DEFAULT public.gen_nano_id('leave_type'::text) NOT NULL,
    leave_type_name text NOT NULL,
    status public."LeaveTypeStatus" DEFAULT 'active'::public."LeaveTypeStatus",
    created_by character varying(100),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_by character varying(100),
    updated_at timestamp with time zone,
    deleted_by character varying(100),
    deleted_at timestamp with time zone,
    is_deleted boolean DEFAULT false
);


ALTER TABLE public.leave_type OWNER TO postgres;

--
-- Name: permission; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.permission (
    id character varying(100) DEFAULT public.gen_nano_id('permission'::text) NOT NULL,
    permission_code text NOT NULL,
    permission_name text NOT NULL,
    category public."PermissionCategory" DEFAULT 'core'::public."PermissionCategory" NOT NULL,
    status public."PermissionStatus" DEFAULT 'active'::public."PermissionStatus" NOT NULL,
    created_by character varying(100),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_by character varying(100),
    updated_at timestamp with time zone,
    deleted_by character varying(100),
    deleted_at timestamp with time zone,
    is_deleted boolean DEFAULT false
);


ALTER TABLE public.permission OWNER TO postgres;

--
-- Name: personal; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.personal (
    id character varying(100) DEFAULT public.gen_nano_id('personal'::text) NOT NULL,
    first_name text NOT NULL,
    last_name text,
    display_name text,
    status public."PersonalStatus" DEFAULT 'active'::public."PersonalStatus" NOT NULL,
    tenant_user_id character varying(100) NOT NULL,
    created_by character varying(100),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_by character varying(100),
    updated_at timestamp with time zone,
    deleted_by character varying(100),
    deleted_at timestamp with time zone,
    is_deleted boolean DEFAULT false
);


ALTER TABLE public.personal OWNER TO postgres;

--
-- Name: personal_department; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.personal_department (
    personal_id character varying(100) NOT NULL,
    department_id character varying(100) NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    created_by character varying(100)
);


ALTER TABLE public.personal_department OWNER TO postgres;

--
-- Name: personal_shift; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.personal_shift (
    id character varying(100) DEFAULT public.gen_nano_id('personal_shift'::text) NOT NULL,
    personal_id character varying(100) NOT NULL,
    shift_id character varying(100) NOT NULL,
    effective_from date NOT NULL,
    effective_to date,
    status public."PersonalShiftStatus" DEFAULT 'active'::public."PersonalShiftStatus" NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    created_by character varying(100),
    CONSTRAINT personal_shift_check CHECK (((effective_to IS NULL) OR (effective_to >= effective_from)))
);


ALTER TABLE public.personal_shift OWNER TO postgres;

--
-- Name: prf_status; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.prf_status (
    id character varying(100) DEFAULT public.gen_nano_id('prf_status'::text) NOT NULL,
    status_code text NOT NULL,
    status_name text NOT NULL,
    description text,
    is_active boolean DEFAULT true NOT NULL,
    is_default boolean DEFAULT false NOT NULL,
    sort_order integer DEFAULT 0,
    created_by character varying(100),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_by character varying(100),
    updated_at timestamp with time zone
);


ALTER TABLE public.prf_status OWNER TO postgres;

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
    updated_at timestamp with time zone NOT NULL,
    support_start_month text,
    support_end_month text,
    intended_use text,
    customer_segment text,
    expected_use_basis text,
    security_support_type text,
    reporting_contact_email text,
    cvd_policy_url text,
    user_update_behavior text,
    auto_update_behavior text,
    sbom_linkage_id text,
    hbom_linkage_id text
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
-- Name: project; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.project (
    id character varying(100) DEFAULT public.gen_nano_id('project'::text) NOT NULL,
    project_code text,
    project_title text,
    client_name text,
    status_id character varying(100),
    start_date date DEFAULT CURRENT_DATE,
    end_date date,
    target_completion_date date,
    remarks text,
    project_manager_id character varying(100),
    project_coordinator_id character varying(100),
    status_report_mail boolean DEFAULT false,
    status_report_mail_date timestamp with time zone,
    prf_id character varying(100),
    product_info jsonb,
    wireless_features jsonb,
    antenna_features jsonb,
    band_features jsonb,
    safety_features jsonb,
    created_by character varying(100),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_by character varying(100),
    updated_at timestamp with time zone,
    isdeleted boolean DEFAULT false,
    deleted_at timestamp with time zone,
    deleted_by character varying(100)
);


ALTER TABLE public.project OWNER TO postgres;

--
-- Name: project_request_form; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.project_request_form (
    id character varying(100) DEFAULT public.gen_nano_id('prf'::text) NOT NULL,
    prf_code text,
    client_company_name text,
    client_company_address text,
    client_contact_name text,
    client_contact_email text,
    client_contact_phone text,
    manufacturer_name text,
    factory_name text,
    product_name text,
    model_name text,
    project_type text,
    client_info jsonb,
    applicant_info jsonb,
    manufacturer_info jsonb,
    factory_info jsonb,
    product_info jsonb,
    environment_info jsonb,
    power_info jsonb,
    io_features jsonb,
    wireless_features jsonb,
    safety_features jsonb,
    antenna_features jsonb,
    band_features jsonb,
    chipset_info jsonb,
    test_accessories jsonb,
    service_items jsonb,
    status_id character varying(100),
    is_converted_to_project boolean,
    project_id character varying(100),
    remarks text,
    sales_id character varying(100),
    template boolean DEFAULT false,
    is_gma boolean DEFAULT false,
    prf_documents jsonb DEFAULT '[]'::jsonb,
    created_by character varying(100),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_by character varying(100),
    updated_at timestamp with time zone,
    isdeleted boolean DEFAULT false,
    deleted_at timestamp with time zone,
    deleted_by character varying(100)
);


ALTER TABLE public.project_request_form OWNER TO postgres;

--
-- Name: project_status; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.project_status (
    id character varying(100) DEFAULT public.gen_nano_id('project_status'::text) NOT NULL,
    status_code text NOT NULL,
    status_name text NOT NULL,
    description text,
    is_active boolean DEFAULT true NOT NULL,
    is_default boolean DEFAULT false NOT NULL,
    sort_order integer DEFAULT 0,
    created_by character varying(100),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_by character varying(100),
    updated_at timestamp with time zone
);


ALTER TABLE public.project_status OWNER TO postgres;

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
    updated_at timestamp with time zone NOT NULL,
    report_id text,
    report_sequence integer DEFAULT 1 NOT NULL,
    report_language text,
    report_schema_version text,
    template_version text,
    submission_mode public."ReportSubmissionMode",
    draft_payload_json jsonb,
    canonical_payload_json jsonb,
    approved_at timestamp with time zone,
    external_submission_reference text,
    receipt_url text,
    lane_type text,
    package_role text DEFAULT 'STATUTORY_REPORT'::text NOT NULL,
    package_revision integer DEFAULT 1 NOT NULL,
    is_current_revision boolean DEFAULT true NOT NULL,
    supersedes_report_artifact_id text,
    approved_by_user_id text,
    approval_note text,
    submitted_snapshot_locked boolean DEFAULT false NOT NULL
);


ALTER TABLE public.report_artifact OWNER TO postgres;

--
-- Name: report_export_file; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.report_export_file (
    id text NOT NULL,
    tenant_id text NOT NULL,
    report_artifact_id text NOT NULL,
    report_export_job_id text NOT NULL,
    file_format public."ReportExportFormat" NOT NULL,
    file_name text NOT NULL,
    mime_type text NOT NULL,
    storage_kind public."ReportExportStorageKind" NOT NULL,
    bucket_name text,
    object_key text,
    checksum_sha256 text,
    size_bytes integer,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    package_revision integer,
    is_current_for_revision boolean DEFAULT true NOT NULL
);


ALTER TABLE public.report_export_file OWNER TO postgres;

--
-- Name: report_export_job; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.report_export_job (
    id text NOT NULL,
    tenant_id text NOT NULL,
    report_artifact_id text NOT NULL,
    export_format public."ReportExportFormat" NOT NULL,
    requested_by_assignment_id text,
    status public."ReportExportJobStatus" NOT NULL,
    template_version text,
    payload_hash text,
    started_at timestamp with time zone,
    completed_at timestamp with time zone,
    error_message text,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    package_revision integer
);


ALTER TABLE public.report_export_job OWNER TO postgres;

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
-- Name: required_document_for_standard; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.required_document_for_standard (
    id character varying(100) DEFAULT public.gen_nano_id('req_doc_for_standard'::text) NOT NULL,
    standard_id character varying(100) NOT NULL,
    document_type_id character varying(100) NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    created_by character varying(100)
);


ALTER TABLE public.required_document_for_standard OWNER TO postgres;

--
-- Name: role; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.role (
    id character varying(100) DEFAULT public.gen_nano_id('role'::text) NOT NULL,
    role_name text NOT NULL,
    role_type public."RoleType" DEFAULT 'custom'::public."RoleType" NOT NULL,
    status public."RoleStatus" DEFAULT 'active'::public."RoleStatus" NOT NULL,
    created_by character varying(100),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_by character varying(100),
    updated_at timestamp with time zone,
    deleted_by character varying(100),
    deleted_at timestamp with time zone,
    is_deleted boolean DEFAULT false
);


ALTER TABLE public.role OWNER TO postgres;

--
-- Name: role_permission; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.role_permission (
    id character varying(100) DEFAULT public.gen_nano_id('role_permission'::text) NOT NULL,
    role_id character varying(100) NOT NULL,
    permission_id character varying(100) NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    created_by character varying(100)
);


ALTER TABLE public.role_permission OWNER TO postgres;

--
-- Name: sample; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.sample (
    id character varying(100) DEFAULT public.gen_nano_id('sample'::text) NOT NULL,
    sample_code text NOT NULL,
    sample_type text,
    sample_status public."SampleStatus" DEFAULT 'draft'::public."SampleStatus",
    model_number text,
    sample_description text,
    country text,
    photo_key text,
    project_id character varying(100),
    sub_project_id character varying(100),
    isdeleted boolean DEFAULT false,
    deleted_at timestamp with time zone,
    deleted_by character varying(100),
    created_by character varying(100),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_by character varying(100),
    updated_at timestamp with time zone
);


ALTER TABLE public.sample OWNER TO postgres;

--
-- Name: sample_event; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.sample_event (
    id character varying(100) DEFAULT public.gen_nano_id('sample_event'::text) NOT NULL,
    sample_id character varying(100) NOT NULL,
    event_type text NOT NULL,
    event_detail jsonb,
    event_time timestamp with time zone DEFAULT now() NOT NULL,
    performed_by character varying(100),
    created_by character varying(100),
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.sample_event OWNER TO postgres;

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
    updated_at timestamp with time zone NOT NULL,
    awareness_basis text,
    awareness_confirmed_at timestamp with time zone,
    awareness_confirmed_by text,
    main_establishment_country_code text,
    coordinating_csirt_code text,
    reporting_route text,
    fix_available_at timestamp with time zone,
    incident_notification_submitted_at timestamp with time zone,
    case_title text,
    case_summary text,
    intake_source_type text,
    intake_received_at timestamp with time zone,
    intake_reference_id text,
    source_contact text,
    source_summary text,
    evidence_confidence text,
    qualification_state text DEFAULT 'ASSESSMENT'::text NOT NULL,
    reporting_path_type text DEFAULT 'NONE'::text NOT NULL,
    current_lane_type text,
    current_owner_user_id text,
    psirt_owner_user_id text,
    product_owner_user_id text,
    compliance_owner_user_id text,
    next_deadline_rule text,
    reclassified_flag boolean DEFAULT false NOT NULL,
    reclassification_reason text
);


ALTER TABLE public.security_case OWNER TO postgres;

--
-- Name: shift; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.shift (
    id character varying(100) DEFAULT public.gen_nano_id('shift'::text) NOT NULL,
    shift_code text NOT NULL,
    name text NOT NULL,
    start_time time without time zone NOT NULL,
    end_time time without time zone NOT NULL,
    timezone text DEFAULT 'Asia/Taipei'::text NOT NULL,
    is_default boolean DEFAULT false NOT NULL,
    created_by character varying(100),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_by character varying(100),
    updated_at timestamp with time zone,
    deleted_by character varying(100),
    deleted_at timestamp with time zone,
    is_deleted boolean DEFAULT false NOT NULL
);


ALTER TABLE public.shift OWNER TO postgres;

--
-- Name: standard; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.standard (
    id character varying(100) DEFAULT public.gen_nano_id('standard'::text) NOT NULL,
    standard_code text NOT NULL,
    standard_name text NOT NULL,
    standard_version text,
    standard_year text,
    country text,
    country_code text,
    country_region text,
    category text,
    field text,
    remark text,
    link text,
    status text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    created_by character varying(100)
);


ALTER TABLE public.standard OWNER TO postgres;

--
-- Name: standard_project_engineer; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.standard_project_engineer (
    id character varying(100) DEFAULT public.gen_nano_id('std_proj_eng'::text) NOT NULL,
    standard_id character varying(100) NOT NULL,
    personal_id character varying(100) NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    created_by character varying(100)
);


ALTER TABLE public.standard_project_engineer OWNER TO postgres;

--
-- Name: standard_reviewer; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.standard_reviewer (
    id character varying(100) DEFAULT public.gen_nano_id('std_reviewer'::text) NOT NULL,
    standard_id character varying(100) NOT NULL,
    personal_id character varying(100) NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    created_by character varying(100)
);


ALTER TABLE public.standard_reviewer OWNER TO postgres;

--
-- Name: standard_test_engineer; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.standard_test_engineer (
    id character varying(100) DEFAULT public.gen_nano_id('std_test_eng'::text) NOT NULL,
    standard_id character varying(100) NOT NULL,
    personal_id character varying(100) NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    created_by character varying(100)
);


ALTER TABLE public.standard_test_engineer OWNER TO postgres;

--
-- Name: status_history; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.status_history (
    id character varying(100) DEFAULT public.gen_nano_id('status_history'::text) NOT NULL,
    project_id character varying(100) NOT NULL,
    old_status_id character varying(100),
    new_status_id character varying(100),
    changed_at timestamp with time zone DEFAULT now() NOT NULL,
    changed_by character varying(100),
    created_by character varying(100),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_by character varying(100),
    updated_at timestamp with time zone,
    deleted_by character varying(100),
    deleted_at timestamp with time zone
);


ALTER TABLE public.status_history OWNER TO postgres;

--
-- Name: sub_project; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.sub_project (
    id character varying(100) DEFAULT public.gen_nano_id('sub_project'::text) NOT NULL,
    sub_project_code text NOT NULL,
    project_id character varying(100) NOT NULL,
    start_date date DEFAULT CURRENT_DATE,
    end_date date,
    target_completion_date date,
    sub_project_title text,
    remarks text,
    sub_project_manager_id character varying(100),
    sub_project_coordinator_id character varying(100),
    country text,
    region text,
    service_code text,
    service_item_code text,
    item_name text,
    product_info jsonb,
    applicant_info jsonb,
    country_info jsonb,
    service_info jsonb,
    checklist jsonb,
    test_progress jsonb,
    submission jsonb,
    follow_up jsonb,
    notice_to_supplier jsonb,
    internal_alert jsonb,
    supplier_note jsonb,
    kpi jsonb,
    status_id character varying(100),
    isdeleted boolean DEFAULT false,
    deleted_at timestamp with time zone,
    deleted_by character varying(100),
    created_by character varying(100),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_by character varying(100),
    updated_at timestamp with time zone
);


ALTER TABLE public.sub_project OWNER TO postgres;

--
-- Name: sub_project_document_requirement; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.sub_project_document_requirement (
    id character varying(100) DEFAULT public.gen_nano_id('subproj_doc_req'::text) NOT NULL,
    sub_project_id character varying(100) NOT NULL,
    service_code text,
    group_name text,
    document_category text,
    document_type text,
    name text,
    cert_name text,
    country text,
    project_type text,
    document_feature text,
    isdeleted boolean DEFAULT false,
    deleted_at timestamp with time zone,
    deleted_by character varying(100),
    created_by character varying(100),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_by character varying(100),
    updated_at timestamp with time zone
);


ALTER TABLE public.sub_project_document_requirement OWNER TO postgres;

--
-- Name: sub_project_status; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.sub_project_status (
    id character varying(100) DEFAULT public.gen_nano_id('sub_project_status'::text) NOT NULL,
    status_code text NOT NULL,
    status_name text NOT NULL,
    description text,
    is_active boolean DEFAULT true NOT NULL,
    is_default boolean DEFAULT false NOT NULL,
    sort_order integer DEFAULT 0,
    created_by character varying(100),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_by character varying(100),
    updated_at timestamp with time zone
);


ALTER TABLE public.sub_project_status OWNER TO postgres;

--
-- Name: sub_project_test_suite; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.sub_project_test_suite (
    id character varying(100) DEFAULT public.gen_nano_id('subproj_suite'::text) NOT NULL,
    sub_project_id text NOT NULL,
    test_suite_id character varying(100) NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    created_by character varying(100)
);


ALTER TABLE public.sub_project_test_suite OWNER TO postgres;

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
    notes text,
    submission_channel text,
    target_endpoint text,
    platform_reference text,
    receipt_hash text,
    response_summary text,
    lane_type text,
    package_revision integer,
    recorded_by_user_id text
);


ALTER TABLE public.submission_log OWNER TO postgres;

--
-- Name: system_identity; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.system_identity (
    id text NOT NULL,
    db_role text NOT NULL,
    issued_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.system_identity OWNER TO postgres;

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
-- Name: tenant_audit_logs; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.tenant_audit_logs (
    id character varying(100) NOT NULL,
    action public."AuditLogAction" NOT NULL,
    table_name text NOT NULL,
    record_id text,
    old_data jsonb,
    new_data jsonb,
    ip_address text,
    user_agent text,
    description text,
    performed_by character varying(100) DEFAULT 'system'::character varying,
    performed_at timestamp with time zone DEFAULT now() NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    created_by character varying(100) DEFAULT 'system'::character varying
);


ALTER TABLE public.tenant_audit_logs OWNER TO postgres;

--
-- Name: tenant_settings; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.tenant_settings (
    id character varying(100) DEFAULT public.gen_nano_id('tenant_settings'::text) NOT NULL,
    company_code text NOT NULL,
    max_account_no integer DEFAULT 50,
    default_timezone text DEFAULT 'Asia/Taipei'::text NOT NULL,
    default_locale text DEFAULT 'zh-TW'::text,
    project_numbering_rule text DEFAULT 'PT-YYYY-#####'::text,
    sample_numbering_rule text DEFAULT 'SAMPLE-YYYYMM-#####'::text,
    equipment_numbering_rule text DEFAULT 'EQUIP-YYYY-#####'::text,
    report_numbering_rule text DEFAULT 'REPORT-YYYYMM-#####'::text,
    enabled_modules jsonb DEFAULT '[]'::jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    created_by character varying(100)
);


ALTER TABLE public.tenant_settings OWNER TO postgres;

--
-- Name: tenant_user; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.tenant_user (
    id character varying(50) DEFAULT public.gen_nano_id('tenant_user'::text) NOT NULL,
    central_user_id character varying(50),
    central_user_email public.citext,
    role character varying(50) NOT NULL,
    status character varying(20) DEFAULT 'ACTIVE'::character varying NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.tenant_user OWNER TO postgres;

--
-- Name: test_item; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.test_item (
    id character varying(100) DEFAULT public.gen_nano_id('test_item'::text) NOT NULL,
    standard_id character varying(100) NOT NULL,
    standard_code text,
    standard_version text,
    clause text NOT NULL,
    test_item_name text NOT NULL,
    document_key text,
    equipment_available jsonb,
    test_engineers jsonb,
    reviewers jsonb,
    isdeleted boolean DEFAULT false,
    deleted_at timestamp with time zone,
    deleted_by character varying(100),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    created_by character varying(100),
    updated_by character varying(100)
);


ALTER TABLE public.test_item OWNER TO postgres;

--
-- Name: test_report; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.test_report (
    id character varying(100) DEFAULT public.gen_nano_id('test_report'::text) NOT NULL,
    sub_project_id text NOT NULL,
    category text,
    status text,
    comment text,
    deadline timestamp with time zone,
    review_date timestamp with time zone,
    responsible_person character varying(100),
    reviewer character varying(100),
    document_key text,
    isdeleted boolean DEFAULT false,
    deleted_at timestamp with time zone,
    deleted_by character varying(100),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    created_by character varying(100),
    updated_by character varying(100)
);


ALTER TABLE public.test_report OWNER TO postgres;

--
-- Name: test_standard; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.test_standard (
    id character varying(100) DEFAULT public.gen_nano_id('test_standard'::text) NOT NULL,
    service_code text,
    standard_code text NOT NULL,
    sd_code text,
    standard_name text NOT NULL,
    standard_version text,
    standard_year text,
    standard_category text,
    standard_field text,
    remark text,
    status text,
    file_size text,
    document_key text,
    file_type text,
    file_name text,
    info_to_external text,
    superseded_standard text,
    cert_fields jsonb DEFAULT '[]'::jsonb,
    cert_name text,
    short_name text,
    standard_scope text,
    country text,
    country_code text,
    country_region text,
    country_region_letter text,
    expire_date text,
    effective_date text,
    mandatory_date text,
    link text,
    standard_name_for_quotation text,
    isdeleted boolean DEFAULT false,
    deleted_at timestamp with time zone,
    deleted_by character varying(100),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    created_by character varying(100),
    updated_by character varying(100)
);


ALTER TABLE public.test_standard OWNER TO postgres;

--
-- Name: test_suite; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.test_suite (
    id character varying(100) DEFAULT public.gen_nano_id('test_suite'::text) NOT NULL,
    project_id text,
    sub_project_id character varying(100),
    test_suite_code text,
    standard_id character varying(100),
    standard_code text,
    standard_version text,
    standard_year text,
    document_key text,
    test_tasks jsonb,
    isdeleted boolean DEFAULT false,
    deleted_at timestamp with time zone,
    deleted_by character varying(100),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    created_by character varying(100),
    updated_by character varying(100)
);


ALTER TABLE public.test_suite OWNER TO postgres;

--
-- Name: test_suite_status; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.test_suite_status (
    id character varying(100) DEFAULT public.gen_nano_id('test_suite_status'::text) NOT NULL,
    status_code text NOT NULL,
    status_name text NOT NULL,
    description text,
    is_active boolean DEFAULT true NOT NULL,
    is_default boolean DEFAULT false NOT NULL,
    sort_order integer DEFAULT 0,
    isdeleted boolean DEFAULT false,
    deleted_at timestamp with time zone,
    deleted_by character varying(100),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    created_by character varying(100),
    updated_by character varying(100)
);


ALTER TABLE public.test_suite_status OWNER TO postgres;

--
-- Name: test_task; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.test_task (
    id character varying(100) DEFAULT public.gen_nano_id('test_task'::text) NOT NULL,
    test_suite_id character varying(100),
    test_task_code text,
    standard_id character varying(100),
    standard_code text,
    standard_version text,
    standard_year text,
    clause text,
    test_item_name text,
    test_item_id character varying(100),
    tested_by text,
    equipment_used jsonb,
    sample_used jsonb,
    status_id character varying(100),
    document_key text,
    remark text,
    isdeleted boolean DEFAULT false,
    deleted_at timestamp with time zone,
    deleted_by character varying(100),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    created_by character varying(100),
    updated_by character varying(100)
);


ALTER TABLE public.test_task OWNER TO postgres;

--
-- Name: test_task_status; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.test_task_status (
    id character varying(100) DEFAULT public.gen_nano_id('test_task_status'::text) NOT NULL,
    status_code text NOT NULL,
    status_name text NOT NULL,
    description text,
    is_active boolean DEFAULT true NOT NULL,
    is_default boolean DEFAULT false NOT NULL,
    sort_order integer DEFAULT 0,
    isdeleted boolean DEFAULT false,
    deleted_at timestamp with time zone,
    deleted_by character varying(100),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    created_by character varying(100),
    updated_by character varying(100)
);


ALTER TABLE public.test_task_status OWNER TO postgres;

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
-- Name: uploaded_document; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.uploaded_document (
    id character varying(100) DEFAULT public.gen_nano_id('uploaded_doc'::text) NOT NULL,
    file_name text NOT NULL,
    file_type text,
    file_size bigint,
    storage_path text NOT NULL,
    sha256_hash text,
    uploaded_by character varying(100),
    uploaded_at timestamp with time zone DEFAULT now(),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    created_by character varying(100)
);


ALTER TABLE public.uploaded_document OWNER TO postgres;

--
-- Name: user_notice_delivery_log; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.user_notice_delivery_log (
    id text NOT NULL,
    tenant_id text NOT NULL,
    security_case_id text NOT NULL,
    report_artifact_id text,
    delivery_channel text NOT NULL,
    delivery_target text NOT NULL,
    published_at timestamp with time zone,
    published_by_user_id text,
    status text NOT NULL,
    notes text
);


ALTER TABLE public.user_notice_delivery_log OWNER TO postgres;

--
-- Name: user_os_preference; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.user_os_preference (
    id text DEFAULT public.gen_nano_id('user_os_pref'::text) NOT NULL,
    central_user_id text NOT NULL,
    recent_app_ids jsonb DEFAULT '[]'::jsonb NOT NULL,
    locale character varying(10) DEFAULT 'zh-Hant'::character varying NOT NULL,
    theme character varying(20) DEFAULT 'light'::character varying NOT NULL,
    ui_scale integer DEFAULT 100 NOT NULL,
    wallpaper character varying(255) DEFAULT 'default'::character varying NOT NULL,
    default_win_w integer DEFAULT 780 NOT NULL,
    default_win_h integer DEFAULT 470 NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    avatar_key character varying(500)
);


ALTER TABLE public.user_os_preference OWNER TO postgres;

--
-- Name: user_role; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.user_role (
    id character varying(100) DEFAULT public.gen_nano_id('user_role'::text) NOT NULL,
    personal_id character varying(100) NOT NULL,
    role_id character varying(100) NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    created_by character varying(100)
);


ALTER TABLE public.user_role OWNER TO postgres;

--
-- Name: workflow_def; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.workflow_def (
    id character varying(100) DEFAULT public.gen_nano_id('workflow_def'::text) NOT NULL,
    workflow_name text NOT NULL,
    description text,
    created_by character varying(100),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_by character varying(100),
    updated_at timestamp with time zone,
    deleted_by character varying(100),
    deleted_at timestamp with time zone,
    is_deleted boolean DEFAULT false
);


ALTER TABLE public.workflow_def OWNER TO postgres;

--
-- Name: workflow_instance; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.workflow_instance (
    id character varying(100) DEFAULT public.gen_nano_id('workflow_instance'::text) NOT NULL,
    workflow_def_id character varying(100) NOT NULL,
    business_object_id character varying(100),
    owner_personal_id character varying(100),
    instance_code text NOT NULL,
    instance_name text NOT NULL,
    initiator_account_id character varying(100),
    current_step_id character varying(100),
    status public."WorkflowInstanceStatus" DEFAULT 'pending'::public."WorkflowInstanceStatus" NOT NULL,
    started_at timestamp with time zone DEFAULT now() NOT NULL,
    completed_at timestamp with time zone,
    metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
    created_by character varying(100),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_by character varying(100),
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    is_deleted boolean DEFAULT false NOT NULL,
    deleted_at timestamp with time zone,
    deleted_by character varying(100)
);


ALTER TABLE public.workflow_instance OWNER TO postgres;

--
-- Name: workflow_step_def; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.workflow_step_def (
    id character varying(100) DEFAULT public.gen_nano_id('workflow_step_def'::text) NOT NULL,
    workflow_def_id character varying(100) NOT NULL,
    step_name text NOT NULL,
    approval_mode public."WorkflowApprovalMode" DEFAULT 'single'::public."WorkflowApprovalMode",
    step_order integer NOT NULL,
    created_by character varying(100),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_by character varying(100),
    updated_at timestamp with time zone,
    deleted_by character varying(100),
    deleted_at timestamp with time zone,
    is_deleted boolean DEFAULT false
);


ALTER TABLE public.workflow_step_def OWNER TO postgres;

--
-- Name: workflow_step_instance; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.workflow_step_instance (
    id character varying(100) DEFAULT public.gen_nano_id('workflow_step_instance'::text) NOT NULL,
    workflow_instance_id character varying(100) NOT NULL,
    workflow_step_def_id character varying(100) NOT NULL,
    status public."WorkflowStepStatus" DEFAULT 'pending'::public."WorkflowStepStatus" NOT NULL,
    started_at timestamp with time zone DEFAULT now() NOT NULL,
    completed_at timestamp with time zone,
    metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
    created_by character varying(100),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_by character varying(100),
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    is_deleted boolean DEFAULT false NOT NULL,
    deleted_at timestamp with time zone,
    deleted_by character varying(100)
);


ALTER TABLE public.workflow_step_instance OWNER TO postgres;

--
-- Name: workflow_task; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.workflow_task (
    id character varying(100) DEFAULT public.gen_nano_id('workflow_task'::text) NOT NULL,
    workflow_step_instance_id character varying(100) NOT NULL,
    workflow_task_def_id character varying(100),
    task_name text,
    assignee_account_id character varying(100),
    assignee_personal_id character varying(100),
    status public."WorkflowTaskStatus" DEFAULT 'pending'::public."WorkflowTaskStatus" NOT NULL,
    started_at timestamp with time zone DEFAULT now() NOT NULL,
    completed_at timestamp with time zone,
    decision text,
    decision_at timestamp with time zone,
    comments text,
    metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
    created_by character varying(100),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_by character varying(100),
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    is_deleted boolean DEFAULT false NOT NULL,
    deleted_at timestamp with time zone,
    deleted_by character varying(100)
);


ALTER TABLE public.workflow_task OWNER TO postgres;

--
-- Name: workflow_task_def; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.workflow_task_def (
    id character varying(100) DEFAULT public.gen_nano_id('workflow_task_def'::text) NOT NULL,
    workflow_step_def_id character varying(100) NOT NULL,
    task_name text NOT NULL,
    assignee_role text,
    assignee_type text,
    is_mandatory boolean DEFAULT true NOT NULL,
    on_approve_step_id character varying(100),
    on_reject_step_id character varying(100),
    metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
    created_by character varying(100),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_by character varying(100),
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    is_deleted boolean DEFAULT false NOT NULL
);


ALTER TABLE public.workflow_task_def OWNER TO postgres;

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
-- Name: bom_document_product_link bom_document_product_link_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.bom_document_product_link
    ADD CONSTRAINT bom_document_product_link_pkey PRIMARY KEY (id);


--
-- Name: bom_document_scan_run bom_document_scan_run_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.bom_document_scan_run
    ADD CONSTRAINT bom_document_scan_run_pkey PRIMARY KEY (id);


--
-- Name: bom_document_version bom_document_version_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.bom_document_version
    ADD CONSTRAINT bom_document_version_pkey PRIMARY KEY (id);


--
-- Name: bom_finding_impact_snapshot bom_finding_impact_snapshot_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.bom_finding_impact_snapshot
    ADD CONSTRAINT bom_finding_impact_snapshot_pkey PRIMARY KEY (id);


--
-- Name: bom_scan_log bom_scan_log_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.bom_scan_log
    ADD CONSTRAINT bom_scan_log_pkey PRIMARY KEY (id);


--
-- Name: business_object business_object_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.business_object
    ADD CONSTRAINT business_object_pkey PRIMARY KEY (id);


--
-- Name: calendar_exception calendar_exception_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.calendar_exception
    ADD CONSTRAINT calendar_exception_pkey PRIMARY KEY (id);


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
-- Name: case_decision_history case_decision_history_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.case_decision_history
    ADD CONSTRAINT case_decision_history_pkey PRIMARY KEY (id);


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
-- Name: cp_audit_log cp_audit_log_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.cp_audit_log
    ADD CONSTRAINT cp_audit_log_pkey PRIMARY KEY (id);


--
-- Name: cp_deliverable_plan cp_deliverable_plan_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.cp_deliverable_plan
    ADD CONSTRAINT cp_deliverable_plan_pkey PRIMARY KEY (deliverable_code);


--
-- Name: cp_document cp_document_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.cp_document
    ADD CONSTRAINT cp_document_pkey PRIMARY KEY (id);


--
-- Name: cp_document_version cp_document_version_document_id_version_no_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.cp_document_version
    ADD CONSTRAINT cp_document_version_document_id_version_no_key UNIQUE (document_id, version_no);


--
-- Name: cp_document_version cp_document_version_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.cp_document_version
    ADD CONSTRAINT cp_document_version_pkey PRIMARY KEY (id);


--
-- Name: cp_document cp_document_workspace_id_doc_code_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.cp_document
    ADD CONSTRAINT cp_document_workspace_id_doc_code_key UNIQUE (workspace_id, doc_code);


--
-- Name: cp_project_profile cp_project_profile_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.cp_project_profile
    ADD CONSTRAINT cp_project_profile_pkey PRIMARY KEY (id);


--
-- Name: cp_workspace cp_workspace_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.cp_workspace
    ADD CONSTRAINT cp_workspace_pkey PRIMARY KEY (id);


--
-- Name: cra_service_schema_version cra_service_schema_version_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.cra_service_schema_version
    ADD CONSTRAINT cra_service_schema_version_pkey PRIMARY KEY (service_key, scope_key, migration_name);


--
-- Name: cra_team_member cra_team_member_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.cra_team_member
    ADD CONSTRAINT cra_team_member_pkey PRIMARY KEY (id);


--
-- Name: delegation delegation_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.delegation
    ADD CONSTRAINT delegation_pkey PRIMARY KEY (id);


--
-- Name: department department_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.department
    ADD CONSTRAINT department_pkey PRIMARY KEY (id);


--
-- Name: document document_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.document
    ADD CONSTRAINT document_pkey PRIMARY KEY (id);


--
-- Name: document_type document_type_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.document_type
    ADD CONSTRAINT document_type_pkey PRIMARY KEY (id);


--
-- Name: document_type document_type_type_code_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.document_type
    ADD CONSTRAINT document_type_type_code_key UNIQUE (type_code);


--
-- Name: equipment_calibration equipment_calibration_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.equipment_calibration
    ADD CONSTRAINT equipment_calibration_pkey PRIMARY KEY (id);


--
-- Name: equipment_maintenance equipment_maintenance_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.equipment_maintenance
    ADD CONSTRAINT equipment_maintenance_pkey PRIMARY KEY (id);


--
-- Name: equipment equipment_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.equipment
    ADD CONSTRAINT equipment_pkey PRIMARY KEY (id);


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
-- Name: lane_draft_state lane_draft_state_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.lane_draft_state
    ADD CONSTRAINT lane_draft_state_pkey PRIMARY KEY (id);


--
-- Name: leave_request leave_request_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.leave_request
    ADD CONSTRAINT leave_request_pkey PRIMARY KEY (id);


--
-- Name: leave_type leave_type_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.leave_type
    ADD CONSTRAINT leave_type_pkey PRIMARY KEY (id);


--
-- Name: permission permission_permission_code_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.permission
    ADD CONSTRAINT permission_permission_code_key UNIQUE (permission_code);


--
-- Name: permission permission_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.permission
    ADD CONSTRAINT permission_pkey PRIMARY KEY (id);


--
-- Name: personal_department personal_department_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.personal_department
    ADD CONSTRAINT personal_department_pkey PRIMARY KEY (personal_id, department_id);


--
-- Name: personal personal_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.personal
    ADD CONSTRAINT personal_pkey PRIMARY KEY (id);


--
-- Name: personal_shift personal_shift_personal_id_shift_id_effective_from_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.personal_shift
    ADD CONSTRAINT personal_shift_personal_id_shift_id_effective_from_key UNIQUE (personal_id, shift_id, effective_from);


--
-- Name: personal_shift personal_shift_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.personal_shift
    ADD CONSTRAINT personal_shift_pkey PRIMARY KEY (id);


--
-- Name: personal personal_tenant_user_id_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.personal
    ADD CONSTRAINT personal_tenant_user_id_key UNIQUE (tenant_user_id);


--
-- Name: prf_status prf_status_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.prf_status
    ADD CONSTRAINT prf_status_pkey PRIMARY KEY (id);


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
-- Name: project project_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.project
    ADD CONSTRAINT project_pkey PRIMARY KEY (id);


--
-- Name: project project_project_code_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.project
    ADD CONSTRAINT project_project_code_key UNIQUE (project_code);


--
-- Name: project_request_form project_request_form_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.project_request_form
    ADD CONSTRAINT project_request_form_pkey PRIMARY KEY (id);


--
-- Name: project_request_form project_request_form_prf_code_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.project_request_form
    ADD CONSTRAINT project_request_form_prf_code_key UNIQUE (prf_code);


--
-- Name: project_status project_status_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.project_status
    ADD CONSTRAINT project_status_pkey PRIMARY KEY (id);


--
-- Name: report_artifact report_artifact_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.report_artifact
    ADD CONSTRAINT report_artifact_pkey PRIMARY KEY (id);


--
-- Name: report_export_file report_export_file_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.report_export_file
    ADD CONSTRAINT report_export_file_pkey PRIMARY KEY (id);


--
-- Name: report_export_job report_export_job_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.report_export_job
    ADD CONSTRAINT report_export_job_pkey PRIMARY KEY (id);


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
-- Name: required_document_for_standard required_document_for_standard_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.required_document_for_standard
    ADD CONSTRAINT required_document_for_standard_pkey PRIMARY KEY (id);


--
-- Name: role_permission role_permission_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.role_permission
    ADD CONSTRAINT role_permission_pkey PRIMARY KEY (id);


--
-- Name: role_permission role_permission_role_id_permission_id_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.role_permission
    ADD CONSTRAINT role_permission_role_id_permission_id_key UNIQUE (role_id, permission_id);


--
-- Name: role role_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.role
    ADD CONSTRAINT role_pkey PRIMARY KEY (id);


--
-- Name: sample_event sample_event_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.sample_event
    ADD CONSTRAINT sample_event_pkey PRIMARY KEY (id);


--
-- Name: sample sample_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.sample
    ADD CONSTRAINT sample_pkey PRIMARY KEY (id);


--
-- Name: sample sample_sample_code_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.sample
    ADD CONSTRAINT sample_sample_code_key UNIQUE (sample_code);


--
-- Name: security_case security_case_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.security_case
    ADD CONSTRAINT security_case_pkey PRIMARY KEY (id);


--
-- Name: shift shift_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.shift
    ADD CONSTRAINT shift_pkey PRIMARY KEY (id);


--
-- Name: shift shift_shift_code_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.shift
    ADD CONSTRAINT shift_shift_code_key UNIQUE (shift_code);


--
-- Name: standard standard_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.standard
    ADD CONSTRAINT standard_pkey PRIMARY KEY (id);


--
-- Name: standard_project_engineer standard_project_engineer_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.standard_project_engineer
    ADD CONSTRAINT standard_project_engineer_pkey PRIMARY KEY (id);


--
-- Name: standard_reviewer standard_reviewer_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.standard_reviewer
    ADD CONSTRAINT standard_reviewer_pkey PRIMARY KEY (id);


--
-- Name: standard_test_engineer standard_test_engineer_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.standard_test_engineer
    ADD CONSTRAINT standard_test_engineer_pkey PRIMARY KEY (id);


--
-- Name: status_history status_history_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.status_history
    ADD CONSTRAINT status_history_pkey PRIMARY KEY (id);


--
-- Name: sub_project_document_requirement sub_project_document_requirement_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.sub_project_document_requirement
    ADD CONSTRAINT sub_project_document_requirement_pkey PRIMARY KEY (id);


--
-- Name: sub_project sub_project_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.sub_project
    ADD CONSTRAINT sub_project_pkey PRIMARY KEY (id);


--
-- Name: sub_project_status sub_project_status_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.sub_project_status
    ADD CONSTRAINT sub_project_status_pkey PRIMARY KEY (id);


--
-- Name: sub_project sub_project_sub_project_code_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.sub_project
    ADD CONSTRAINT sub_project_sub_project_code_key UNIQUE (sub_project_code);


--
-- Name: sub_project_test_suite sub_project_test_suite_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.sub_project_test_suite
    ADD CONSTRAINT sub_project_test_suite_pkey PRIMARY KEY (id);


--
-- Name: submission_log submission_log_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.submission_log
    ADD CONSTRAINT submission_log_pkey PRIMARY KEY (id);


--
-- Name: system_identity system_identity_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.system_identity
    ADD CONSTRAINT system_identity_pkey PRIMARY KEY (id);


--
-- Name: tenant_audit_logs tenant_audit_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tenant_audit_logs
    ADD CONSTRAINT tenant_audit_logs_pkey PRIMARY KEY (id);


--
-- Name: tenant tenant_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tenant
    ADD CONSTRAINT tenant_pkey PRIMARY KEY (id);


--
-- Name: tenant_settings tenant_settings_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tenant_settings
    ADD CONSTRAINT tenant_settings_pkey PRIMARY KEY (id);


--
-- Name: tenant_user tenant_user_central_user_id_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tenant_user
    ADD CONSTRAINT tenant_user_central_user_id_key UNIQUE (central_user_id);


--
-- Name: tenant_user tenant_user_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.tenant_user
    ADD CONSTRAINT tenant_user_pkey PRIMARY KEY (id);


--
-- Name: test_item test_item_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.test_item
    ADD CONSTRAINT test_item_pkey PRIMARY KEY (id);


--
-- Name: test_report test_report_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.test_report
    ADD CONSTRAINT test_report_pkey PRIMARY KEY (id);


--
-- Name: test_standard test_standard_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.test_standard
    ADD CONSTRAINT test_standard_pkey PRIMARY KEY (id);


--
-- Name: test_suite test_suite_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.test_suite
    ADD CONSTRAINT test_suite_pkey PRIMARY KEY (id);


--
-- Name: test_suite_status test_suite_status_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.test_suite_status
    ADD CONSTRAINT test_suite_status_pkey PRIMARY KEY (id);


--
-- Name: test_task test_task_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.test_task
    ADD CONSTRAINT test_task_pkey PRIMARY KEY (id);


--
-- Name: test_task_status test_task_status_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.test_task_status
    ADD CONSTRAINT test_task_status_pkey PRIMARY KEY (id);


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
-- Name: uploaded_document uploaded_document_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.uploaded_document
    ADD CONSTRAINT uploaded_document_pkey PRIMARY KEY (id);


--
-- Name: user_notice_delivery_log user_notice_delivery_log_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_notice_delivery_log
    ADD CONSTRAINT user_notice_delivery_log_pkey PRIMARY KEY (id);


--
-- Name: user_os_preference user_os_preference_central_user_id_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_os_preference
    ADD CONSTRAINT user_os_preference_central_user_id_key UNIQUE (central_user_id);


--
-- Name: user_os_preference user_os_preference_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_os_preference
    ADD CONSTRAINT user_os_preference_pkey PRIMARY KEY (id);


--
-- Name: user_role user_role_personal_id_role_id_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_role
    ADD CONSTRAINT user_role_personal_id_role_id_key UNIQUE (personal_id, role_id);


--
-- Name: user_role user_role_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_role
    ADD CONSTRAINT user_role_pkey PRIMARY KEY (id);


--
-- Name: workflow_def workflow_def_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.workflow_def
    ADD CONSTRAINT workflow_def_pkey PRIMARY KEY (id);


--
-- Name: workflow_instance workflow_instance_instance_code_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.workflow_instance
    ADD CONSTRAINT workflow_instance_instance_code_key UNIQUE (instance_code);


--
-- Name: workflow_instance workflow_instance_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.workflow_instance
    ADD CONSTRAINT workflow_instance_pkey PRIMARY KEY (id);


--
-- Name: workflow_step_def workflow_step_def_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.workflow_step_def
    ADD CONSTRAINT workflow_step_def_pkey PRIMARY KEY (id);


--
-- Name: workflow_step_instance workflow_step_instance_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.workflow_step_instance
    ADD CONSTRAINT workflow_step_instance_pkey PRIMARY KEY (id);


--
-- Name: workflow_task_def workflow_task_def_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.workflow_task_def
    ADD CONSTRAINT workflow_task_def_pkey PRIMARY KEY (id);


--
-- Name: workflow_task workflow_task_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.workflow_task
    ADD CONSTRAINT workflow_task_pkey PRIMARY KEY (id);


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
-- Name: bom_document_product_link_bom_document_id_product_release_id_ke; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX bom_document_product_link_bom_document_id_product_release_id_ke ON public.bom_document_product_link USING btree (bom_document_id, product_release_id);


--
-- Name: bom_document_product_link_tenant_id_bom_document_id_linkage_sta; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX bom_document_product_link_tenant_id_bom_document_id_linkage_sta ON public.bom_document_product_link USING btree (tenant_id, bom_document_id, linkage_status);


--
-- Name: bom_document_product_link_tenant_id_product_release_id_linkage_; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX bom_document_product_link_tenant_id_product_release_id_linkage_ ON public.bom_document_product_link USING btree (tenant_id, product_release_id, linkage_status);


--
-- Name: bom_document_scan_run_tenant_id_bom_document_id_requested_a_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX bom_document_scan_run_tenant_id_bom_document_id_requested_a_idx ON public.bom_document_scan_run USING btree (tenant_id, bom_document_id, requested_at);


--
-- Name: bom_document_tenant_id_bom_number_version_label_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX bom_document_tenant_id_bom_number_version_label_idx ON public.bom_document USING btree (tenant_id, document_kind, bom_number, version_label);


--
-- Name: bom_document_tenant_id_document_kind_bom_number_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX bom_document_tenant_id_document_kind_bom_number_idx ON public.bom_document USING btree (tenant_id, document_kind, bom_number);


--
-- Name: bom_document_tenant_id_document_kind_created_at_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX bom_document_tenant_id_document_kind_created_at_idx ON public.bom_document USING btree (tenant_id, document_kind, created_at);


--
-- Name: bom_document_tenant_id_file_asset_id_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX bom_document_tenant_id_file_asset_id_idx ON public.bom_document USING btree (tenant_id, file_asset_id);


--
-- Name: bom_document_tenant_id_logical_bom_key_is_current_version_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX bom_document_tenant_id_logical_bom_key_is_current_version_idx ON public.bom_document USING btree (tenant_id, logical_bom_key, is_current_version);


--
-- Name: bom_document_tenant_id_product_release_id_document_kind_is_curr; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX bom_document_tenant_id_product_release_id_document_kind_is_curr ON public.bom_document USING btree (tenant_id, product_release_id, document_kind, is_current_version);


--
-- Name: bom_document_tenant_id_storage_provider_upload_status_created_a; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX bom_document_tenant_id_storage_provider_upload_status_created_a ON public.bom_document USING btree (tenant_id, storage_provider, upload_status, created_at);


--
-- Name: bom_document_tenant_id_upload_status_created_at_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX bom_document_tenant_id_upload_status_created_at_idx ON public.bom_document USING btree (tenant_id, upload_status, created_at);


--
-- Name: bom_document_version_bom_document_id_version_order_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX bom_document_version_bom_document_id_version_order_key ON public.bom_document_version USING btree (bom_document_id, version_order);


--
-- Name: bom_document_version_tenant_id_bom_document_id_version_order_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX bom_document_version_tenant_id_bom_document_id_version_order_id ON public.bom_document_version USING btree (tenant_id, bom_document_id, version_order);


--
-- Name: bom_finding_impact_snapshot_tenant_id_bom_document_id_captured_; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX bom_finding_impact_snapshot_tenant_id_bom_document_id_captured_ ON public.bom_finding_impact_snapshot USING btree (tenant_id, bom_document_id, captured_at);


--
-- Name: bom_finding_impact_snapshot_tenant_id_bom_document_scan_run_id_; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX bom_finding_impact_snapshot_tenant_id_bom_document_scan_run_id_ ON public.bom_finding_impact_snapshot USING btree (tenant_id, bom_document_scan_run_id, captured_at);


--
-- Name: bom_finding_impact_snapshot_tenant_id_security_case_id_captured; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX bom_finding_impact_snapshot_tenant_id_security_case_id_captured ON public.bom_finding_impact_snapshot USING btree (tenant_id, security_case_id, captured_at);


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
-- Name: case_decision_history_tenant_id_security_case_id_decided_at_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX case_decision_history_tenant_id_security_case_id_decided_at_idx ON public.case_decision_history USING btree (tenant_id, security_case_id, decided_at DESC);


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
-- Name: case_reporting_clock_tenant_id_editable_now_due_at_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX case_reporting_clock_tenant_id_editable_now_due_at_idx ON public.case_reporting_clock USING btree (tenant_id, editable_now, due_at);


--
-- Name: case_reporting_clock_tenant_id_lane_state_due_at_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX case_reporting_clock_tenant_id_lane_state_due_at_idx ON public.case_reporting_clock USING btree (tenant_id, lane_state, due_at);


--
-- Name: case_reporting_clock_tenant_id_security_case_id_clock_type_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX case_reporting_clock_tenant_id_security_case_id_clock_type_idx ON public.case_reporting_clock USING btree (tenant_id, security_case_id, clock_type);


--
-- Name: case_reporting_clock_tenant_id_security_case_id_sequence_order_; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX case_reporting_clock_tenant_id_security_case_id_sequence_order_ ON public.case_reporting_clock USING btree (tenant_id, security_case_id, sequence_order);


--
-- Name: case_timeline_event_tenant_id_security_case_id_event_at_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX case_timeline_event_tenant_id_security_case_id_event_at_idx ON public.case_timeline_event USING btree (tenant_id, security_case_id, event_at);


--
-- Name: case_user_notification_security_case_id_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX case_user_notification_security_case_id_key ON public.case_user_notification USING btree (security_case_id);


--
-- Name: case_user_notification_tenant_id_publish_state_due_at_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX case_user_notification_tenant_id_publish_state_due_at_idx ON public.case_user_notification USING btree (tenant_id, publish_state, due_at);


--
-- Name: case_workflow_stage_tenant_id_security_case_id_sort_order_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX case_workflow_stage_tenant_id_security_case_id_sort_order_idx ON public.case_workflow_stage USING btree (tenant_id, security_case_id, sort_order);


--
-- Name: cra_team_member_tenant_id_cra_role_status_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX cra_team_member_tenant_id_cra_role_status_idx ON public.cra_team_member USING btree (tenant_id, cra_role, status);


--
-- Name: cra_team_member_tenant_id_login_id_status_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX cra_team_member_tenant_id_login_id_status_idx ON public.cra_team_member USING btree (tenant_id, login_id, status);


--
-- Name: cra_team_member_tenant_id_user_email_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX cra_team_member_tenant_id_user_email_key ON public.cra_team_member USING btree (tenant_id, user_email);


--
-- Name: evidence_item_tenant_id_security_case_id_updated_at_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX evidence_item_tenant_id_security_case_id_updated_at_idx ON public.evidence_item USING btree (tenant_id, security_case_id, updated_at);


--
-- Name: idx_business_object_record; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_business_object_record ON public.business_object USING btree (record_id);


--
-- Name: idx_business_object_type; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_business_object_type ON public.business_object USING btree (object_type);


--
-- Name: idx_calibration_equipment; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_calibration_equipment ON public.equipment_calibration USING btree (equipment_id);


--
-- Name: idx_country_code; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_country_code ON public.standard USING btree (country_code);


--
-- Name: idx_country_region; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_country_region ON public.standard USING btree (country_region);


--
-- Name: idx_cp_audit_log_entity; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_cp_audit_log_entity ON public.cp_audit_log USING btree (entity_type, entity_id, created_at DESC);


--
-- Name: idx_cp_document_version_doc; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_cp_document_version_doc ON public.cp_document_version USING btree (document_id, version_no DESC);


--
-- Name: idx_cp_document_workspace; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_cp_document_workspace ON public.cp_document USING btree (workspace_id);


--
-- Name: idx_equipment_code; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_equipment_code ON public.equipment USING btree (equipment_code);


--
-- Name: idx_idseqtracker_table; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_idseqtracker_table ON public.id_sequence_tracker USING btree (table_name);


--
-- Name: idx_maint_equipment; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_maint_equipment ON public.equipment_maintenance USING btree (equipment_id);


--
-- Name: idx_prf_code; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_prf_code ON public.project_request_form USING btree (prf_code);


--
-- Name: idx_project_code; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_project_code ON public.project USING btree (project_code);


--
-- Name: idx_reqdoc_document; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_reqdoc_document ON public.required_document_for_standard USING btree (document_type_id);


--
-- Name: idx_reqdoc_standard; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_reqdoc_standard ON public.required_document_for_standard USING btree (standard_id);


--
-- Name: idx_sample_code; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_sample_code ON public.sample USING btree (sample_code);


--
-- Name: idx_sample_event_sample; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_sample_event_sample ON public.sample_event USING btree (sample_id);


--
-- Name: idx_sample_project; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_sample_project ON public.sample USING btree (project_id);


--
-- Name: idx_standard_code; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX idx_standard_code ON public.standard USING btree (standard_code);


--
-- Name: idx_status_history_project; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_status_history_project ON public.status_history USING btree (project_id);


--
-- Name: idx_sub_project_project; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_sub_project_project ON public.sub_project USING btree (project_id);


--
-- Name: idx_subproj_suite_subproj; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_subproj_suite_subproj ON public.sub_project_test_suite USING btree (sub_project_id);


--
-- Name: idx_tenant_audit_logs_performed_time; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_tenant_audit_logs_performed_time ON public.tenant_audit_logs USING btree (performed_at);


--
-- Name: idx_tenant_audit_logs_record; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_tenant_audit_logs_record ON public.tenant_audit_logs USING btree (record_id);


--
-- Name: idx_tenant_audit_logs_table; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_tenant_audit_logs_table ON public.tenant_audit_logs USING btree (table_name);


--
-- Name: idx_tenant_settings_company; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX idx_tenant_settings_company ON public.tenant_settings USING btree (company_code);


--
-- Name: idx_test_item_standard; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_test_item_standard ON public.test_item USING btree (standard_id);


--
-- Name: idx_test_report_sub_project; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_test_report_sub_project ON public.test_report USING btree (sub_project_id);


--
-- Name: idx_test_standard_category; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_test_standard_category ON public.test_standard USING btree (standard_category);


--
-- Name: idx_test_standard_country_code; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_test_standard_country_code ON public.test_standard USING btree (country_code);


--
-- Name: idx_test_standard_country_region; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_test_standard_country_region ON public.test_standard USING btree (country_region);


--
-- Name: idx_test_standard_field; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_test_standard_field ON public.test_standard USING btree (standard_field);


--
-- Name: idx_test_suite_project; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_test_suite_project ON public.test_suite USING btree (project_id);


--
-- Name: idx_test_suite_sub_project; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_test_suite_sub_project ON public.test_suite USING btree (sub_project_id);


--
-- Name: idx_test_task_suite; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_test_task_suite ON public.test_task USING btree (test_suite_id);


--
-- Name: lane_draft_state_tenant_id_security_case_id_lane_type_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX lane_draft_state_tenant_id_security_case_id_lane_type_key ON public.lane_draft_state USING btree (tenant_id, security_case_id, lane_type);


--
-- Name: lane_draft_state_tenant_id_updated_at_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX lane_draft_state_tenant_id_updated_at_idx ON public.lane_draft_state USING btree (tenant_id, updated_at DESC);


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
-- Name: report_artifact_tenant_id_package_role_current_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX report_artifact_tenant_id_package_role_current_idx ON public.report_artifact USING btree (tenant_id, package_role, is_current_revision);


--
-- Name: report_artifact_tenant_id_report_id_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX report_artifact_tenant_id_report_id_key ON public.report_artifact USING btree (tenant_id, report_id);


--
-- Name: report_artifact_tenant_id_report_type_status_created_at_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX report_artifact_tenant_id_report_type_status_created_at_idx ON public.report_artifact USING btree (tenant_id, report_type, status, created_at DESC);


--
-- Name: report_artifact_tenant_id_security_case_id_lane_type_current_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX report_artifact_tenant_id_security_case_id_lane_type_current_id ON public.report_artifact USING btree (tenant_id, security_case_id, lane_type, is_current_revision);


--
-- Name: report_artifact_tenant_id_security_case_id_report_type_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX report_artifact_tenant_id_security_case_id_report_type_idx ON public.report_artifact USING btree (tenant_id, security_case_id, report_type);


--
-- Name: report_export_file_tenant_id_report_artifact_id_created_at_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX report_export_file_tenant_id_report_artifact_id_created_at_idx ON public.report_export_file USING btree (tenant_id, report_artifact_id, created_at);


--
-- Name: report_export_job_tenant_id_report_artifact_id_created_at_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX report_export_job_tenant_id_report_artifact_id_created_at_idx ON public.report_export_job USING btree (tenant_id, report_artifact_id, created_at);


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
-- Name: security_case_tenant_id_current_lane_type_next_due_at_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX security_case_tenant_id_current_lane_type_next_due_at_idx ON public.security_case USING btree (tenant_id, current_lane_type, next_due_at);


--
-- Name: security_case_tenant_id_qualification_state_updated_at_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX security_case_tenant_id_qualification_state_updated_at_idx ON public.security_case USING btree (tenant_id, qualification_state, updated_at DESC);


--
-- Name: security_case_tenant_id_reporting_path_type_next_due_at_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX security_case_tenant_id_reporting_path_type_next_due_at_idx ON public.security_case USING btree (tenant_id, reporting_path_type, next_due_at);


--
-- Name: security_case_tenant_id_vulnerability_id_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX security_case_tenant_id_vulnerability_id_key ON public.security_case USING btree (tenant_id, vulnerability_id);


--
-- Name: submission_log_tenant_id_report_artifact_id_submitted_at_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX submission_log_tenant_id_report_artifact_id_submitted_at_idx ON public.submission_log USING btree (tenant_id, report_artifact_id, submitted_at DESC);


--
-- Name: submission_log_tenant_id_security_case_id_lane_type_submitted_a; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX submission_log_tenant_id_security_case_id_lane_type_submitted_a ON public.submission_log USING btree (tenant_id, security_case_id, lane_type, submitted_at DESC);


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
-- Name: uq_prf_status_code; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX uq_prf_status_code ON public.prf_status USING btree (status_code);


--
-- Name: uq_project_status_code; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX uq_project_status_code ON public.project_status USING btree (status_code);


--
-- Name: uq_sub_project_status_code; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX uq_sub_project_status_code ON public.sub_project_status USING btree (status_code);


--
-- Name: uq_test_standard_code_version; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX uq_test_standard_code_version ON public.test_standard USING btree (standard_code, standard_version);


--
-- Name: uq_test_suite_status_code; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX uq_test_suite_status_code ON public.test_suite_status USING btree (status_code);


--
-- Name: uq_test_task_status_code; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX uq_test_task_status_code ON public.test_task_status USING btree (status_code);


--
-- Name: user_notice_delivery_log_tenant_id_security_case_id_published_a; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX user_notice_delivery_log_tenant_id_security_case_id_published_a ON public.user_notice_delivery_log USING btree (tenant_id, security_case_id, published_at DESC);


--
-- Name: workspace_preference_tenant_id_scope_key_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX workspace_preference_tenant_id_scope_key_key ON public.workspace_preference USING btree (tenant_id, scope, key);


--
-- Name: delegation trg_insert_audit_log; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_insert_audit_log AFTER INSERT OR DELETE OR UPDATE ON public.delegation FOR EACH ROW EXECUTE FUNCTION public.trg_insert_audit_log();


--
-- Name: department trg_insert_audit_log; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_insert_audit_log AFTER INSERT OR DELETE OR UPDATE ON public.department FOR EACH ROW EXECUTE FUNCTION public.trg_insert_audit_log();


--
-- Name: document trg_insert_audit_log; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_insert_audit_log AFTER INSERT OR DELETE OR UPDATE ON public.document FOR EACH ROW EXECUTE FUNCTION public.trg_insert_audit_log();


--
-- Name: equipment trg_insert_audit_log; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_insert_audit_log AFTER INSERT OR DELETE OR UPDATE ON public.equipment FOR EACH ROW EXECUTE FUNCTION public.trg_insert_audit_log();


--
-- Name: equipment_calibration trg_insert_audit_log; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_insert_audit_log AFTER INSERT OR DELETE OR UPDATE ON public.equipment_calibration FOR EACH ROW EXECUTE FUNCTION public.trg_insert_audit_log();


--
-- Name: equipment_maintenance trg_insert_audit_log; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_insert_audit_log AFTER INSERT OR DELETE OR UPDATE ON public.equipment_maintenance FOR EACH ROW EXECUTE FUNCTION public.trg_insert_audit_log();


--
-- Name: leave_request trg_insert_audit_log; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_insert_audit_log AFTER INSERT OR DELETE OR UPDATE ON public.leave_request FOR EACH ROW EXECUTE FUNCTION public.trg_insert_audit_log();


--
-- Name: leave_type trg_insert_audit_log; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_insert_audit_log AFTER INSERT OR DELETE OR UPDATE ON public.leave_type FOR EACH ROW EXECUTE FUNCTION public.trg_insert_audit_log();


--
-- Name: permission trg_insert_audit_log; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_insert_audit_log AFTER INSERT OR DELETE OR UPDATE ON public.permission FOR EACH ROW EXECUTE FUNCTION public.trg_insert_audit_log();


--
-- Name: personal trg_insert_audit_log; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_insert_audit_log AFTER INSERT OR DELETE OR UPDATE ON public.personal FOR EACH ROW EXECUTE FUNCTION public.trg_insert_audit_log();


--
-- Name: project trg_insert_audit_log; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_insert_audit_log AFTER INSERT OR DELETE OR UPDATE ON public.project FOR EACH ROW EXECUTE FUNCTION public.trg_insert_audit_log();


--
-- Name: project_request_form trg_insert_audit_log; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_insert_audit_log AFTER INSERT OR DELETE OR UPDATE ON public.project_request_form FOR EACH ROW EXECUTE FUNCTION public.trg_insert_audit_log();


--
-- Name: role trg_insert_audit_log; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_insert_audit_log AFTER INSERT OR DELETE OR UPDATE ON public.role FOR EACH ROW EXECUTE FUNCTION public.trg_insert_audit_log();


--
-- Name: sample trg_insert_audit_log; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_insert_audit_log AFTER INSERT OR DELETE OR UPDATE ON public.sample FOR EACH ROW EXECUTE FUNCTION public.trg_insert_audit_log();


--
-- Name: shift trg_insert_audit_log; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_insert_audit_log AFTER INSERT OR DELETE OR UPDATE ON public.shift FOR EACH ROW EXECUTE FUNCTION public.trg_insert_audit_log();


--
-- Name: status_history trg_insert_audit_log; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_insert_audit_log AFTER INSERT OR DELETE OR UPDATE ON public.status_history FOR EACH ROW EXECUTE FUNCTION public.trg_insert_audit_log();


--
-- Name: sub_project trg_insert_audit_log; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_insert_audit_log AFTER INSERT OR DELETE OR UPDATE ON public.sub_project FOR EACH ROW EXECUTE FUNCTION public.trg_insert_audit_log();


--
-- Name: sub_project_document_requirement trg_insert_audit_log; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_insert_audit_log AFTER INSERT OR DELETE OR UPDATE ON public.sub_project_document_requirement FOR EACH ROW EXECUTE FUNCTION public.trg_insert_audit_log();


--
-- Name: test_item trg_insert_audit_log; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_insert_audit_log AFTER INSERT OR DELETE OR UPDATE ON public.test_item FOR EACH ROW EXECUTE FUNCTION public.trg_insert_audit_log();


--
-- Name: test_report trg_insert_audit_log; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_insert_audit_log AFTER INSERT OR DELETE OR UPDATE ON public.test_report FOR EACH ROW EXECUTE FUNCTION public.trg_insert_audit_log();


--
-- Name: test_standard trg_insert_audit_log; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_insert_audit_log AFTER INSERT OR DELETE OR UPDATE ON public.test_standard FOR EACH ROW EXECUTE FUNCTION public.trg_insert_audit_log();


--
-- Name: test_suite trg_insert_audit_log; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_insert_audit_log AFTER INSERT OR DELETE OR UPDATE ON public.test_suite FOR EACH ROW EXECUTE FUNCTION public.trg_insert_audit_log();


--
-- Name: test_suite_status trg_insert_audit_log; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_insert_audit_log AFTER INSERT OR DELETE OR UPDATE ON public.test_suite_status FOR EACH ROW EXECUTE FUNCTION public.trg_insert_audit_log();


--
-- Name: test_task trg_insert_audit_log; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_insert_audit_log AFTER INSERT OR DELETE OR UPDATE ON public.test_task FOR EACH ROW EXECUTE FUNCTION public.trg_insert_audit_log();


--
-- Name: test_task_status trg_insert_audit_log; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_insert_audit_log AFTER INSERT OR DELETE OR UPDATE ON public.test_task_status FOR EACH ROW EXECUTE FUNCTION public.trg_insert_audit_log();


--
-- Name: workflow_def trg_insert_audit_log; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_insert_audit_log AFTER INSERT OR DELETE OR UPDATE ON public.workflow_def FOR EACH ROW EXECUTE FUNCTION public.trg_insert_audit_log();


--
-- Name: workflow_instance trg_insert_audit_log; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_insert_audit_log AFTER INSERT OR DELETE OR UPDATE ON public.workflow_instance FOR EACH ROW EXECUTE FUNCTION public.trg_insert_audit_log();


--
-- Name: workflow_step_def trg_insert_audit_log; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_insert_audit_log AFTER INSERT OR DELETE OR UPDATE ON public.workflow_step_def FOR EACH ROW EXECUTE FUNCTION public.trg_insert_audit_log();


--
-- Name: workflow_step_instance trg_insert_audit_log; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_insert_audit_log AFTER INSERT OR DELETE OR UPDATE ON public.workflow_step_instance FOR EACH ROW EXECUTE FUNCTION public.trg_insert_audit_log();


--
-- Name: workflow_task trg_insert_audit_log; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_insert_audit_log AFTER INSERT OR DELETE OR UPDATE ON public.workflow_task FOR EACH ROW EXECUTE FUNCTION public.trg_insert_audit_log();


--
-- Name: business_object trg_set_audit_user; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_set_audit_user BEFORE INSERT OR UPDATE ON public.business_object FOR EACH ROW EXECUTE FUNCTION public.trg_set_audit_user();


--
-- Name: calendar_exception trg_set_audit_user; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_set_audit_user BEFORE INSERT OR UPDATE ON public.calendar_exception FOR EACH ROW EXECUTE FUNCTION public.trg_set_audit_user();


--
-- Name: delegation trg_set_audit_user; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_set_audit_user BEFORE INSERT OR UPDATE ON public.delegation FOR EACH ROW EXECUTE FUNCTION public.trg_set_audit_user();


--
-- Name: department trg_set_audit_user; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_set_audit_user BEFORE INSERT OR UPDATE ON public.department FOR EACH ROW EXECUTE FUNCTION public.trg_set_audit_user();


--
-- Name: document trg_set_audit_user; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_set_audit_user BEFORE INSERT OR UPDATE ON public.document FOR EACH ROW EXECUTE FUNCTION public.trg_set_audit_user();


--
-- Name: document_type trg_set_audit_user; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_set_audit_user BEFORE INSERT OR UPDATE ON public.document_type FOR EACH ROW EXECUTE FUNCTION public.trg_set_audit_user();


--
-- Name: equipment trg_set_audit_user; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_set_audit_user BEFORE INSERT OR UPDATE ON public.equipment FOR EACH ROW EXECUTE FUNCTION public.trg_set_audit_user();


--
-- Name: equipment_calibration trg_set_audit_user; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_set_audit_user BEFORE INSERT OR UPDATE ON public.equipment_calibration FOR EACH ROW EXECUTE FUNCTION public.trg_set_audit_user();


--
-- Name: equipment_maintenance trg_set_audit_user; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_set_audit_user BEFORE INSERT OR UPDATE ON public.equipment_maintenance FOR EACH ROW EXECUTE FUNCTION public.trg_set_audit_user();


--
-- Name: id_sequence_tracker trg_set_audit_user; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_set_audit_user BEFORE INSERT OR UPDATE ON public.id_sequence_tracker FOR EACH ROW EXECUTE FUNCTION public.trg_set_audit_user();


--
-- Name: leave_request trg_set_audit_user; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_set_audit_user BEFORE INSERT OR UPDATE ON public.leave_request FOR EACH ROW EXECUTE FUNCTION public.trg_set_audit_user();


--
-- Name: leave_type trg_set_audit_user; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_set_audit_user BEFORE INSERT OR UPDATE ON public.leave_type FOR EACH ROW EXECUTE FUNCTION public.trg_set_audit_user();


--
-- Name: permission trg_set_audit_user; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_set_audit_user BEFORE INSERT OR UPDATE ON public.permission FOR EACH ROW EXECUTE FUNCTION public.trg_set_audit_user();


--
-- Name: personal trg_set_audit_user; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_set_audit_user BEFORE INSERT OR UPDATE ON public.personal FOR EACH ROW EXECUTE FUNCTION public.trg_set_audit_user();


--
-- Name: personal_department trg_set_audit_user; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_set_audit_user BEFORE INSERT OR UPDATE ON public.personal_department FOR EACH ROW EXECUTE FUNCTION public.trg_set_audit_user();


--
-- Name: personal_shift trg_set_audit_user; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_set_audit_user BEFORE INSERT OR UPDATE ON public.personal_shift FOR EACH ROW EXECUTE FUNCTION public.trg_set_audit_user();


--
-- Name: prf_status trg_set_audit_user; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_set_audit_user BEFORE INSERT OR UPDATE ON public.prf_status FOR EACH ROW EXECUTE FUNCTION public.trg_set_audit_user();


--
-- Name: project trg_set_audit_user; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_set_audit_user BEFORE INSERT OR UPDATE ON public.project FOR EACH ROW EXECUTE FUNCTION public.trg_set_audit_user();


--
-- Name: project_request_form trg_set_audit_user; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_set_audit_user BEFORE INSERT OR UPDATE ON public.project_request_form FOR EACH ROW EXECUTE FUNCTION public.trg_set_audit_user();


--
-- Name: project_status trg_set_audit_user; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_set_audit_user BEFORE INSERT OR UPDATE ON public.project_status FOR EACH ROW EXECUTE FUNCTION public.trg_set_audit_user();


--
-- Name: required_document_for_standard trg_set_audit_user; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_set_audit_user BEFORE INSERT OR UPDATE ON public.required_document_for_standard FOR EACH ROW EXECUTE FUNCTION public.trg_set_audit_user();


--
-- Name: role trg_set_audit_user; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_set_audit_user BEFORE INSERT OR UPDATE ON public.role FOR EACH ROW EXECUTE FUNCTION public.trg_set_audit_user();


--
-- Name: role_permission trg_set_audit_user; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_set_audit_user BEFORE INSERT OR UPDATE ON public.role_permission FOR EACH ROW EXECUTE FUNCTION public.trg_set_audit_user();


--
-- Name: sample trg_set_audit_user; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_set_audit_user BEFORE INSERT OR UPDATE ON public.sample FOR EACH ROW EXECUTE FUNCTION public.trg_set_audit_user();


--
-- Name: sample_event trg_set_audit_user; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_set_audit_user BEFORE INSERT OR UPDATE ON public.sample_event FOR EACH ROW EXECUTE FUNCTION public.trg_set_audit_user();


--
-- Name: shift trg_set_audit_user; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_set_audit_user BEFORE INSERT OR UPDATE ON public.shift FOR EACH ROW EXECUTE FUNCTION public.trg_set_audit_user();


--
-- Name: standard trg_set_audit_user; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_set_audit_user BEFORE INSERT OR UPDATE ON public.standard FOR EACH ROW EXECUTE FUNCTION public.trg_set_audit_user();


--
-- Name: standard_project_engineer trg_set_audit_user; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_set_audit_user BEFORE INSERT OR UPDATE ON public.standard_project_engineer FOR EACH ROW EXECUTE FUNCTION public.trg_set_audit_user();


--
-- Name: standard_reviewer trg_set_audit_user; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_set_audit_user BEFORE INSERT OR UPDATE ON public.standard_reviewer FOR EACH ROW EXECUTE FUNCTION public.trg_set_audit_user();


--
-- Name: standard_test_engineer trg_set_audit_user; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_set_audit_user BEFORE INSERT OR UPDATE ON public.standard_test_engineer FOR EACH ROW EXECUTE FUNCTION public.trg_set_audit_user();


--
-- Name: status_history trg_set_audit_user; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_set_audit_user BEFORE INSERT OR UPDATE ON public.status_history FOR EACH ROW EXECUTE FUNCTION public.trg_set_audit_user();


--
-- Name: sub_project trg_set_audit_user; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_set_audit_user BEFORE INSERT OR UPDATE ON public.sub_project FOR EACH ROW EXECUTE FUNCTION public.trg_set_audit_user();


--
-- Name: sub_project_document_requirement trg_set_audit_user; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_set_audit_user BEFORE INSERT OR UPDATE ON public.sub_project_document_requirement FOR EACH ROW EXECUTE FUNCTION public.trg_set_audit_user();


--
-- Name: sub_project_status trg_set_audit_user; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_set_audit_user BEFORE INSERT OR UPDATE ON public.sub_project_status FOR EACH ROW EXECUTE FUNCTION public.trg_set_audit_user();


--
-- Name: sub_project_test_suite trg_set_audit_user; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_set_audit_user BEFORE INSERT OR UPDATE ON public.sub_project_test_suite FOR EACH ROW EXECUTE FUNCTION public.trg_set_audit_user();


--
-- Name: tenant_audit_logs trg_set_audit_user; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_set_audit_user BEFORE INSERT OR UPDATE ON public.tenant_audit_logs FOR EACH ROW EXECUTE FUNCTION public.trg_set_audit_user();


--
-- Name: tenant_settings trg_set_audit_user; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_set_audit_user BEFORE INSERT OR UPDATE ON public.tenant_settings FOR EACH ROW EXECUTE FUNCTION public.trg_set_audit_user();


--
-- Name: tenant_user trg_set_audit_user; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_set_audit_user BEFORE INSERT OR UPDATE ON public.tenant_user FOR EACH ROW EXECUTE FUNCTION public.trg_set_audit_user();


--
-- Name: test_item trg_set_audit_user; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_set_audit_user BEFORE INSERT OR UPDATE ON public.test_item FOR EACH ROW EXECUTE FUNCTION public.trg_set_audit_user();


--
-- Name: test_report trg_set_audit_user; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_set_audit_user BEFORE INSERT OR UPDATE ON public.test_report FOR EACH ROW EXECUTE FUNCTION public.trg_set_audit_user();


--
-- Name: test_standard trg_set_audit_user; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_set_audit_user BEFORE INSERT OR UPDATE ON public.test_standard FOR EACH ROW EXECUTE FUNCTION public.trg_set_audit_user();


--
-- Name: test_suite trg_set_audit_user; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_set_audit_user BEFORE INSERT OR UPDATE ON public.test_suite FOR EACH ROW EXECUTE FUNCTION public.trg_set_audit_user();


--
-- Name: test_suite_status trg_set_audit_user; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_set_audit_user BEFORE INSERT OR UPDATE ON public.test_suite_status FOR EACH ROW EXECUTE FUNCTION public.trg_set_audit_user();


--
-- Name: test_task trg_set_audit_user; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_set_audit_user BEFORE INSERT OR UPDATE ON public.test_task FOR EACH ROW EXECUTE FUNCTION public.trg_set_audit_user();


--
-- Name: test_task_status trg_set_audit_user; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_set_audit_user BEFORE INSERT OR UPDATE ON public.test_task_status FOR EACH ROW EXECUTE FUNCTION public.trg_set_audit_user();


--
-- Name: uploaded_document trg_set_audit_user; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_set_audit_user BEFORE INSERT OR UPDATE ON public.uploaded_document FOR EACH ROW EXECUTE FUNCTION public.trg_set_audit_user();


--
-- Name: user_role trg_set_audit_user; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_set_audit_user BEFORE INSERT OR UPDATE ON public.user_role FOR EACH ROW EXECUTE FUNCTION public.trg_set_audit_user();


--
-- Name: workflow_def trg_set_audit_user; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_set_audit_user BEFORE INSERT OR UPDATE ON public.workflow_def FOR EACH ROW EXECUTE FUNCTION public.trg_set_audit_user();


--
-- Name: workflow_instance trg_set_audit_user; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_set_audit_user BEFORE INSERT OR UPDATE ON public.workflow_instance FOR EACH ROW EXECUTE FUNCTION public.trg_set_audit_user();


--
-- Name: workflow_step_def trg_set_audit_user; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_set_audit_user BEFORE INSERT OR UPDATE ON public.workflow_step_def FOR EACH ROW EXECUTE FUNCTION public.trg_set_audit_user();


--
-- Name: workflow_step_instance trg_set_audit_user; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_set_audit_user BEFORE INSERT OR UPDATE ON public.workflow_step_instance FOR EACH ROW EXECUTE FUNCTION public.trg_set_audit_user();


--
-- Name: workflow_task trg_set_audit_user; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_set_audit_user BEFORE INSERT OR UPDATE ON public.workflow_task FOR EACH ROW EXECUTE FUNCTION public.trg_set_audit_user();


--
-- Name: workflow_task_def trg_set_audit_user; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_set_audit_user BEFORE INSERT OR UPDATE ON public.workflow_task_def FOR EACH ROW EXECUTE FUNCTION public.trg_set_audit_user();


--
-- Name: delegation trg_set_deleted_flags; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_set_deleted_flags BEFORE UPDATE ON public.delegation FOR EACH ROW EXECUTE FUNCTION public.trg_set_deleted_flags();


--
-- Name: department trg_set_deleted_flags; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_set_deleted_flags BEFORE UPDATE ON public.department FOR EACH ROW EXECUTE FUNCTION public.trg_set_deleted_flags();


--
-- Name: document trg_set_deleted_flags; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_set_deleted_flags BEFORE UPDATE ON public.document FOR EACH ROW EXECUTE FUNCTION public.trg_set_deleted_flags();


--
-- Name: equipment trg_set_deleted_flags; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_set_deleted_flags BEFORE UPDATE ON public.equipment FOR EACH ROW EXECUTE FUNCTION public.trg_set_deleted_flags();


--
-- Name: equipment_calibration trg_set_deleted_flags; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_set_deleted_flags BEFORE UPDATE ON public.equipment_calibration FOR EACH ROW EXECUTE FUNCTION public.trg_set_deleted_flags();


--
-- Name: equipment_maintenance trg_set_deleted_flags; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_set_deleted_flags BEFORE UPDATE ON public.equipment_maintenance FOR EACH ROW EXECUTE FUNCTION public.trg_set_deleted_flags();


--
-- Name: leave_request trg_set_deleted_flags; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_set_deleted_flags BEFORE UPDATE ON public.leave_request FOR EACH ROW EXECUTE FUNCTION public.trg_set_deleted_flags();


--
-- Name: leave_type trg_set_deleted_flags; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_set_deleted_flags BEFORE UPDATE ON public.leave_type FOR EACH ROW EXECUTE FUNCTION public.trg_set_deleted_flags();


--
-- Name: permission trg_set_deleted_flags; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_set_deleted_flags BEFORE UPDATE ON public.permission FOR EACH ROW EXECUTE FUNCTION public.trg_set_deleted_flags();


--
-- Name: personal trg_set_deleted_flags; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_set_deleted_flags BEFORE UPDATE ON public.personal FOR EACH ROW EXECUTE FUNCTION public.trg_set_deleted_flags();


--
-- Name: project trg_set_deleted_flags; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_set_deleted_flags BEFORE UPDATE ON public.project FOR EACH ROW EXECUTE FUNCTION public.trg_set_deleted_flags();


--
-- Name: project_request_form trg_set_deleted_flags; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_set_deleted_flags BEFORE UPDATE ON public.project_request_form FOR EACH ROW EXECUTE FUNCTION public.trg_set_deleted_flags();


--
-- Name: role trg_set_deleted_flags; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_set_deleted_flags BEFORE UPDATE ON public.role FOR EACH ROW EXECUTE FUNCTION public.trg_set_deleted_flags();


--
-- Name: sample trg_set_deleted_flags; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_set_deleted_flags BEFORE UPDATE ON public.sample FOR EACH ROW EXECUTE FUNCTION public.trg_set_deleted_flags();


--
-- Name: shift trg_set_deleted_flags; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_set_deleted_flags BEFORE UPDATE ON public.shift FOR EACH ROW EXECUTE FUNCTION public.trg_set_deleted_flags();


--
-- Name: status_history trg_set_deleted_flags; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_set_deleted_flags BEFORE UPDATE ON public.status_history FOR EACH ROW EXECUTE FUNCTION public.trg_set_deleted_flags();


--
-- Name: sub_project trg_set_deleted_flags; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_set_deleted_flags BEFORE UPDATE ON public.sub_project FOR EACH ROW EXECUTE FUNCTION public.trg_set_deleted_flags();


--
-- Name: sub_project_document_requirement trg_set_deleted_flags; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_set_deleted_flags BEFORE UPDATE ON public.sub_project_document_requirement FOR EACH ROW EXECUTE FUNCTION public.trg_set_deleted_flags();


--
-- Name: test_item trg_set_deleted_flags; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_set_deleted_flags BEFORE UPDATE ON public.test_item FOR EACH ROW EXECUTE FUNCTION public.trg_set_deleted_flags();


--
-- Name: test_report trg_set_deleted_flags; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_set_deleted_flags BEFORE UPDATE ON public.test_report FOR EACH ROW EXECUTE FUNCTION public.trg_set_deleted_flags();


--
-- Name: test_standard trg_set_deleted_flags; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_set_deleted_flags BEFORE UPDATE ON public.test_standard FOR EACH ROW EXECUTE FUNCTION public.trg_set_deleted_flags();


--
-- Name: test_suite trg_set_deleted_flags; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_set_deleted_flags BEFORE UPDATE ON public.test_suite FOR EACH ROW EXECUTE FUNCTION public.trg_set_deleted_flags();


--
-- Name: test_suite_status trg_set_deleted_flags; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_set_deleted_flags BEFORE UPDATE ON public.test_suite_status FOR EACH ROW EXECUTE FUNCTION public.trg_set_deleted_flags();


--
-- Name: test_task trg_set_deleted_flags; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_set_deleted_flags BEFORE UPDATE ON public.test_task FOR EACH ROW EXECUTE FUNCTION public.trg_set_deleted_flags();


--
-- Name: test_task_status trg_set_deleted_flags; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_set_deleted_flags BEFORE UPDATE ON public.test_task_status FOR EACH ROW EXECUTE FUNCTION public.trg_set_deleted_flags();


--
-- Name: workflow_def trg_set_deleted_flags; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_set_deleted_flags BEFORE UPDATE ON public.workflow_def FOR EACH ROW EXECUTE FUNCTION public.trg_set_deleted_flags();


--
-- Name: workflow_instance trg_set_deleted_flags; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_set_deleted_flags BEFORE UPDATE ON public.workflow_instance FOR EACH ROW EXECUTE FUNCTION public.trg_set_deleted_flags();


--
-- Name: workflow_step_def trg_set_deleted_flags; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_set_deleted_flags BEFORE UPDATE ON public.workflow_step_def FOR EACH ROW EXECUTE FUNCTION public.trg_set_deleted_flags();


--
-- Name: workflow_step_instance trg_set_deleted_flags; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_set_deleted_flags BEFORE UPDATE ON public.workflow_step_instance FOR EACH ROW EXECUTE FUNCTION public.trg_set_deleted_flags();


--
-- Name: workflow_task trg_set_deleted_flags; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_set_deleted_flags BEFORE UPDATE ON public.workflow_task FOR EACH ROW EXECUTE FUNCTION public.trg_set_deleted_flags();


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
-- Name: bom_document_product_link bom_document_product_link_bom_document_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.bom_document_product_link
    ADD CONSTRAINT bom_document_product_link_bom_document_id_fkey FOREIGN KEY (bom_document_id) REFERENCES public.bom_document(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: bom_document_product_link bom_document_product_link_product_release_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.bom_document_product_link
    ADD CONSTRAINT bom_document_product_link_product_release_id_fkey FOREIGN KEY (product_release_id) REFERENCES public.product_release(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: bom_document_product_link bom_document_product_link_tenant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.bom_document_product_link
    ADD CONSTRAINT bom_document_product_link_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES public.tenant(id) ON UPDATE CASCADE ON DELETE CASCADE;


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
-- Name: bom_document_version bom_document_version_bom_document_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.bom_document_version
    ADD CONSTRAINT bom_document_version_bom_document_id_fkey FOREIGN KEY (bom_document_id) REFERENCES public.bom_document(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: bom_document_version bom_document_version_tenant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.bom_document_version
    ADD CONSTRAINT bom_document_version_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES public.tenant(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: bom_finding_impact_snapshot bom_finding_impact_snapshot_bom_document_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.bom_finding_impact_snapshot
    ADD CONSTRAINT bom_finding_impact_snapshot_bom_document_id_fkey FOREIGN KEY (bom_document_id) REFERENCES public.bom_document(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: bom_finding_impact_snapshot bom_finding_impact_snapshot_bom_document_scan_run_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.bom_finding_impact_snapshot
    ADD CONSTRAINT bom_finding_impact_snapshot_bom_document_scan_run_id_fkey FOREIGN KEY (bom_document_scan_run_id) REFERENCES public.bom_document_scan_run(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: bom_finding_impact_snapshot bom_finding_impact_snapshot_product_release_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.bom_finding_impact_snapshot
    ADD CONSTRAINT bom_finding_impact_snapshot_product_release_id_fkey FOREIGN KEY (product_release_id) REFERENCES public.product_release(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: bom_finding_impact_snapshot bom_finding_impact_snapshot_security_case_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.bom_finding_impact_snapshot
    ADD CONSTRAINT bom_finding_impact_snapshot_security_case_id_fkey FOREIGN KEY (security_case_id) REFERENCES public.security_case(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: bom_finding_impact_snapshot bom_finding_impact_snapshot_tenant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.bom_finding_impact_snapshot
    ADD CONSTRAINT bom_finding_impact_snapshot_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES public.tenant(id) ON UPDATE CASCADE ON DELETE CASCADE;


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
-- Name: case_decision_history case_decision_history_security_case_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.case_decision_history
    ADD CONSTRAINT case_decision_history_security_case_id_fkey FOREIGN KEY (security_case_id) REFERENCES public.security_case(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: case_decision_history case_decision_history_tenant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.case_decision_history
    ADD CONSTRAINT case_decision_history_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES public.tenant(id) ON UPDATE CASCADE ON DELETE CASCADE;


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
-- Name: cp_document_version cp_document_version_document_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.cp_document_version
    ADD CONSTRAINT cp_document_version_document_id_fkey FOREIGN KEY (document_id) REFERENCES public.cp_document(id) ON DELETE CASCADE;


--
-- Name: cp_document cp_document_workspace_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.cp_document
    ADD CONSTRAINT cp_document_workspace_id_fkey FOREIGN KEY (workspace_id) REFERENCES public.cp_workspace(id) ON DELETE CASCADE;


--
-- Name: cra_team_member cra_team_member_tenant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.cra_team_member
    ADD CONSTRAINT cra_team_member_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES public.tenant(id) ON UPDATE CASCADE ON DELETE CASCADE;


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
-- Name: equipment_calibration fk_calibration_equipment; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.equipment_calibration
    ADD CONSTRAINT fk_calibration_equipment FOREIGN KEY (equipment_id) REFERENCES public.equipment(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: delegation fk_delegation_delegatee; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.delegation
    ADD CONSTRAINT fk_delegation_delegatee FOREIGN KEY (delegatee_id) REFERENCES public.personal(id) ON DELETE CASCADE;


--
-- Name: delegation fk_delegation_delegator; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.delegation
    ADD CONSTRAINT fk_delegation_delegator FOREIGN KEY (delegator_id) REFERENCES public.personal(id) ON DELETE CASCADE;


--
-- Name: department fk_department_parent; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.department
    ADD CONSTRAINT fk_department_parent FOREIGN KEY (parent_id) REFERENCES public.department(id) ON DELETE SET NULL;


--
-- Name: equipment fk_equipment_manager; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.equipment
    ADD CONSTRAINT fk_equipment_manager FOREIGN KEY (manager_personal_id) REFERENCES public.personal(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: leave_request fk_leave_request_personal; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.leave_request
    ADD CONSTRAINT fk_leave_request_personal FOREIGN KEY (personal_id) REFERENCES public.personal(id) ON DELETE CASCADE;


--
-- Name: leave_request fk_leave_request_type; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.leave_request
    ADD CONSTRAINT fk_leave_request_type FOREIGN KEY (leave_type_id) REFERENCES public.leave_type(id) ON DELETE SET NULL;


--
-- Name: equipment_maintenance fk_maintenance_equipment; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.equipment_maintenance
    ADD CONSTRAINT fk_maintenance_equipment FOREIGN KEY (equipment_id) REFERENCES public.equipment(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: personal_department fk_personal_department_department; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.personal_department
    ADD CONSTRAINT fk_personal_department_department FOREIGN KEY (department_id) REFERENCES public.department(id) ON DELETE CASCADE;


--
-- Name: personal_department fk_personal_department_personal; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.personal_department
    ADD CONSTRAINT fk_personal_department_personal FOREIGN KEY (personal_id) REFERENCES public.personal(id) ON DELETE CASCADE;


--
-- Name: personal_shift fk_personal_shift_person; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.personal_shift
    ADD CONSTRAINT fk_personal_shift_person FOREIGN KEY (personal_id) REFERENCES public.personal(id) ON DELETE CASCADE;


--
-- Name: personal_shift fk_personal_shift_shift; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.personal_shift
    ADD CONSTRAINT fk_personal_shift_shift FOREIGN KEY (shift_id) REFERENCES public.shift(id) ON DELETE CASCADE;


--
-- Name: project_request_form fk_prf_sales; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.project_request_form
    ADD CONSTRAINT fk_prf_sales FOREIGN KEY (sales_id) REFERENCES public.personal(id) ON DELETE SET NULL;


--
-- Name: project_request_form fk_prf_status; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.project_request_form
    ADD CONSTRAINT fk_prf_status FOREIGN KEY (status_id) REFERENCES public.prf_status(id) ON DELETE SET NULL;


--
-- Name: project fk_project_coordinator; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.project
    ADD CONSTRAINT fk_project_coordinator FOREIGN KEY (project_coordinator_id) REFERENCES public.personal(id) ON DELETE SET NULL;


--
-- Name: project fk_project_manager; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.project
    ADD CONSTRAINT fk_project_manager FOREIGN KEY (project_manager_id) REFERENCES public.personal(id) ON DELETE SET NULL;


--
-- Name: project fk_project_prf; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.project
    ADD CONSTRAINT fk_project_prf FOREIGN KEY (prf_id) REFERENCES public.project_request_form(id) ON DELETE SET NULL;


--
-- Name: project fk_project_status; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.project
    ADD CONSTRAINT fk_project_status FOREIGN KEY (status_id) REFERENCES public.project_status(id) ON DELETE SET NULL;


--
-- Name: required_document_for_standard fk_reqdoc_doc_type; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.required_document_for_standard
    ADD CONSTRAINT fk_reqdoc_doc_type FOREIGN KEY (document_type_id) REFERENCES public.document_type(id) ON DELETE CASCADE;


--
-- Name: required_document_for_standard fk_reqdoc_standard; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.required_document_for_standard
    ADD CONSTRAINT fk_reqdoc_standard FOREIGN KEY (standard_id) REFERENCES public.standard(id) ON DELETE CASCADE;


--
-- Name: role_permission fk_role_permission_permission; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.role_permission
    ADD CONSTRAINT fk_role_permission_permission FOREIGN KEY (permission_id) REFERENCES public.permission(id) ON DELETE CASCADE;


--
-- Name: role_permission fk_role_permission_role; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.role_permission
    ADD CONSTRAINT fk_role_permission_role FOREIGN KEY (role_id) REFERENCES public.role(id) ON DELETE CASCADE;


--
-- Name: sample_event fk_sample_event_sample; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.sample_event
    ADD CONSTRAINT fk_sample_event_sample FOREIGN KEY (sample_id) REFERENCES public.sample(id) ON DELETE CASCADE;


--
-- Name: sample fk_sample_project; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.sample
    ADD CONSTRAINT fk_sample_project FOREIGN KEY (project_id) REFERENCES public.project(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: sample fk_sample_sub_project; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.sample
    ADD CONSTRAINT fk_sample_sub_project FOREIGN KEY (sub_project_id) REFERENCES public.sub_project(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: workflow_step_def fk_step_def_workflow_def; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.workflow_step_def
    ADD CONSTRAINT fk_step_def_workflow_def FOREIGN KEY (workflow_def_id) REFERENCES public.workflow_def(id) ON DELETE CASCADE;


--
-- Name: sub_project_document_requirement fk_sub_project_docreq_sub_project; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.sub_project_document_requirement
    ADD CONSTRAINT fk_sub_project_docreq_sub_project FOREIGN KEY (sub_project_id) REFERENCES public.sub_project(id) ON DELETE CASCADE;


--
-- Name: sub_project fk_sub_project_project; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.sub_project
    ADD CONSTRAINT fk_sub_project_project FOREIGN KEY (project_id) REFERENCES public.project(id) ON DELETE RESTRICT;


--
-- Name: sub_project fk_sub_project_status; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.sub_project
    ADD CONSTRAINT fk_sub_project_status FOREIGN KEY (status_id) REFERENCES public.sub_project_status(id) ON DELETE SET NULL;


--
-- Name: personal fk_tenant_personal_user; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.personal
    ADD CONSTRAINT fk_tenant_personal_user FOREIGN KEY (tenant_user_id) REFERENCES public.tenant_user(id) ON DELETE CASCADE;


--
-- Name: test_suite fk_test_suite_sub_project; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.test_suite
    ADD CONSTRAINT fk_test_suite_sub_project FOREIGN KEY (sub_project_id) REFERENCES public.sub_project(id) ON DELETE CASCADE;


--
-- Name: test_task fk_test_task_suite; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.test_task
    ADD CONSTRAINT fk_test_task_suite FOREIGN KEY (test_suite_id) REFERENCES public.test_suite(id) ON DELETE CASCADE;


--
-- Name: user_role fk_user_role_personal; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_role
    ADD CONSTRAINT fk_user_role_personal FOREIGN KEY (personal_id) REFERENCES public.personal(id) ON DELETE CASCADE;


--
-- Name: user_role fk_user_role_role; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_role
    ADD CONSTRAINT fk_user_role_role FOREIGN KEY (role_id) REFERENCES public.role(id) ON DELETE CASCADE;


--
-- Name: workflow_instance fk_workflow_instance_business_object; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.workflow_instance
    ADD CONSTRAINT fk_workflow_instance_business_object FOREIGN KEY (business_object_id) REFERENCES public.business_object(id) ON DELETE SET NULL;


--
-- Name: workflow_instance fk_workflow_instance_current_step; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.workflow_instance
    ADD CONSTRAINT fk_workflow_instance_current_step FOREIGN KEY (current_step_id) REFERENCES public.workflow_step_def(id) ON DELETE SET NULL;


--
-- Name: workflow_instance fk_workflow_instance_initiator; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.workflow_instance
    ADD CONSTRAINT fk_workflow_instance_initiator FOREIGN KEY (initiator_account_id) REFERENCES public.tenant_user(id) ON DELETE SET NULL;


--
-- Name: workflow_instance fk_workflow_instance_workflow_def; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.workflow_instance
    ADD CONSTRAINT fk_workflow_instance_workflow_def FOREIGN KEY (workflow_def_id) REFERENCES public.workflow_def(id) ON DELETE CASCADE;


--
-- Name: workflow_task fk_workflow_task_step_def; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.workflow_task
    ADD CONSTRAINT fk_workflow_task_step_def FOREIGN KEY (workflow_task_def_id) REFERENCES public.workflow_step_def(id) ON DELETE SET NULL;


--
-- Name: workflow_task fk_workflow_task_step_instance; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.workflow_task
    ADD CONSTRAINT fk_workflow_task_step_instance FOREIGN KEY (workflow_step_instance_id) REFERENCES public.workflow_step_instance(id) ON DELETE CASCADE;


--
-- Name: lane_draft_state lane_draft_state_security_case_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.lane_draft_state
    ADD CONSTRAINT lane_draft_state_security_case_id_fkey FOREIGN KEY (security_case_id) REFERENCES public.security_case(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: lane_draft_state lane_draft_state_tenant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.lane_draft_state
    ADD CONSTRAINT lane_draft_state_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES public.tenant(id) ON UPDATE CASCADE ON DELETE CASCADE;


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
-- Name: report_export_file report_export_file_report_artifact_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.report_export_file
    ADD CONSTRAINT report_export_file_report_artifact_id_fkey FOREIGN KEY (report_artifact_id) REFERENCES public.report_artifact(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: report_export_file report_export_file_report_export_job_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.report_export_file
    ADD CONSTRAINT report_export_file_report_export_job_id_fkey FOREIGN KEY (report_export_job_id) REFERENCES public.report_export_job(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: report_export_file report_export_file_tenant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.report_export_file
    ADD CONSTRAINT report_export_file_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES public.tenant(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: report_export_job report_export_job_report_artifact_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.report_export_job
    ADD CONSTRAINT report_export_job_report_artifact_id_fkey FOREIGN KEY (report_artifact_id) REFERENCES public.report_artifact(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: report_export_job report_export_job_tenant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.report_export_job
    ADD CONSTRAINT report_export_job_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES public.tenant(id) ON UPDATE CASCADE ON DELETE CASCADE;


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
-- Name: user_notice_delivery_log user_notice_delivery_log_report_artifact_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_notice_delivery_log
    ADD CONSTRAINT user_notice_delivery_log_report_artifact_id_fkey FOREIGN KEY (report_artifact_id) REFERENCES public.report_artifact(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: user_notice_delivery_log user_notice_delivery_log_security_case_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_notice_delivery_log
    ADD CONSTRAINT user_notice_delivery_log_security_case_id_fkey FOREIGN KEY (security_case_id) REFERENCES public.security_case(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: user_notice_delivery_log user_notice_delivery_log_tenant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_notice_delivery_log
    ADD CONSTRAINT user_notice_delivery_log_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES public.tenant(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: workspace_preference workspace_preference_tenant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.workspace_preference
    ADD CONSTRAINT workspace_preference_tenant_id_fkey FOREIGN KEY (tenant_id) REFERENCES public.tenant(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--

\unrestrict hug0pxr5fesaFoxtRetsdMdcj8XiEi9quKiF9QAFruIFOAl7U0g4v7XFZEsrPE6

