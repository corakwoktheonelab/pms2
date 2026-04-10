#!/usr/bin/env node

const path = require("node:path");
const {
  DEFAULT_CENTRAL_DATABASE_URL,
  ensureSchemaVersionTable,
  hasRecordedMigration,
  migrationFiles,
  printSection,
  recordMigration,
  runPsqlFile,
  scalar,
  sha256File,
} = require("./lib/cra-db-tools");

const centralConnection = process.env.CENTRAL_DATABASE_URL || DEFAULT_CENTRAL_DATABASE_URL;
const migrationScope = "central";
const migrations = migrationFiles("backend/prisma/migrations");

function tableExists(connectionString, tableName) {
  return scalar(
    connectionString,
    `SELECT COALESCE(to_regclass('public.${tableName}') IS NOT NULL, FALSE);`,
  ) === "t";
}

function bootstrapCentralMigration(connectionString, migrationName, checksum) {
  if (migrationName === "20260331143000_add_cra_user_tenant_access") {
    if (tableExists(connectionString, "cra_user_tenant_access")) {
      recordMigration(
        connectionString,
        migrationScope,
        migrationName,
        checksum,
        "deploy-central-schema.js",
        "Bootstrapped from existing central schema state.",
      );
      return true;
    }
  }

  return false;
}

function main() {
  printSection("CRA central schema deploy");
  ensureSchemaVersionTable(centralConnection);

  for (const migration of migrations) {
    const checksum = sha256File(migration.filePath);
    if (hasRecordedMigration(centralConnection, migrationScope, migration.migrationName)) {
      console.log(`skip ${migration.migrationName} (already recorded)`);
      continue;
    }

    if (bootstrapCentralMigration(centralConnection, migration.migrationName, checksum)) {
      console.log(`bootstrap ${migration.migrationName} from live central schema`);
      continue;
    }

    runPsqlFile(centralConnection, path.resolve(migration.filePath));
    recordMigration(
      centralConnection,
      migrationScope,
      migration.migrationName,
      checksum,
      "deploy-central-schema.js",
      "Applied by central schema deploy runner.",
    );
    console.log(`applied ${migration.migrationName}`);
  }

  console.log("central schema is aligned");
}

main();
