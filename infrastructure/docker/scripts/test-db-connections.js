#!/usr/bin/env node
const fs = require('fs');
const path = require('path');

const envFile = process.argv[2] || path.resolve(__dirname, '../.env');
const timeoutMs = Number(process.env.DB_TEST_TIMEOUT_MS || 6000);

function loadEnv(filePath) {
  const out = {};
  if (!fs.existsSync(filePath)) return out;

  const text = fs.readFileSync(filePath, 'utf8');
  for (const rawLine of text.split('\n')) {
    const line = rawLine.trim();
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

    out[key] = value;
  }
  return out;
}

function resolveVar(name, envMap) {
  return process.env[name] || envMap[name] || '';
}

function loadPg() {
  try {
    return require('pg');
  } catch (_) {
    const fallback = path.resolve(__dirname, '../../login-service-backend/node_modules/pg');
    return require(fallback);
  }
}

async function testConnection(label, urlVar, envMap, Client) {
  const connectionString = resolveVar(urlVar, envMap);
  if (!connectionString) {
    console.log(`[FAIL] ${label}: ${urlVar} is empty`);
    return false;
  }

  const client = new Client({
    connectionString,
    connectionTimeoutMillis: timeoutMs,
  });

  try {
    await client.connect();
    await client.query('select 1 as ok');
    console.log(`[PASS] ${label}: connection OK`);
    return true;
  } catch (err) {
    const code = err && err.code ? String(err.code) : 'UNKNOWN';
    const msg = err && err.message ? String(err.message) : String(err);
    console.log(`[FAIL] ${label}: [${code}] ${msg}`);
    return false;
  } finally {
    try {
      await client.end();
    } catch (_) {}
  }
}

async function main() {
  const envMap = loadEnv(envFile);
  const { Client } = loadPg();

  console.log(`Testing DB connections (timeout=${timeoutMs}ms, env=${envFile})`);

  const targets = [
    ['Central DB', 'CENTRAL_DATABASE_URL'],
    ['Tenant A DB', 'TENANT_A_DATABASE_URL'],
    ['Tenant B DB', 'TENANT_B_DATABASE_URL'],
    ['Tenant C DB', 'TENANT_C_DATABASE_URL'],
  ];

  let failures = 0;
  for (const [label, varName] of targets) {
    // eslint-disable-next-line no-await-in-loop
    const ok = await testConnection(label, varName, envMap, Client);
    if (!ok) failures += 1;
  }

  if (failures > 0) {
    console.log(`Connection test finished with ${failures} failure(s).`);
    process.exit(1);
  }

  console.log('Connection test finished successfully.');
}

main().catch((err) => {
  console.error('Unexpected error:', err);
  process.exit(2);
});
