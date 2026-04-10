#!/usr/bin/env node

const {
  DEFAULT_CENTRAL_DATABASE_URL,
  listRecordedMigrations,
  loadTenantRegistry,
  migrationFiles,
  resolveTenantConnectionMap,
  scalar,
  sqlLiteral,
} = require("./lib/cra-db-tools");
const { CRA_TENANTS } = require("./cra-tenant-config");

const centralConnection = process.env.CENTRAL_DATABASE_URL || DEFAULT_CENTRAL_DATABASE_URL;
const centralMigrations = migrationFiles("backend/prisma/migrations");
const tenantMigrations = migrationFiles("data-service/prisma/migrations");

function countOrZero(connectionString, sql) {
  try {
    return Number(scalar(connectionString, sql) || 0);
  } catch (_) {
    return 0;
  }
}

function boolQuery(connectionString, sql) {
  return scalar(connectionString, sql) === "t";
}

function fail(message, failures) {
  failures.push(message);
  console.error(`FAIL ${message}`);
}

function pass(message) {
  console.log(`PASS ${message}`);
}

function main() {
  const failures = [];
  const registry = new Map(
    loadTenantRegistry(centralConnection).map((entry) => [entry.companyCode, entry]),
  );
  const tenantConnections = resolveTenantConnectionMap(centralConnection, CRA_TENANTS);

  const centralRecorded = listRecordedMigrations(centralConnection, "central");
  if (centralRecorded.length !== centralMigrations.length) {
    fail(
      `central schema ledger expected ${centralMigrations.length} migrations, found ${centralRecorded.length}`,
      failures,
    );
  } else {
    pass(`central schema ledger is up to date (${centralRecorded.length} migrations)`);
  }

  if (
    boolQuery(
      centralConnection,
      "SELECT COALESCE(to_regclass('public.cra_user_tenant_access') IS NOT NULL, FALSE);",
    )
  ) {
    pass("central CRA access table exists");
  } else {
    fail("central CRA access table is missing", failures);
  }

  for (const tenant of CRA_TENANTS) {
    const companyCode = tenant.companyCode;
    const registryRow = registry.get(companyCode);
    const connection = tenantConnections.get(companyCode);

    if (!registryRow || registryRow.status !== "active") {
      fail(`${companyCode} is missing or inactive in central tenant_registry`, failures);
      continue;
    }
    pass(`${companyCode} tenant_registry entry is active`);

    if (!connection) {
      fail(`${companyCode} does not have a resolved tenant DB connection`, failures);
      continue;
    }
    pass(`${companyCode} tenant DB resolved via ${connection.source}`);

    const tenantRecorded = listRecordedMigrations(connection.connectionString, companyCode);
    if (tenantRecorded.length !== tenantMigrations.length) {
      fail(
        `${companyCode} tenant schema ledger expected ${tenantMigrations.length} migrations, found ${tenantRecorded.length}`,
        failures,
      );
    } else {
      pass(`${companyCode} tenant schema ledger is up to date (${tenantRecorded.length} migrations)`);
    }

    const tenantRowCount = countOrZero(
      connection.connectionString,
      `SELECT COUNT(*) FROM tenant WHERE company_code = ${sqlLiteral(companyCode)};`,
    );
    if (tenantRowCount !== 1) {
      fail(`${companyCode} tenant DB is missing a single tenant row`, failures);
    } else {
      pass(`${companyCode} tenant DB has its tenant identity row`);
    }

    const craTeamCount = countOrZero(
      connection.connectionString,
      "SELECT COUNT(*) FROM cra_team_member WHERE status = 'active';",
    );
    if (craTeamCount < 3) {
      fail(`${companyCode} has fewer than 3 active CRA team members`, failures);
    } else {
      pass(`${companyCode} has ${craTeamCount} active CRA team members`);
    }
  }

  if (failures.length > 0) {
    console.error(`\nCRA UAT preflight failed with ${failures.length} issue(s).`);
    process.exit(1);
  }

  console.log("\nCRA UAT preflight passed.");
}

main();
