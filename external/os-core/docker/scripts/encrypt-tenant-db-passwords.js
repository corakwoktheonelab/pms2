#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const { createCipheriv, randomBytes } = require('crypto');

const ENCRYPTED_PREFIX = 'enc:v1:';
const IV_LENGTH = 12;
const AUTH_TAG_LENGTH = 16;

function loadEnv(filePath) {
  const env = {};
  if (!fs.existsSync(filePath)) return env;

  const lines = fs.readFileSync(filePath, 'utf8').split('\n');
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const i = line.indexOf('=');
    if (i <= 0) continue;

    const key = line.slice(0, i).trim();
    let value = line.slice(i + 1).trim();

    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    env[key] = value;
  }

  return env;
}

function parseKey(raw) {
  const value = String(raw || '').trim();
  if (!value) throw new Error('TENANT_DB_PASSWORD_ENCRYPTION_KEY is required');

  let key;
  if (/^[0-9a-fA-F]{64}$/.test(value)) {
    key = Buffer.from(value, 'hex');
  } else {
    key = Buffer.from(value, 'base64');
  }

  if (key.length !== 32) {
    throw new Error('TENANT_DB_PASSWORD_ENCRYPTION_KEY must decode to exactly 32 bytes');
  }

  return key;
}

function isEncrypted(value) {
  return String(value || '').startsWith(ENCRYPTED_PREFIX);
}

function encryptSecret(plain, key) {
  const iv = randomBytes(IV_LENGTH);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  const ciphertext = Buffer.concat([cipher.update(String(plain), 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();

  const payload = Buffer.concat([iv, authTag, ciphertext]).toString('base64url');
  return `${ENCRYPTED_PREFIX}${payload}`;
}

function loadPg() {
  try {
    return require('pg');
  } catch (_) {
    const fallback = path.resolve(__dirname, '../../login-service-backend/node_modules/pg');
    return require(fallback);
  }
}

async function encryptTableColumn(client, tableName, idColumn, passwordColumn, key) {
  const query = `
    SELECT ${idColumn} AS id, ${passwordColumn} AS password
    FROM ${tableName}
    WHERE ${passwordColumn} IS NOT NULL
  `;

  const { rows } = await client.query(query);
  let changed = 0;
  let skipped = 0;

  for (const row of rows) {
    const current = row.password;
    if (!current) {
      skipped += 1;
      continue;
    }

    if (isEncrypted(current)) {
      skipped += 1;
      continue;
    }

    const encrypted = encryptSecret(current, key);
    await client.query(
      `UPDATE ${tableName} SET ${passwordColumn} = $1 WHERE ${idColumn} = $2`,
      [encrypted, row.id],
    );
    changed += 1;
  }

  return { changed, skipped, total: rows.length };
}

async function encryptTableColumnIfExists(client, tableName, idColumn, passwordColumn, key) {
  try {
    return await encryptTableColumn(client, tableName, idColumn, passwordColumn, key);
  } catch (error) {
    if (error && error.code === '42P01') {
      return { changed: 0, skipped: 0, total: 0, missing: true };
    }
    throw error;
  }
}

async function main() {
  const envFile = process.argv[2] || path.resolve(__dirname, '../.env');
  const envMap = loadEnv(envFile);

  const centralUrl = process.env.CENTRAL_DATABASE_URL || envMap.CENTRAL_DATABASE_URL;
  if (!centralUrl) {
    throw new Error('CENTRAL_DATABASE_URL is required');
  }

  const rawKey = process.env.TENANT_DB_PASSWORD_ENCRYPTION_KEY || envMap.TENANT_DB_PASSWORD_ENCRYPTION_KEY;
  const key = parseKey(rawKey);

  const { Client } = loadPg();
  const client = new Client({ connectionString: centralUrl });

  await client.connect();

  try {
    await client.query('BEGIN');

    const tenantEndpointResult = await encryptTableColumnIfExists(
      client,
      'tenant_db_endpoint',
      'tenant_code',
      'db_password',
      key,
    );

    const tenantConnResult = await encryptTableColumnIfExists(
      client,
      'tenant_db_connection',
      'id',
      'db_password',
      key,
    );

    const tenantRegistryResult = await encryptTableColumnIfExists(
      client,
      'tenant_registry',
      'id',
      'db_password',
      key,
    );

    await client.query('COMMIT');

    console.log('Encryption completed successfully.');
    console.log(
      `[tenant_db_endpoint] changed=${tenantEndpointResult.changed} skipped=${tenantEndpointResult.skipped} total=${tenantEndpointResult.total}`,
    );
    console.log(
      `[tenant_db_connection] changed=${tenantConnResult.changed} skipped=${tenantConnResult.skipped} total=${tenantConnResult.total}`,
    );
    console.log(
      `[tenant_registry] changed=${tenantRegistryResult.changed} skipped=${tenantRegistryResult.skipped} total=${tenantRegistryResult.total}`,
    );
    if (tenantEndpointResult.missing) {
      console.log('[tenant_db_endpoint] table not found, skipped.');
    }
    if (tenantConnResult.missing) {
      console.log('[tenant_db_connection] table not found, skipped.');
    }
    if (tenantRegistryResult.missing) {
      console.log('[tenant_registry] table not found, skipped.');
    }
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    await client.end();
  }
}

main().catch((error) => {
  console.error('Failed to encrypt db_password columns:', error.message || error);
  process.exit(1);
});
