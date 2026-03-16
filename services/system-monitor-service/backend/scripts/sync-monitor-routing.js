#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const { Client } = require('pg');

function argValue(name, fallback = '') {
  const prefix = `--${name}=`;
  const hit = process.argv.find((a) => a.startsWith(prefix));
  return hit ? hit.slice(prefix.length) : fallback;
}

function hasFlag(name) {
  return process.argv.includes(`--${name}`);
}

function normalizeProfile(v) {
  const s = String(v || 'development').trim().toLowerCase();
  return s || 'development';
}

function getPort(value, fallback) {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

function getText(value, fallback = '') {
  const normalized = String(value == null ? '' : value).trim();
  return normalized || fallback;
}

function buildFallbackServicesConfig() {
  return {
    services: {
      'login-backend': { hostPort: getPort(process.env.LOGIN_BACKEND_PORT, 39999) },
      'login-frontend': { hostPort: getPort(process.env.LOGIN_FRONTEND_PORT, 49999) },
      'os-frontend': { hostPort: getPort(process.env.OS_FRONTEND_PORT, 40000) },
      'tenant-mgmt-backend': { hostPort: getPort(process.env.TENANT_MGMT_BACKEND_PORT, 31001) },
      'tenant-mgmt-frontend': { hostPort: getPort(process.env.TENANT_MGMT_FRONTEND_PORT, 41002) },
      'l1-central-backend': { hostPort: getPort(process.env.L1_CENTRAL_BACKEND_PORT, 20001) },
      'l1-tenant-backend': { hostPort: getPort(process.env.L1_TENANT_BACKEND_PORT, 21001) },
      'system-monitor-backend': { hostPort: getPort(process.env.SYSTEM_MONITOR_BACKEND_PORT, 31003) },
      'system-monitor-frontend': { hostPort: getPort(process.env.SYSTEM_MONITOR_FRONTEND_PORT, 41003) },
    },
    databases: {
      central: { hostPort: getPort(process.env.CENTRAL_DB_BIND_PORT || process.env.CENTRAL_DB_PORT, 5443) },
      tenant_a: { hostPort: getPort(process.env.TENANT_A_DB_BIND_PORT || process.env.TENANT_00001_DB_PORT, 5444) },
      tenant_b: { hostPort: getPort(process.env.TENANT_B_DB_BIND_PORT || process.env.TENANT_00002_DB_PORT, 5445) },
      tenant_c: { hostPort: getPort(process.env.TENANT_C_DB_BIND_PORT || process.env.TENANT_00003_DB_PORT, 5446) },
    },
  };
}

function buildLocalDockerTargets() {
  const systemMonitorFrontendPort = getPort(process.env.SYSTEM_MONITOR_FRONTEND_PORT, 41003);
  const runtime = {
    loginFrontendUrl: getText(process.env.MONITOR_LOGIN_FRONTEND_URL, 'http://login-service-frontend:3100/auth/login'),
    osFrontendUrl: getText(process.env.MONITOR_OS_FRONTEND_URL, 'http://os-frontend-app/'),
    tenantMgmtFrontendUrl: getText(process.env.MONITOR_TENANT_MGMT_FRONTEND_URL, 'http://tenant-management-frontend:41001/'),
    systemMonitorFrontendUrl: getText(process.env.MONITOR_SYSTEM_MONITOR_FRONTEND_URL, `http://system-monitor-frontend:${systemMonitorFrontendPort}/`),
    loginBackendHost: getText(process.env.MONITOR_LOGIN_BACKEND_HOST, 'login-service-backend'),
    loginBackendPort: getPort(process.env.MONITOR_LOGIN_BACKEND_PORT, 5002),
    tenantMgmtBackendUrl: getText(process.env.MONITOR_TENANT_MGMT_BACKEND_URL, 'http://tenant-management-backend:31001/health'),
    systemMonitorBackendUrl: getText(process.env.MONITOR_SYSTEM_MONITOR_BACKEND_URL, 'http://system-monitor-backend:31003/health'),
    redisHost: getText(process.env.MONITOR_REDIS_HOST, 'redis'),
    redisPort: getPort(process.env.MONITOR_REDIS_PORT, 6379),
    centralDbHost: getText(process.env.MONITOR_CENTRAL_DB_HOST, 'central_db'),
    centralDbPort: getPort(process.env.MONITOR_CENTRAL_DB_PORT, 5432),
    tenant00001DbHost: getText(process.env.MONITOR_TENANT_00001_DB_HOST, 'tenant_00001_db'),
    tenant00001DbPort: getPort(process.env.MONITOR_TENANT_00001_DB_PORT, 5432),
    tenant00002DbHost: getText(process.env.MONITOR_TENANT_00002_DB_HOST, 'tenant_00002_db'),
    tenant00002DbPort: getPort(process.env.MONITOR_TENANT_00002_DB_PORT, 5432),
    tenant00003DbHost: getText(process.env.MONITOR_TENANT_00003_DB_HOST, 'tenant_00003_db'),
    tenant00003DbPort: getPort(process.env.MONITOR_TENANT_00003_DB_PORT, 5432),
  };

  return {
    nodes: [
      { id: 'l0-sso-fe', layer: 'L0', group: 'Frontend', label: 'SSO Login FE', type: 'http', endpoint: runtime.loginFrontendUrl, sortOrder: 10, isActive: true },
      { id: 'l0-os-fe', layer: 'L0', group: 'Frontend', label: 'OS FE', type: 'http', endpoint: runtime.osFrontendUrl, sortOrder: 20, isActive: true },
      { id: 'l0-tenant-mgmt-fe', layer: 'L0', group: 'Frontend', label: 'Tenant Mgmt FE', type: 'http', endpoint: runtime.tenantMgmtFrontendUrl, sortOrder: 30, isActive: true },
      { id: 'l0-monitor-fe', layer: 'L0', group: 'Frontend', label: 'System Monitor FE', type: 'http', endpoint: runtime.systemMonitorFrontendUrl, sortOrder: 40, isActive: true },
      { id: 'l1-sso-be', layer: 'L1', group: 'Service BE', label: 'SSO BE', type: 'tcp', host: runtime.loginBackendHost, port: runtime.loginBackendPort, sortOrder: 50, isActive: true },
      { id: 'l1-tenant-mgmt-be', layer: 'L1', group: 'Service BE', label: 'Tenant Mgmt BE', type: 'http', endpoint: runtime.tenantMgmtBackendUrl, sortOrder: 60, isActive: true },
      { id: 'l1-monitor-be', layer: 'L1', group: 'Service BE', label: 'System Monitor BE', type: 'http', endpoint: runtime.systemMonitorBackendUrl, sortOrder: 70, isActive: true },
      { id: 'l2-redis', layer: 'L2', group: 'Infrastructure', label: 'Redis', type: 'tcp', host: runtime.redisHost, port: runtime.redisPort, sortOrder: 80, isActive: true },
      { id: 'l3-central-db', layer: 'L3', group: 'Database', label: 'Central DB', type: 'tcp', host: runtime.centralDbHost, port: runtime.centralDbPort, sortOrder: 90, isActive: true },
      { id: 'l3-tenant-00001-db', layer: 'L4', group: 'Database', label: 'Tenant 00001 DB', type: 'tcp', host: runtime.tenant00001DbHost, port: runtime.tenant00001DbPort, sortOrder: 100, isActive: true },
      { id: 'l3-tenant-00002-db', layer: 'L4', group: 'Database', label: 'Tenant 00002 DB', type: 'tcp', host: runtime.tenant00002DbHost, port: runtime.tenant00002DbPort, sortOrder: 110, isActive: true },
      { id: 'l3-tenant-00003-db', layer: 'L4', group: 'Database', label: 'Tenant 00003 DB', type: 'tcp', host: runtime.tenant00003DbHost, port: runtime.tenant00003DbPort, sortOrder: 120, isActive: true },
    ],
    edges: [
      { id: 'e-l0-sso-l1-sso', source: 'l0-sso-fe', target: 'l1-sso-be', sortOrder: 10, isActive: true },
      { id: 'e-l0-os-l1-sso', source: 'l0-os-fe', target: 'l1-sso-be', sortOrder: 20, isActive: true },
      { id: 'e-l0-tenant-mgmt-l1-tenant-mgmt', source: 'l0-tenant-mgmt-fe', target: 'l1-tenant-mgmt-be', sortOrder: 30, isActive: true },
      { id: 'e-l0-monitor-l1-monitor', source: 'l0-monitor-fe', target: 'l1-monitor-be', sortOrder: 40, isActive: true },
      { id: 'e-l1-sso-l2-redis', source: 'l1-sso-be', target: 'l2-redis', sortOrder: 50, isActive: true },
      { id: 'e-l1-sso-l3-central', source: 'l1-sso-be', target: 'l3-central-db', sortOrder: 60, isActive: true },
      { id: 'e-l1-tenant-mgmt-l3-central', source: 'l1-tenant-mgmt-be', target: 'l3-central-db', sortOrder: 70, isActive: true },
      { id: 'e-l1-tenant-mgmt-l3-tenant-00001', source: 'l1-tenant-mgmt-be', target: 'l3-tenant-00001-db', sortOrder: 80, isActive: true },
      { id: 'e-l1-tenant-mgmt-l3-tenant-00002', source: 'l1-tenant-mgmt-be', target: 'l3-tenant-00002-db', sortOrder: 90, isActive: true },
      { id: 'e-l1-tenant-mgmt-l3-tenant-00003', source: 'l1-tenant-mgmt-be', target: 'l3-tenant-00003-db', sortOrder: 100, isActive: true },
      { id: 'e-l1-monitor-l3-central', source: 'l1-monitor-be', target: 'l3-central-db', sortOrder: 110, isActive: true },
    ],
  };
}

function buildFromServicesJson(servicesCfg, hostnameTemplate) {
  const s = servicesCfg.services;
  const d = servicesCfg.databases;
  const p = (name) => s[name]?.hostPort;

  const nodes = [
    { id: 'l0-sso-fe', layer: 'L0', group: 'Frontend', label: 'SSO Login FE', type: 'http', endpoint: `http://${hostnameTemplate}:${p('login-frontend')}/auth/login`, sortOrder: 10, isActive: true },
    { id: 'l0-os-fe', layer: 'L0', group: 'Frontend', label: 'OS FE', type: 'http', endpoint: `http://${hostnameTemplate}:${p('os-frontend')}/`, sortOrder: 20, isActive: true },
    { id: 'l0-tenant-mgmt-fe', layer: 'L0', group: 'Frontend', label: 'Tenant Mgmt FE', type: 'http', endpoint: `http://${hostnameTemplate}:${p('tenant-mgmt-frontend') || 41002}/`, sortOrder: 30, isActive: true },
    { id: 'l0-monitor-fe', layer: 'L0', group: 'Frontend', label: 'System Monitor FE', type: 'http', endpoint: `http://${hostnameTemplate}:${p('system-monitor-frontend')}/`, sortOrder: 40, isActive: true },
    { id: 'l1-sso-be', layer: 'L1', group: 'Service BE', label: 'SSO BE', type: 'http', endpoint: `http://${hostnameTemplate}:${p('login-backend')}/api-docs`, sortOrder: 50, isActive: true },
    { id: 'l1-monitor-be', layer: 'L1', group: 'Service BE', label: 'System Monitor BE', type: 'http', endpoint: `http://${hostnameTemplate}:${p('system-monitor-backend')}/health`, sortOrder: 60, isActive: true },
    { id: 'l2-central-be', layer: 'L2', group: 'Data BE', label: 'Central L1 BE', type: 'http', endpoint: `http://${hostnameTemplate}:${p('l1-central-backend') || 20001}/api-docs`, sortOrder: 70, isActive: true },
    { id: 'l2-tenant-be', layer: 'L2', group: 'Data BE', label: 'Tenant L1 BE', type: 'http', endpoint: `http://${hostnameTemplate}:${p('l1-tenant-backend') || 21001}/health`, sortOrder: 80, isActive: true },
    { id: 'l2-service-be', layer: 'L2', group: 'Service BE', label: 'Tenant Mgmt L2 BE', type: 'http', endpoint: `http://${hostnameTemplate}:${p('tenant-mgmt-backend')}/health`, sortOrder: 90, isActive: true },
    { id: 'l3-central-db', layer: 'L3', group: 'Database', label: 'Central DB', type: 'tcp', host: hostnameTemplate, port: d.central.hostPort, sortOrder: 100, isActive: true },
    { id: 'l3-tenant-a-db', layer: 'L4', group: 'Database', label: 'Tenant A DB', type: 'tcp', host: hostnameTemplate, port: d.tenant_a.hostPort, sortOrder: 110, isActive: true },
    { id: 'l3-tenant-b-db', layer: 'L4', group: 'Database', label: 'Tenant B DB', type: 'tcp', host: hostnameTemplate, port: d.tenant_b.hostPort, sortOrder: 120, isActive: true },
    { id: 'l3-tenant-c-db', layer: 'L4', group: 'Database', label: 'Tenant C DB', type: 'tcp', host: hostnameTemplate, port: d.tenant_c.hostPort, sortOrder: 130, isActive: true },
  ];

  const edges = [
    { id: 'e-l0-sso-l1-sso', source: 'l0-sso-fe', target: 'l1-sso-be', sortOrder: 10, isActive: true },
    { id: 'e-l0-os-l1-sso', source: 'l0-os-fe', target: 'l1-sso-be', sortOrder: 20, isActive: true },
    { id: 'e-l0-tenant-mgmt-l2-service', source: 'l0-tenant-mgmt-fe', target: 'l2-service-be', sortOrder: 30, isActive: true },
    { id: 'e-l0-monitor-l1-monitor', source: 'l0-monitor-fe', target: 'l1-monitor-be', sortOrder: 40, isActive: true },
    { id: 'e-l1-sso-l2-central', source: 'l1-sso-be', target: 'l2-central-be', sortOrder: 50, isActive: true },
    { id: 'e-l1-monitor-l2-central', source: 'l1-monitor-be', target: 'l2-central-be', sortOrder: 60, isActive: true },
    { id: 'e-l1-monitor-l2-tenant', source: 'l1-monitor-be', target: 'l2-tenant-be', sortOrder: 70, isActive: true },
    { id: 'e-l1-monitor-l2-service', source: 'l1-monitor-be', target: 'l2-service-be', sortOrder: 80, isActive: true },
    { id: 'e-l2-central-l3-central', source: 'l2-central-be', target: 'l3-central-db', sortOrder: 90, isActive: true },
    { id: 'e-l2-tenant-l3-a', source: 'l2-tenant-be', target: 'l3-tenant-a-db', sortOrder: 100, isActive: true },
    { id: 'e-l2-tenant-l3-b', source: 'l2-tenant-be', target: 'l3-tenant-b-db', sortOrder: 110, isActive: true },
    { id: 'e-l2-tenant-l3-c', source: 'l2-tenant-be', target: 'l3-tenant-c-db', sortOrder: 120, isActive: true },
  ];

  return { nodes, edges };
}

async function ensureTables(client) {
  await client.query(`
    create table if not exists monitor_service_target_profile (
      profile_code text not null,
      node_id text not null,
      layer varchar(8) not null,
      group_name text not null,
      label text not null,
      check_type text not null check (check_type in ('http','tcp')),
      endpoint_url text,
      host text,
      port integer,
      is_active boolean not null default true,
      sort_order integer not null default 100,
      updated_at timestamptz not null default now(),
      updated_by text not null default 'system',
      primary key (profile_code, node_id)
    );
  `);
  await client.query(`
    create table if not exists monitor_service_edge_profile (
      profile_code text not null,
      edge_id text not null,
      source_node_id text not null,
      target_node_id text not null,
      is_active boolean not null default true,
      sort_order integer not null default 100,
      updated_at timestamptz not null default now(),
      updated_by text not null default 'system',
      primary key (profile_code, edge_id)
    );
  `);
}

async function upsert(client, profile, nodes, edges, updatedBy, prune) {
  await client.query('begin');
  try {
    for (const n of nodes) {
      await client.query(
        `insert into monitor_service_target_profile
          (profile_code, node_id, layer, group_name, label, check_type, endpoint_url, host, port, is_active, sort_order, updated_at, updated_by)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11, now(), $12)
         on conflict (profile_code, node_id) do update
           set layer = excluded.layer,
               group_name = excluded.group_name,
               label = excluded.label,
               check_type = excluded.check_type,
               endpoint_url = excluded.endpoint_url,
               host = excluded.host,
               port = excluded.port,
               is_active = excluded.is_active,
               sort_order = excluded.sort_order,
               updated_at = now(),
               updated_by = excluded.updated_by`,
        [profile, n.id, n.layer, n.group, n.label, n.type, n.endpoint || null, n.host || null, n.port || null, Boolean(n.isActive), Number(n.sortOrder || 100), updatedBy],
      );
    }

    for (const e of edges) {
      await client.query(
        `insert into monitor_service_edge_profile
          (profile_code, edge_id, source_node_id, target_node_id, is_active, sort_order, updated_at, updated_by)
         values ($1,$2,$3,$4,$5,$6, now(), $7)
         on conflict (profile_code, edge_id) do update
           set source_node_id = excluded.source_node_id,
               target_node_id = excluded.target_node_id,
               is_active = excluded.is_active,
               sort_order = excluded.sort_order,
               updated_at = now(),
               updated_by = excluded.updated_by`,
        [profile, e.id, e.source, e.target, Boolean(e.isActive), Number(e.sortOrder || 100), updatedBy],
      );
    }

    if (prune) {
      await client.query(
        `delete from monitor_service_target_profile where profile_code = $1 and node_id <> all($2::text[])`,
        [profile, nodes.map((n) => n.id)],
      );
      await client.query(
        `delete from monitor_service_edge_profile where profile_code = $1 and edge_id <> all($2::text[])`,
        [profile, edges.map((e) => e.id)],
      );
    }

    await client.query('commit');
  } catch (error) {
    await client.query('rollback');
    throw error;
  }
}

async function main() {
  const profile = normalizeProfile(argValue('profile', process.env.MONITOR_PROFILE || 'development'));
  const prune = hasFlag('prune');
  const hostnameTemplate = argValue('hostname-template', '{hostname}');
  const updatedBy = argValue('updated-by', 'sync-script');
  const servicesPathArg = argValue('services-json', '');
  const root = path.resolve(__dirname, '../../../');
  const servicesPath = servicesPathArg
    ? path.resolve(process.cwd(), servicesPathArg)
    : path.join(root, 'services.json');
  const hasServicesJson = fs.existsSync(servicesPath);
  const servicesCfg = hasServicesJson
    ? JSON.parse(fs.readFileSync(servicesPath, 'utf8'))
    : buildFallbackServicesConfig();
  const connectionString =
    process.env.CENTRAL_DATABASE_URL ||
    'postgresql://postgres:postgres@host.docker.internal:5433/central_db?sslmode=disable';

  const { nodes, edges } = hasServicesJson || profile !== 'development'
    ? buildFromServicesJson(servicesCfg, hostnameTemplate)
    : buildLocalDockerTargets();
  const client = new Client({ connectionString });
  await client.connect();
  try {
    await ensureTables(client);
    await upsert(client, profile, nodes, edges, updatedBy, prune);
    console.log(
      JSON.stringify(
        { ok: true, profile, nodes: nodes.length, edges: edges.length, prune, servicesPath },
        null,
        2,
      ),
    );
  } finally {
    await client.end().catch(() => undefined);
  }
}

main().catch((error) => {
  console.error(error?.message || error);
  process.exit(1);
});
