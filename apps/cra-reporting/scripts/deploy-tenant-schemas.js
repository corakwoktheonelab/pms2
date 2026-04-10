#!/usr/bin/env node

const path = require("node:path");
const {
  DEFAULT_CENTRAL_DATABASE_URL,
  ensureSchemaVersionTable,
  hasRecordedMigration,
  loadTenantRegistry,
  migrationFiles,
  printSection,
  recordMigration,
  resolveTenantConnectionMap,
  runPsqlFile,
  scalar,
  sha256File,
  sqlLiteral,
} = require("./lib/cra-db-tools");
const { CRA_TENANTS } = require("./cra-tenant-config");

const centralConnection = process.env.CENTRAL_DATABASE_URL || DEFAULT_CENTRAL_DATABASE_URL;
const migrations = migrationFiles("data-service/prisma/migrations");

function queryBool(connectionString, sql) {
  return scalar(connectionString, sql) === "t";
}

function tableExists(connectionString, tableName) {
  return queryBool(
    connectionString,
    `SELECT COALESCE(to_regclass('public.${tableName}') IS NOT NULL, FALSE);`,
  );
}

function columnExists(connectionString, tableName, columnName) {
  return queryBool(
    connectionString,
    `
      SELECT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = ${sqlLiteral(tableName)}
          AND column_name = ${sqlLiteral(columnName)}
      );
    `,
  );
}

function indexExists(connectionString, indexName) {
  return queryBool(
    connectionString,
    `SELECT COALESCE(to_regclass('public.${indexName}') IS NOT NULL, FALSE);`,
  );
}

function isMigrationAlreadyPresent(connectionString, migrationName) {
  switch (migrationName) {
    case "20260320120000_init":
      return (
        tableExists(connectionString, "tenant") &&
        tableExists(connectionString, "product_family") &&
        tableExists(connectionString, "security_case") &&
        tableExists(connectionString, "report_artifact")
      );
    case "20260320140000_bom_object_storage":
      return (
        columnExists(connectionString, "bom_document", "bucket_name") &&
        columnExists(connectionString, "bom_document", "upload_status")
      );
    case "20260331193000_v081_roles_and_product_master":
      return (
        tableExists(connectionString, "cra_team_member") &&
        columnExists(connectionString, "product_release", "support_start_month") &&
        columnExists(connectionString, "product_release", "sbom_linkage_id")
      );
    case "20260401112000_v082_reporting_exports":
      return (
        tableExists(connectionString, "report_export_job") &&
        tableExists(connectionString, "report_export_file") &&
        columnExists(connectionString, "report_artifact", "report_id") &&
        columnExists(connectionString, "security_case", "awareness_basis")
      );
    case "20260401193000_v085_vulnerability_tracking_id":
      return indexExists(connectionString, "security_case_tenant_id_vulnerability_id_key");
    default:
      return false;
  }
}

function main() {
  printSection("CRA tenant schema deploy");

  const tenantRegistry = new Map(
    loadTenantRegistry(centralConnection).map((entry) => [entry.companyCode, entry]),
  );
  const connections = resolveTenantConnectionMap(centralConnection, CRA_TENANTS);

  for (const tenant of CRA_TENANTS) {
    const companyCode = tenant.companyCode;
    const connection = connections.get(companyCode);

    if (!connection) {
      throw new Error(`No tenant DB connection available for ${companyCode}`);
    }

    const companyName = tenantRegistry.get(companyCode)?.companyName || tenant.fallbackName;
    console.log(`\n[${companyCode}] deploying via ${connection.source} (${companyName})`);

    ensureSchemaVersionTable(connection.connectionString);

    for (const migration of migrations) {
      const checksum = sha256File(migration.filePath);
      if (hasRecordedMigration(connection.connectionString, companyCode, migration.migrationName)) {
        console.log(`skip ${migration.migrationName} (already recorded)`);
        continue;
      }

      if (isMigrationAlreadyPresent(connection.connectionString, migration.migrationName)) {
        recordMigration(
          connection.connectionString,
          companyCode,
          migration.migrationName,
          checksum,
          "deploy-tenant-schemas.js",
          "Bootstrapped from existing tenant schema state.",
        );
        console.log(`bootstrap ${migration.migrationName}`);
        continue;
      }

      runPsqlFile(connection.connectionString, path.resolve(migration.filePath));
      recordMigration(
        connection.connectionString,
        companyCode,
        migration.migrationName,
        checksum,
        "deploy-tenant-schemas.js",
        "Applied by tenant schema deploy runner.",
      );
      console.log(`applied ${migration.migrationName}`);
    }
  }

  console.log("\nall CRA tenant schemas are aligned");
}

main();
