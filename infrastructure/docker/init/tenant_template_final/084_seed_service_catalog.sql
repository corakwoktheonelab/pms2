/* =====================================================
 * 084_seed_service_catalog.sql
 * Seed service catalog master data from Glodacert exports
 * ===================================================== */

BEGIN;

WITH service_rows AS (
  SELECT
    COALESCE(NULLIF(BTRIM(payload #>> '{_id,$oid}'), ''), md5(payload::text)) AS source_oid,
    NULLIF(BTRIM(payload->>'ServiceCode'), '') AS service_code,
    NULLIF(BTRIM(payload->>'ServiceItemCode'), '') AS service_item_code,
    NULLIF(BTRIM(payload->>'SDCode'), '') AS sd_code,
    NULLIF(BTRIM(payload->>'Country'), '') AS country,
    NULLIF(BTRIM(payload->>'Region'), '') AS region,
    NULLIF(BTRIM(payload->>'CertificationName'), '') AS certification_name,
    NULLIF(BTRIM(payload->>'ItemName'), '') AS item_name,
    COALESCE(payload->'AppliedTests_StandardName', '[]'::jsonb) AS applied_tests_standard_name,
    NULLIF(BTRIM(payload->>'Authority'), '') AS authority,
    NULLIF(BTRIM(payload->>'CertificateValidity'), '') AS certificate_validity,
    NULLIF(BTRIM(payload->>'CertificationRequirement'), '') AS certification_requirement,
    NULLIF(BTRIM(payload->>'InCountryTesting'), '') AS in_country_testing,
    NULLIF(BTRIM(payload->>'ItemNumber'), '') AS item_number,
    NULLIF(BTRIM(payload->>'LabelMarkingRequirement'), '') AS label_marking_requirement,
    NULLIF(BTRIM(payload->>'LocalRepRequired'), '') AS local_rep_required,
    NULLIF(BTRIM(payload->>'MainCertField'), '') AS main_cert_field,
    NULLIF(BTRIM(payload->>'Status'), '') AS source_status,
    NULLIF(BTRIM(payload->>'Title'), '') AS title,
    NULLIF(BTRIM(payload->>'CSM'), '') AS csm,
    NULLIF(BTRIM(payload->>'CSM_Backup'), '') AS csm_backup,
    payload AS source_payload,
    COALESCE(NULLIF(payload #>> '{createdAt,$date}', ''), NULLIF(payload->>'createdAt', ''))::timestamptz AS source_created_at,
    COALESCE(NULLIF(payload #>> '{updatedAt,$date}', ''), NULLIF(payload->>'updatedAt', ''))::timestamptz AS source_updated_at
  FROM jsonb_array_elements($service_catalog${{SERVICE_AND_COUNTRY_JSON}}$service_catalog$::jsonb) AS src(payload)
  WHERE NULLIF(BTRIM(payload->>'ServiceItemCode'), '') IS NOT NULL
)
INSERT INTO service_and_country_catalogs (
  id,
  source_oid,
  service_code,
  service_item_code,
  sd_code,
  country,
  region,
  certification_name,
  item_name,
  applied_tests_standard_name,
  authority,
  certificate_validity,
  certification_requirement,
  in_country_testing,
  item_number,
  label_marking_requirement,
  local_rep_required,
  main_cert_field,
  source_status,
  title,
  csm,
  csm_backup,
  source_payload,
  created_by,
  created_at,
  updated_by,
  updated_at
)
SELECT
  gen_nano_id('service_and_country_catalogs'),
  source_oid,
  service_code,
  service_item_code,
  sd_code,
  country,
  region,
  certification_name,
  item_name,
  applied_tests_standard_name,
  authority,
  certificate_validity,
  certification_requirement,
  in_country_testing,
  item_number,
  label_marking_requirement,
  local_rep_required,
  main_cert_field,
  source_status,
  title,
  csm,
  csm_backup,
  source_payload,
  'system',
  COALESCE(source_created_at, now()),
  'system',
  COALESCE(source_updated_at, now())
FROM service_rows
ON CONFLICT (source_oid) DO UPDATE
SET
  service_code = EXCLUDED.service_code,
  service_item_code = EXCLUDED.service_item_code,
  sd_code = EXCLUDED.sd_code,
  country = EXCLUDED.country,
  region = EXCLUDED.region,
  certification_name = EXCLUDED.certification_name,
  item_name = EXCLUDED.item_name,
  applied_tests_standard_name = EXCLUDED.applied_tests_standard_name,
  authority = EXCLUDED.authority,
  certificate_validity = EXCLUDED.certificate_validity,
  certification_requirement = EXCLUDED.certification_requirement,
  in_country_testing = EXCLUDED.in_country_testing,
  item_number = EXCLUDED.item_number,
  label_marking_requirement = EXCLUDED.label_marking_requirement,
  local_rep_required = EXCLUDED.local_rep_required,
  main_cert_field = EXCLUDED.main_cert_field,
  source_status = EXCLUDED.source_status,
  title = EXCLUDED.title,
  csm = EXCLUDED.csm,
  csm_backup = EXCLUDED.csm_backup,
  source_payload = EXCLUDED.source_payload,
  updated_by = 'system',
  updated_at = COALESCE(EXCLUDED.updated_at, now()),
  isDeleted = FALSE,
  deleted_at = NULL,
  deleted_by = NULL;

WITH document_rows AS (
  SELECT
    COALESCE(NULLIF(BTRIM(payload #>> '{_id,$oid}'), ''), md5(payload::text)) AS source_oid,
    NULLIF(BTRIM(payload->>'ServiceCode'), '') AS service_code,
    NULLIF(BTRIM(payload->>'Group'), '') AS group_name,
    NULLIF(BTRIM(payload->>'GroupDescription'), '') AS group_description,
    NULLIF(BTRIM(payload->>'DocumentCategory'), '') AS document_category,
    NULLIF(BTRIM(payload->>'DocumentType'), '') AS document_type,
    NULLIF(BTRIM(payload->>'Name'), '') AS name,
    NULLIF(BTRIM(payload->>'CertName'), '') AS cert_name,
    NULLIF(BTRIM(payload->>'Country'), '') AS country,
    NULLIF(BTRIM(payload->>'ProjectType'), '') AS project_type,
    NULLIF(BTRIM(payload->>'DocumentFeature'), '') AS document_feature,
    NULLIF(BTRIM(payload->>'CertField'), '') AS cert_field,
    NULLIF(BTRIM(payload->>'RemarkToClient'), '') AS remark_to_client,
    payload AS source_payload,
    COALESCE(NULLIF(payload #>> '{createdAt,$date}', ''), NULLIF(payload->>'createdAt', ''))::timestamptz AS source_created_at,
    COALESCE(NULLIF(payload #>> '{updatedAt,$date}', ''), NULLIF(payload->>'updatedAt', ''))::timestamptz AS source_updated_at
  FROM jsonb_array_elements($subproject_documents${{SUBPROJECT_DOCUMENT_LIST_JSON}}$subproject_documents$::jsonb) AS src(payload)
  WHERE COALESCE(
    NULLIF(BTRIM(payload->>'ServiceCode'), ''),
    NULLIF(BTRIM(payload->>'DocumentCategory'), ''),
    NULLIF(BTRIM(payload->>'DocumentType'), ''),
    NULLIF(BTRIM(payload->>'Name'), ''),
    NULLIF(BTRIM(payload->>'Country'), '')
  ) IS NOT NULL
)
INSERT INTO sub_project_document_templates (
  id,
  source_oid,
  service_code,
  group_name,
  group_description,
  document_category,
  document_type,
  name,
  cert_name,
  country,
  project_type,
  document_feature,
  cert_field,
  remark_to_client,
  source_payload,
  created_by,
  created_at,
  updated_by,
  updated_at
)
SELECT
  gen_nano_id('sub_project_document_templates'),
  source_oid,
  service_code,
  group_name,
  group_description,
  document_category,
  document_type,
  name,
  cert_name,
  country,
  project_type,
  document_feature,
  cert_field,
  remark_to_client,
  source_payload,
  'system',
  COALESCE(source_created_at, now()),
  'system',
  COALESCE(source_updated_at, now())
FROM document_rows
ON CONFLICT (source_oid) DO UPDATE
SET
  service_code = EXCLUDED.service_code,
  group_name = EXCLUDED.group_name,
  group_description = EXCLUDED.group_description,
  document_category = EXCLUDED.document_category,
  document_type = EXCLUDED.document_type,
  name = EXCLUDED.name,
  cert_name = EXCLUDED.cert_name,
  country = EXCLUDED.country,
  project_type = EXCLUDED.project_type,
  document_feature = EXCLUDED.document_feature,
  cert_field = EXCLUDED.cert_field,
  remark_to_client = EXCLUDED.remark_to_client,
  source_payload = EXCLUDED.source_payload,
  updated_by = 'system',
  updated_at = COALESCE(EXCLUDED.updated_at, now()),
  isDeleted = FALSE,
  deleted_at = NULL,
  deleted_by = NULL;

COMMIT;
