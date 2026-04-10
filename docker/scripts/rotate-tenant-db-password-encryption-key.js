#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const { createCipheriv, createDecipheriv, randomBytes } = require('crypto');

const ENCRYPTED_PREFIX = 'enc:v1:';
const IV_LENGTH = 12;
const AUTH_TAG_LENGTH = 16;

function loadEnv(filePath) {
  const env = {};
  if (!fs.existsSync(filePath)) return env;

  for (const raw of fs.readFileSync(filePath, 'utf8').split('\n')) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const idx = line.indexOf('=');
    if (idx <= 0) continue;

    const key = line.slice(0, idx).trim();
    let value = line.slice(idx + 1).trim();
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

function parseKey(raw, label) {
  const input = String(raw || '').trim();
  if (!input) {
    throw new Error(`${label} is required`);
  }

  let key;
  if (/^[0-9a-fA-F]{64}$/.test(input)) {
    key = Buffer.from(input, 'hex');
  } else {
    key = Buffer.from(input, 'base64');
  }

  if (key.length !== 32) {
    throw new Error(`${label} must decode to exactly 32 bytes`);
  }

  return key;
}

function isEncrypted(value) {
  return String(value || '').startsWith(ENCRYPTED_PREFIX);
}

function encryptWithKey(plain, key) {
  const iv = randomBytes(IV_LENGTH);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  const ciphertext = Buffer.concat([cipher.update(String(plain), 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();

  const payload = Buffer.concat([iv, authTag, ciphertext]).toString('base64url');
  return `${ENCRYPTED_PREFIX}${payload}`;
}

function decryptWithKey(encrypted, key) {
  if (!isEncrypted(encrypted)) {
    return String(encrypted);
  }

  const encoded = encrypted.slice(ENCRYPTED_PREFIX.length);
  const payload = Buffer.from(encoded, 'base64url');

  if (payload.length <= IV_LENGTH + AUTH_TAG_LENGTH) {
    throw new Error('Encrypted payload is invalid');
  }

  const iv = payload.subarray(0, IV_LENGTH);
  const authTag = payload.subarray(IV_LENGTH, IV_LENGTH + AUTH_TAG_LENGTH);
  const ciphertext = payload.subarray(IV_LENGTH + AUTH_TAG_LENGTH);

  const decipher = createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(authTag);
  return Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString('utf8');
}

function loadPg() {
  try {
    return require('pg');
  } catch (_) {
    const fallback = path.resolve(__dirname, '../../login-service-backend/node_modules/pg');
    return require(fallback);
  }
}

async function rotateTableColumn(client, tableName, idColumn, passwordColumn, oldKey, newKey) {
  const { rows } = await client.query(
    `SELECT ${idColumn} AS id, ${passwordColumn} AS password FROM ${tableName} WHERE ${passwordColumn} IS NOT NULL`,
  );

  let changed = 0;
  let skipped = 0;

  for (const row of rows) {
    const current = row.password;
    if (!current) {
      skipped += 1;
      continue;
    }

    let plain;
    if (isEncrypted(current)) {
      plain = decryptWithKey(current, oldKey);
    } else {
      plain = String(current);
    }

    const rotated = encryptWithKey(plain, newKey);
    await client.query(
      `UPDATE ${tableName} SET ${passwordColumn} = $1 WHERE ${idColumn} = $2`,
      [rotated, row.id],
    );
    changed += 1;
  }

  return { changed, skipped, total: rows.length };
}

async function rotateTableColumnIfExists(client, tableName, idColumn, passwordColumn, oldKey, newKey) {
  try {
    return await rotateTableColumn(client, tableName, idColumn, passwordColumn, oldKey, newKey);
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

  const oldRaw =
    process.env.OLD_TENANT_DB_PASSWORD_ENCRYPTION_KEY ||
    envMap.OLD_TENANT_DB_PASSWORD_ENCRYPTION_KEY;
  const newRaw =
    process.env.NEW_TENANT_DB_PASSWORD_ENCRYPTION_KEY ||
    envMap.NEW_TENANT_DB_PASSWORD_ENCRYPTION_KEY;

  const oldKey = parseKey(oldRaw, 'OLD_TENANT_DB_PASSWORD_ENCRYPTION_KEY');
  const newKey = parseKey(newRaw, 'NEW_TENANT_DB_PASSWORD_ENCRYPTION_KEY');

  if (oldKey.equals(newKey)) {
    throw new Error('Old key and new key must be different');
  }

  const { Client } = loadPg();
  const client = new Client({ connectionString: centralUrl });
  await client.connect();

  try {
    await client.query('BEGIN');

    const endpointResult = await rotateTableColumnIfExists(
      client,
      'tenant_db_endpoint',
      'tenant_code',
      'db_password',
      oldKey,
      newKey,
    );

    const connectionResult = await rotateTableColumnIfExists(
      client,
      'tenant_db_connection',
      'id',
      'db_password',
      oldKey,
      newKey,
    );

    const registryResult = await rotateTableColumnIfExists(
      client,
      'tenant_registry',
      'id',
      'db_password',
      oldKey,
      newKey,
    );

    await client.query('COMMIT');

    console.log('Key rotation completed successfully.');
    console.log(
      `[tenant_db_endpoint] changed=${endpointResult.changed} skipped=${endpointResult.skipped} total=${endpointResult.total}`,
    );
    console.log(
      `[tenant_db_connection] changed=${connectionResult.changed} skipped=${connectionResult.skipped} total=${connectionResult.total}`,
    );
    console.log(
      `[tenant_registry] changed=${registryResult.changed} skipped=${registryResult.skipped} total=${registryResult.total}`,
    );
    if (endpointResult.missing) {
      console.log('[tenant_db_endpoint] table not found, skipped.');
    }
    if (connectionResult.missing) {
      console.log('[tenant_db_connection] table not found, skipped.');
    }
    if (registryResult.missing) {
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
  console.error('Failed to rotate tenant DB encryption key:', error.message || error);
  process.exit(1);
});
