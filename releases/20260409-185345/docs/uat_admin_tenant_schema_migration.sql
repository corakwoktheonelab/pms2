INSERT INTO tenant_schema_migration (
  tenant_id,
  company_code,
  migration_name,
  migration_file,
  status,
  applied_at,
  applied_by,
  notes,
  created_by,
  updated_by,
  updated_at
)
VALUES (
  'tenant_registry_20260316_00001',
  'ADMIN',
  'tenant_public_prisma_baseline_0d9b5d996030',
  'packages/prisma/tenant/schema-version.json',
  'applied'::tenant_schema_migration_status_enum,
  NOW(),
  NULL,
  $notes${"schemaModel":"database-per-tenant/public-schema","schemaNamespace":"public","composedSchemaPath":"packages/prisma/tenant/.composed.schema.prisma","bootstrapFiles":["docs/tenant_prisma_native_bootstrap.sql"],"composedSchemaSha256":"cfca5324a92d97db3ce4d06ffa5e0516db2ea5b156d6491d6ec2c3a083b471b1","bootstrapSha256":"ea1352b2d5f3da6fe3a0aaf3c23aad40fc53ec9de8618d4c916f7289fa7f3944","deploymentSha256":"0d9b5d996030c4823d161a76196d00a8b20f3743ae849e8d7878fbc798dd2d5c","dbName":"tenant_00001","dbHost":"10.14.1.18","dbPort":"10001"}$notes$,
  NULL,
  NULL,
  NOW()
)
ON CONFLICT (company_code, migration_name)
DO UPDATE SET
  tenant_id = EXCLUDED.tenant_id,
  migration_file = EXCLUDED.migration_file,
  status = EXCLUDED.status,
  applied_at = EXCLUDED.applied_at,
  applied_by = EXCLUDED.applied_by,
  notes = EXCLUDED.notes,
  updated_by = NULL,
  updated_at = NOW(),
  deleted_at = NULL,
  deleted_by = NULL,
  is_deleted = FALSE;
