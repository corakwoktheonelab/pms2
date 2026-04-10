#!/usr/bin/env node

const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");

const ENCRYPTED_PREFIX = "enc:v1:";
const IV_LENGTH = 12;
const AUTH_TAG_LENGTH = 16;
const DEFAULT_CENTRAL_DATABASE_URL =
  process.env.CENTRAL_DATABASE_URL ||
  "postgresql://postgres:postgres@127.0.0.1:5433/central_db?sslmode=disable";

function repoRoot() {
  return path.resolve(__dirname, "..", "..");
}

function parseConnectionString(connectionString) {
  const parsed = new URL(connectionString);
  if (!/^postgres(ql)?:$/i.test(parsed.protocol)) {
    throw new Error(`Unsupported connection protocol for ${connectionString}`);
  }

  return {
    host: parsed.hostname,
    port: parsed.port ? Number(parsed.port) : 5432,
    user: decodeURIComponent(parsed.username || "postgres"),
    password: decodeURIComponent(parsed.password || ""),
    database: parsed.pathname.replace(/^\//, ""),
    schema: parsed.searchParams.get("schema") || "public",
    sslmode: parsed.searchParams.get("sslmode") || "",
  };
}

function psqlArgs(connectionString) {
  const parsed = parseConnectionString(connectionString);
  return {
    args: [
      "--no-psqlrc",
      "-v",
      "ON_ERROR_STOP=1",
      "-P",
      "pager=off",
      "-h",
      parsed.host,
      "-p",
      String(parsed.port),
      "-U",
      parsed.user,
      "-d",
      parsed.database,
    ],
    env: {
      PGPASSWORD: parsed.password,
      ...(parsed.sslmode ? { PGSSLMODE: parsed.sslmode } : {}),
    },
  };
}

function runPsql(connectionString, sql, options = {}) {
  const { args, env } = psqlArgs(connectionString);
  const baseArgs = options.tuplesOnly
    ? [...args, "-t", "-A"]
    : options.unaligned
      ? [...args, "-A"]
      : args;
  const commandArgs = [...baseArgs, "-c", sql];

  return execFileSync("psql", commandArgs, {
    cwd: repoRoot(),
    env: {
      ...process.env,
      ...env,
    },
    stdio: ["ignore", "pipe", "pipe"],
  }).toString("utf8");
}

function runPsqlFile(connectionString, filePath) {
  const { args, env } = psqlArgs(connectionString);

  return execFileSync("psql", [...args, "-f", filePath], {
    cwd: repoRoot(),
    env: {
      ...process.env,
      ...env,
    },
    stdio: ["ignore", "pipe", "pipe"],
  }).toString("utf8");
}

function scalar(connectionString, sql) {
  const values = runPsql(connectionString, sql, { tuplesOnly: true })
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !/^(INSERT|UPDATE|DELETE|ALTER|CREATE|DROP)\b/i.test(line));
  return values[0] || "";
}

function lines(connectionString, sql) {
  return runPsql(connectionString, sql, { tuplesOnly: true })
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

function sqlLiteral(value) {
  if (value === null || value === undefined) {
    return "NULL";
  }
  return `'${String(value).replace(/'/g, "''")}'`;
}

function sha256File(filePath) {
  const digest = crypto.createHash("sha256");
  digest.update(fs.readFileSync(filePath));
  return digest.digest("hex");
}

function ensureSchemaVersionTable(connectionString) {
  runPsql(
    connectionString,
    `
      CREATE TABLE IF NOT EXISTS cra_service_schema_version (
        service_key TEXT NOT NULL,
        scope_key TEXT NOT NULL,
        migration_name TEXT NOT NULL,
        checksum_sha256 TEXT NOT NULL,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
        applied_by TEXT,
        notes TEXT,
        PRIMARY KEY (service_key, scope_key, migration_name)
      );
    `,
  );
}

function hasRecordedMigration(connectionString, scopeKey, migrationName) {
  const result = scalar(
    connectionString,
    `
      SELECT COUNT(*)
      FROM cra_service_schema_version
      WHERE service_key = 'cra-reporting'
        AND scope_key = ${sqlLiteral(scopeKey)}
        AND migration_name = ${sqlLiteral(migrationName)};
    `,
  );
  return Number(result || 0) > 0;
}

function recordMigration(connectionString, scopeKey, migrationName, checksum, appliedBy, notes) {
  runPsql(
    connectionString,
    `
      INSERT INTO cra_service_schema_version (
        service_key,
        scope_key,
        migration_name,
        checksum_sha256,
        applied_by,
        notes
      )
      VALUES (
        'cra-reporting',
        ${sqlLiteral(scopeKey)},
        ${sqlLiteral(migrationName)},
        ${sqlLiteral(checksum)},
        ${sqlLiteral(appliedBy)},
        ${sqlLiteral(notes)}
      )
      ON CONFLICT (service_key, scope_key, migration_name) DO UPDATE
      SET
        checksum_sha256 = EXCLUDED.checksum_sha256,
        applied_by = EXCLUDED.applied_by,
        notes = EXCLUDED.notes;
    `,
  );
}

function listRecordedMigrations(connectionString, scopeKey) {
  return lines(
    connectionString,
    `
      SELECT migration_name || E'\\t' || checksum_sha256
      FROM cra_service_schema_version
      WHERE service_key = 'cra-reporting'
        AND scope_key = ${sqlLiteral(scopeKey)}
      ORDER BY migration_name;
    `,
  ).map((line) => {
    const [migrationName, checksum] = line.split("\t");
    return { migrationName, checksum };
  });
}

function migrationFiles(relativeDir) {
  const absoluteDir = path.join(repoRoot(), relativeDir);
  return fs
    .readdirSync(absoluteDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => ({
      migrationName: entry.name,
      filePath: path.join(absoluteDir, entry.name, "migration.sql"),
    }))
    .filter((entry) => fs.existsSync(entry.filePath))
    .sort((a, b) => a.migrationName.localeCompare(b.migrationName));
}

function parseEncryptionKey(raw) {
  const input = String(raw || "").trim();
  if (!input) {
    throw new Error("TENANT_DB_PASSWORD_ENCRYPTION_KEY is required");
  }

  let key;
  if (/^[0-9a-fA-F]{64}$/.test(input)) {
    key = Buffer.from(input, "hex");
  } else {
    key = Buffer.from(input, "base64");
  }

  if (key.length !== 32) {
    throw new Error("TENANT_DB_PASSWORD_ENCRYPTION_KEY must decode to exactly 32 bytes");
  }

  return key;
}

function decryptTenantDbPassword(stored) {
  const value = String(stored || "");
  if (!value.startsWith(ENCRYPTED_PREFIX)) {
    return value;
  }

  const key = parseEncryptionKey(process.env.TENANT_DB_PASSWORD_ENCRYPTION_KEY || "");
  const payload = Buffer.from(value.slice(ENCRYPTED_PREFIX.length), "base64url");
  if (payload.length <= IV_LENGTH + AUTH_TAG_LENGTH) {
    throw new Error("Encrypted DB password payload is invalid");
  }

  const iv = payload.subarray(0, IV_LENGTH);
  const authTag = payload.subarray(IV_LENGTH, IV_LENGTH + AUTH_TAG_LENGTH);
  const ciphertext = payload.subarray(IV_LENGTH + AUTH_TAG_LENGTH);
  const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAuthTag(authTag);

  return Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString("utf8");
}

function resolveTenantPassword(credentialRef, dbPassword) {
  const normalizedRef = String(credentialRef || "").trim();
  if (normalizedRef.startsWith("env:")) {
    const envKey = normalizedRef.slice("env:".length).trim();
    const value = process.env[envKey];
    if (!value) {
      throw new Error(`credential_ref ${normalizedRef} is not available in env`);
    }
    return value;
  }

  if (!dbPassword) {
    throw new Error("Missing tenant DB password payload");
  }

  return decryptTenantDbPassword(dbPassword);
}

function buildConnectionString(parts) {
  const schema = parts.schema || "public";
  const sslmode = parts.sslmode || "disable";
  const searchParams = new URLSearchParams();
  searchParams.set("schema", schema);
  searchParams.set("sslmode", sslmode);

  return `postgresql://${encodeURIComponent(parts.user)}:${encodeURIComponent(parts.password)}@${parts.host}:${parts.port}/${parts.database}?${searchParams.toString()}`;
}

function loadTenantRegistry(centralConnection) {
  return lines(
    centralConnection,
    `
      SELECT company_code || E'\\t' || company_legal_name || E'\\t' || status
      FROM tenant_registry
      WHERE is_deleted = FALSE
      ORDER BY company_code;
    `,
  ).map((line) => {
    const [companyCode, companyName, status] = line.split("\t");
    return {
      companyCode,
      companyName,
      status,
    };
  });
}

function loadTenantConnections(centralConnection) {
  const endpointRows = lines(
    centralConnection,
    `
      SELECT
        tenant_code
        || E'\\t' || db_host
        || E'\\t' || db_port
        || E'\\t' || db_name
        || E'\\t' || db_user
        || E'\\t' || COALESCE(db_password, '')
        || E'\\t' || COALESCE(credential_ref, '')
        || E'\\t' || COALESCE(ssl_mode::text, 'disable')
      FROM tenant_db_endpoint
      WHERE status = 'active'
        AND is_deleted = FALSE
      ORDER BY tenant_code;
    `,
  );

  if (endpointRows.length > 0) {
    return endpointRows.map((line) => {
      const [
        companyCode,
        host,
        port,
        database,
        user,
        dbPassword,
        credentialRef,
        sslmode,
      ] = line.split("\t");

      return {
        companyCode,
        connectionString: buildConnectionString({
          host,
          port: Number(port || 5432),
          database,
          user,
          password: resolveTenantPassword(credentialRef, dbPassword),
          schema: "public",
          sslmode,
        }),
        source: "tenant_db_endpoint",
      };
    });
  }

  return lines(
    centralConnection,
    `
      SELECT
        company_code
        || E'\\t' || db_host
        || E'\\t' || db_port
        || E'\\t' || db_name
        || E'\\t' || db_user
        || E'\\t' || COALESCE(db_password, '')
        || E'\\t' || COALESCE(db_schema, 'public')
        || E'\\t' || COALESCE(ssl_mode::text, 'disable')
      FROM tenant_db_connection
      WHERE connection_name = 'primary'
        AND is_active = TRUE
        AND is_deleted = FALSE
      ORDER BY company_code;
    `,
  ).map((line) => {
    const [companyCode, host, port, database, user, dbPassword, schema, sslmode] = line.split("\t");
    return {
      companyCode,
      connectionString: buildConnectionString({
        host,
        port: Number(port || 5432),
        database,
        user,
        password: resolveTenantPassword("", dbPassword),
        schema: schema || "public",
        sslmode,
      }),
      source: "tenant_db_connection",
    };
  });
}

function resolveTenantConnectionMap(centralConnection, tenantDefinitions) {
  const routingRows = loadTenantConnections(centralConnection);
  const routingMap = new Map(
    routingRows.map((row) => [String(row.companyCode || "").trim().toUpperCase(), row]),
  );

  const resolved = new Map();
  for (const tenant of tenantDefinitions) {
    const companyCode = String(tenant.companyCode || "").trim().toUpperCase();
    const envConnection = process.env[tenant.tenantDbEnvKey];
    if (envConnection) {
      resolved.set(companyCode, {
        companyCode,
        connectionString: envConnection,
        source: `env:${tenant.tenantDbEnvKey}`,
      });
      continue;
    }

    const routed = routingMap.get(companyCode);
    if (routed) {
      resolved.set(companyCode, routed);
    }
  }

  return resolved;
}

function printSection(title) {
  process.stdout.write(`\n== ${title} ==\n`);
}

module.exports = {
  DEFAULT_CENTRAL_DATABASE_URL,
  ensureSchemaVersionTable,
  hasRecordedMigration,
  listRecordedMigrations,
  loadTenantConnections,
  loadTenantRegistry,
  migrationFiles,
  parseConnectionString,
  printSection,
  recordMigration,
  repoRoot,
  resolveTenantConnectionMap,
  runPsql,
  runPsqlFile,
  scalar,
  sha256File,
  sqlLiteral,
};
