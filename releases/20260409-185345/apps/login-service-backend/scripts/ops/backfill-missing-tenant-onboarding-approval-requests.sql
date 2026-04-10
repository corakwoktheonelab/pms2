-- Backfill missing tenant onboarding approval requests for existing tenant_registry rows.
-- Safe to run multiple times.
--
-- Purpose:
-- - Make historical/bootstrap tenants appear in the central admin Approval Queue
--   by inserting approved tenant_onboarding rows into tenant_user_approval_request
--   when a tenant_registry row exists but no matching onboarding request exists.

DO $$
DECLARE
  actor_id TEXT;
  has_endpoint_table BOOLEAN;
  has_endpoint_tenant_id BOOLEAN;
  inserted_count INTEGER := 0;
  tenant_row RECORD;
  endpoint_row RECORD;
  request_payload JSONB;
  request_created_at TIMESTAMPTZ;
  request_reviewed_at TIMESTAMPTZ;
  normalized_hosting_type TEXT;
BEGIN
  RAISE NOTICE '▶ Starting backfill-missing-tenant-onboarding-approval-requests.sql';

  SELECT id INTO actor_id
  FROM central_user
  WHERE lower(email) = 'admin@hq.local'
  ORDER BY created_at DESC
  LIMIT 1;

  IF actor_id IS NULL THEN
    SELECT id INTO actor_id
    FROM central_user
    WHERE lower(email) = 'root@hq.local'
    ORDER BY created_at DESC
    LIMIT 1;
  END IF;

  IF actor_id IS NULL THEN
    SELECT id INTO actor_id
    FROM central_user
    WHERE lower(email) = 'system@internal.local'
    ORDER BY created_at DESC
    LIMIT 1;
  END IF;

  IF actor_id IS NULL THEN
    RAISE EXCEPTION 'No central admin/system actor found for requested_by/reviewed_by backfill';
  END IF;

  SELECT EXISTS (
    SELECT 1
    FROM information_schema.tables
    WHERE table_schema = 'public'
      AND table_name = 'tenant_db_endpoint'
  ) INTO has_endpoint_table;

  SELECT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'tenant_db_endpoint'
      AND column_name = 'tenant_id'
  ) INTO has_endpoint_tenant_id;

  FOR tenant_row IN
    SELECT
      tr.id,
      tr.company_code,
      tr.company_legal_name,
      tr.company_local_name,
      tr.primary_domain,
      tr.country_region,
      tr.business_account_number,
      tr.registered_address,
      tr.contact_person_name,
      tr.contact_position,
      tr.contact_phone_number,
      tr.office_phone,
      tr.office_ext,
      tr.mobile_phone,
      tr.contact_email,
      tr.company_website,
      tr.plan::text AS registration_plan,
      tr.max_accounts,
      tr.subscription_years,
      tr.enabled_modules,
      tr.db_ownership::text AS db_ownership,
      tr.pg_version,
      tr.tenant_seq,
      tr.status::text AS tenant_status,
      tr.created_at,
      tr.updated_at,
      tr.provisioned_at
    FROM tenant_registry tr
    WHERE COALESCE(tr.is_deleted, FALSE) = FALSE
      AND NOT EXISTS (
        SELECT 1
        FROM tenant_user_approval_request t
        WHERE COALESCE(t.is_deleted, FALSE) = FALSE
          AND UPPER(t.company_code) = UPPER(tr.company_code)
          AND COALESCE(t.payload->>'registrationType', 'tenant_onboarding') = 'tenant_onboarding'
      )
    ORDER BY tr.created_at ASC
  LOOP
    endpoint_row := NULL;

    IF has_endpoint_table THEN
      IF has_endpoint_tenant_id THEN
        SELECT
          tde.db_host,
          tde.db_port,
          tde.db_name,
          tde.db_user,
          tde.status::text AS endpoint_status
        INTO endpoint_row
        FROM tenant_db_endpoint tde
        WHERE tde.tenant_id = tenant_row.id
          AND COALESCE(tde.is_deleted, FALSE) = FALSE
        ORDER BY
          CASE WHEN tde.status::text = 'active' THEN 0 ELSE 1 END,
          tde.updated_at DESC
        LIMIT 1;
      ELSE
        SELECT
          tde.db_host,
          tde.db_port,
          tde.db_name,
          tde.db_user,
          tde.status::text AS endpoint_status
        INTO endpoint_row
        FROM tenant_db_endpoint tde
        WHERE UPPER(tde.tenant_code) = UPPER(tenant_row.company_code)
          AND COALESCE(tde.is_deleted, FALSE) = FALSE
        ORDER BY
          CASE WHEN tde.status::text = 'active' THEN 0 ELSE 1 END,
          tde.updated_at DESC
        LIMIT 1;
      END IF;
    END IF;

    normalized_hosting_type := CASE
      WHEN LOWER(COALESCE(tenant_row.db_ownership, 'provider')) = 'client' THEN 'self-hosted'
      ELSE 'service-provider'
    END;

    request_created_at := COALESCE(tenant_row.created_at, NOW());
    request_reviewed_at := COALESCE(tenant_row.provisioned_at, tenant_row.updated_at, tenant_row.created_at, NOW());

    request_payload :=
      jsonb_build_object(
        'registrationType', 'tenant_onboarding',
        'companyCode', tenant_row.company_code,
        'companyNameEn', tenant_row.company_legal_name,
        'companyNameZh', tenant_row.company_local_name,
        'businessAccountNumber', tenant_row.business_account_number,
        'primaryDomainName', tenant_row.primary_domain,
        'countryRegion', tenant_row.country_region,
        'registeredAddress', tenant_row.registered_address,
        'contactPersonName', tenant_row.contact_person_name,
        'contactPosition', tenant_row.contact_position,
        'telephoneNumber', tenant_row.contact_phone_number,
        'officePhone', tenant_row.office_phone,
        'officeExt', tenant_row.office_ext,
        'mobilePhone', tenant_row.mobile_phone,
        'contactEmail', tenant_row.contact_email,
        'website', tenant_row.company_website,
        'registrationPlan', COALESCE(tenant_row.registration_plan, 'starter'),
        'subscriptionPeriod', COALESCE(tenant_row.subscription_years, 1)::text,
        'numberOfAuthorizedAccounts', COALESCE(tenant_row.max_accounts, 10),
        'coreServices', jsonb_build_object(
          'projectManagementSystem', COALESCE((tenant_row.enabled_modules ->> 'projectManagementSystem')::boolean, TRUE),
          'basicWorkflowManagementSystem', COALESCE((tenant_row.enabled_modules ->> 'basicWorkflowManagementSystem')::boolean, TRUE)
        ),
        'additionalServices', jsonb_build_object(
          'documentManagementSystem', COALESCE((tenant_row.enabled_modules ->> 'documentManagementSystem')::boolean, FALSE),
          'equipmentManagementSystem', COALESCE((tenant_row.enabled_modules ->> 'equipmentManagementSystem')::boolean, FALSE),
          'sampleManagementSystem', COALESCE((tenant_row.enabled_modules ->> 'sampleManagementSystem')::boolean, FALSE),
          'testSuiteManagementSystem', COALESCE((tenant_row.enabled_modules ->> 'testSuiteManagementSystem')::boolean, FALSE),
          'customizeWorkflowManagementSystem', COALESCE((tenant_row.enabled_modules ->> 'customizeWorkflowManagementSystem')::boolean, FALSE)
        ),
        'databaseHostingType', normalized_hosting_type,
        'tenantSeq', tenant_row.tenant_seq,
        'databaseConnectionDetails', jsonb_build_object(
          'host', COALESCE(endpoint_row.db_host, NULL),
          'port', COALESCE(endpoint_row.db_port, 5432),
          'dbName', COALESCE(endpoint_row.db_name, NULL),
          'databaseName', COALESCE(endpoint_row.db_name, NULL),
          'tenantSeq', tenant_row.tenant_seq,
          'pgVersion', COALESCE(NULLIF(tenant_row.pg_version, ''), '18'),
          'user', COALESCE(endpoint_row.db_user, NULL),
          'connectionVerified', TRUE,
          'validationStatus', jsonb_build_object(
            'hostAccessible', TRUE,
            'portAvailable', TRUE,
            'databaseNameAvailable', TRUE
          )
        ),
        'preferredLanguage', 'en',
        'requestedAt', to_char(request_created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')
      );

    INSERT INTO tenant_user_approval_request (
      tenant_id,
      company_code,
      tenant_user_id,
      requested_by,
      reviewed_by,
      payload,
      status,
      reviewed_at,
      review_comment,
      created_by,
      created_at,
      updated_by,
      updated_at,
      deleted_by,
      deleted_at,
      is_deleted
    )
    VALUES (
      tenant_row.id,
      tenant_row.company_code,
      'historical-backfill-' || lower(tenant_row.company_code),
      actor_id,
      actor_id,
      request_payload,
      'approved'::tenant_user_approval_status_enum,
      request_reviewed_at,
      'Historical backfill for bootstrap tenant registry row',
      actor_id,
      request_created_at,
      actor_id,
      request_reviewed_at,
      NULL,
      NULL,
      FALSE
    );

    inserted_count := inserted_count + 1;
    RAISE NOTICE 'Backfilled onboarding approval request for company_code=% tenant_id=%', tenant_row.company_code, tenant_row.id;
  END LOOP;

  RAISE NOTICE '✓ Backfill completed. Inserted % historical onboarding approval request(s).', inserted_count;
END $$;
