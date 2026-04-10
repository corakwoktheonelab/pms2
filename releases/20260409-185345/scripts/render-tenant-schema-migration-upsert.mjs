import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '..');
const versionFilePath = path.join(repoRoot, 'packages', 'prisma', 'tenant', 'schema-version.json');

function parseArgs(argv) {
  const result = {};
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (!token.startsWith('--')) continue;
    const key = token.slice(2);
    const value = argv[i + 1];
    result[key] = value;
    i += 1;
  }
  return result;
}

const args = parseArgs(process.argv.slice(2));

const required = ['tenant-id', 'company-code', 'db-name'];
for (const key of required) {
  if (!args[key]) {
    console.error(`Missing required argument --${key}`);
    process.exit(1);
  }
}

const version = JSON.parse(fs.readFileSync(versionFilePath, 'utf8'));

const notes = {
  schemaModel: version.schemaModel,
  schemaNamespace: version.schemaNamespace,
  composedSchemaPath: version.composedSchemaPath,
  bootstrapFiles: version.bootstrapFiles,
  composedSchemaSha256: version.composedSchemaSha256,
  bootstrapSha256: version.bootstrapSha256,
  deploymentSha256: version.deploymentSha256,
  dbName: args['db-name'],
  dbHost: args['db-host'] ?? null,
  dbPort: args['db-port'] ?? null,
};

const sql = `INSERT INTO tenant_schema_migration (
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
  '${args['tenant-id']}',
  '${args['company-code']}',
  '${version.migrationName}',
  'packages/prisma/tenant/schema-version.json',
  'applied'::tenant_schema_migration_status_enum,
  NOW(),
  NULL,
  $notes$${JSON.stringify(notes)}$notes$,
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
`;

if (args.output) {
  fs.writeFileSync(path.resolve(repoRoot, args.output), sql);
  console.log(path.resolve(repoRoot, args.output));
} else {
  process.stdout.write(sql);
}
