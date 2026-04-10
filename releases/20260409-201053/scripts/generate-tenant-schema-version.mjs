import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '..');

const tenantDir = path.join(repoRoot, 'packages', 'prisma', 'tenant');
const baseSchemaPath = path.join(tenantDir, 'schema.prisma');
const modulesDir = path.join(tenantDir, 'modules');
const composedSchemaPath = path.join(tenantDir, '.composed.schema.prisma');
const versionFilePath = path.join(tenantDir, 'schema-version.json');
const bootstrapPath = path.join(repoRoot, 'docs', 'tenant_prisma_native_bootstrap.sql');

function sha256(input) {
  return crypto.createHash('sha256').update(input).digest('hex');
}

const moduleFiles = fs
  .readdirSync(modulesDir)
  .filter((entry) => entry.endsWith('.prisma'))
  .sort((a, b) => a.localeCompare(b));

const sections = [
  fs.readFileSync(baseSchemaPath, 'utf8').trimEnd(),
  ...moduleFiles.map((file) => fs.readFileSync(path.join(modulesDir, file), 'utf8').trim()),
].filter(Boolean);

const composedSchema = `${sections.join('\n\n')}\n`;
fs.writeFileSync(composedSchemaPath, composedSchema);

const bootstrapSql = fs.readFileSync(bootstrapPath, 'utf8');

const composedSchemaSha256 = sha256(composedSchema);
const bootstrapSha256 = sha256(bootstrapSql);
const deploymentSha256 = sha256(`${composedSchemaSha256}\n${bootstrapSha256}\npublic\n`);
const migrationName = `tenant_public_prisma_baseline_${deploymentSha256.slice(0, 12)}`;

const payload = {
  schemaModel: 'database-per-tenant/public-schema',
  schemaNamespace: 'public',
  baseSchemaPath: path.relative(repoRoot, baseSchemaPath),
  modulesDir: path.relative(repoRoot, modulesDir),
  moduleFiles,
  composedSchemaPath: path.relative(repoRoot, composedSchemaPath),
  bootstrapFiles: [
    path.relative(repoRoot, bootstrapPath),
  ],
  composedSchemaSha256,
  bootstrapSha256,
  deploymentSha256,
  migrationName,
};

fs.writeFileSync(versionFilePath, `${JSON.stringify(payload, null, 2)}\n`);

console.log(JSON.stringify({
  versionFile: path.relative(repoRoot, versionFilePath),
  migrationName,
  composedSchemaSha256,
  bootstrapSha256,
  deploymentSha256,
}, null, 2));
