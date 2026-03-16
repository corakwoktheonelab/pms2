const express = require('express');
const cors = require('cors');
const axios = require('axios');
const crypto = require('crypto');
const net = require('net');
const { execFile } = require('node:child_process');
const { promisify } = require('node:util');
const { Client } = require('pg');

const app = express();
const PORT = Number(process.env.PORT || 31003);
const JWT_SECRET = process.env.JWT_SECRET || 'replace_with_strong_secret';
const LOGIN_HISTORY_URL = process.env.LOGIN_HISTORY_URL || 'http://10.14.1.21:39999/api/services/login-history?page=1&limit=50';
const CENTRAL_DATABASE_URL = process.env.CENTRAL_DATABASE_URL || 'postgresql://postgres:postgres@host.docker.internal:5433/central_db?sslmode=disable';
const MONITOR_PROFILE = String(process.env.MONITOR_PROFILE || 'development').toLowerCase();
const VM_STORAGE_TARGETS = String(process.env.VM_STORAGE_TARGETS || '').trim();
const VM_STORAGE_LOCAL_PATH = String(process.env.VM_STORAGE_LOCAL_PATH || '/').trim() || '/';
const VM_STORAGE_CRITICAL_FREE_PERCENT = Number(process.env.VM_STORAGE_CRITICAL_FREE_PERCENT || 10);
const VM_STORAGE_SSH_USER = String(process.env.VM_STORAGE_SSH_USER || '').trim();
const VM_STORAGE_SSH_KEY_PATH = String(process.env.VM_STORAGE_SSH_KEY_PATH || '').trim();
const VM_STORAGE_SSH_CONNECT_TIMEOUT_SEC = Number(process.env.VM_STORAGE_SSH_CONNECT_TIMEOUT_SEC || 4);
const VM_STORAGE_SSH_STRICT_HOST_KEY_CHECKING = String(process.env.VM_STORAGE_SSH_STRICT_HOST_KEY_CHECKING || 'false').toLowerCase() === 'true';
const VM_STORAGE_ALERT_COOLDOWN_MINUTES = Number(process.env.VM_STORAGE_ALERT_COOLDOWN_MINUTES || 30);
const execFileAsync = promisify(execFile);

app.use(express.json({ limit: '1mb' }));
app.use(cors({
  origin: true,
  credentials: true,
}));

const activityLogs = [];
const MAX_ACTIVITY = 1000;

function addActivity(type, message, detail = null) {
  activityLogs.unshift({
    ts: new Date().toISOString(),
    type,
    message,
    detail,
  });
  if (activityLogs.length > MAX_ACTIVITY) activityLogs.length = MAX_ACTIVITY;
}

function base64UrlDecode(segment) {
  const normalized = segment.replace(/-/g, '+').replace(/_/g, '/');
  const pad = normalized.length % 4 === 0 ? '' : '='.repeat(4 - (normalized.length % 4));
  return Buffer.from(normalized + pad, 'base64').toString('utf8');
}

function verifyJwtHs256(token) {
  const parts = String(token || '').split('.');
  if (parts.length !== 3) throw new Error('Invalid JWT format');

  const [encodedHeader, encodedPayload, encodedSignature] = parts;
  const header = JSON.parse(base64UrlDecode(encodedHeader));
  if (header.alg !== 'HS256') throw new Error('Unsupported JWT algorithm');

  const expected = crypto
    .createHmac('sha256', JWT_SECRET)
    .update(`${encodedHeader}.${encodedPayload}`)
    .digest('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');

  const sigBuf = Buffer.from(encodedSignature);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    throw new Error('Invalid JWT signature');
  }

  const payload = JSON.parse(base64UrlDecode(encodedPayload));
  if (typeof payload.exp === 'number' && payload.exp <= Math.floor(Date.now() / 1000)) {
    throw new Error('JWT expired');
  }
  return payload;
}

function centralAdminOnly(req, res, next) {
  const auth = req.headers.authorization || '';
  if (!auth.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Authorization header is required' });
  }

  try {
    const token = auth.slice('Bearer '.length).trim();
    const payload = verifyJwtHs256(token);

    const companyCode = String(payload.companyCode || '').toUpperCase();
    const accountType = String(payload.accountType || '').toLowerCase();
    if (companyCode !== 'ADMIN' || accountType !== 'central_admin') {
      return res.status(403).json({ message: 'ADMIN + central_admin required' });
    }

    req.user = payload;
    req.token = token;
    return next();
  } catch (error) {
    return res.status(401).json({ message: error.message || 'Invalid token' });
  }
}

function readEnvText(name, fallback = '') {
  const value = process.env[name];
  if (value == null) return fallback;
  const normalized = String(value).trim();
  return normalized || fallback;
}

function readEnvPort(name, fallback) {
  const value = Number(process.env[name]);
  return Number.isFinite(value) && value > 0 ? value : fallback;
}

function buildDevelopmentDockerTargets() {
  const systemMonitorFrontendPort = readEnvPort('SYSTEM_MONITOR_FRONTEND_PORT', 41003);
  const runtime = {
    loginFrontendUrl: readEnvText('MONITOR_LOGIN_FRONTEND_URL', 'http://login-service-frontend:3100/auth/login'),
    osFrontendUrl: readEnvText('MONITOR_OS_FRONTEND_URL', 'http://os-frontend-app/'),
    tenantMgmtFrontendUrl: readEnvText('MONITOR_TENANT_MGMT_FRONTEND_URL', 'http://tenant-management-frontend:41001/'),
    systemMonitorFrontendUrl: readEnvText('MONITOR_SYSTEM_MONITOR_FRONTEND_URL', `http://system-monitor-frontend:${systemMonitorFrontendPort}/`),
    loginBackendHost: readEnvText('MONITOR_LOGIN_BACKEND_HOST', 'login-service-backend'),
    loginBackendPort: readEnvPort('MONITOR_LOGIN_BACKEND_PORT', 5002),
    tenantMgmtBackendUrl: readEnvText('MONITOR_TENANT_MGMT_BACKEND_URL', 'http://tenant-management-backend:31001/health'),
    systemMonitorBackendUrl: readEnvText('MONITOR_SYSTEM_MONITOR_BACKEND_URL', 'http://system-monitor-backend:31003/health'),
    redisHost: readEnvText('MONITOR_REDIS_HOST', 'redis'),
    redisPort: readEnvPort('MONITOR_REDIS_PORT', 6379),
    centralDbHost: readEnvText('MONITOR_CENTRAL_DB_HOST', 'central_db'),
    centralDbPort: readEnvPort('MONITOR_CENTRAL_DB_PORT', 5432),
    tenant00001DbHost: readEnvText('MONITOR_TENANT_00001_DB_HOST', 'tenant_00001_db'),
    tenant00001DbPort: readEnvPort('MONITOR_TENANT_00001_DB_PORT', 5432),
    tenant00002DbHost: readEnvText('MONITOR_TENANT_00002_DB_HOST', 'tenant_00002_db'),
    tenant00002DbPort: readEnvPort('MONITOR_TENANT_00002_DB_PORT', 5432),
    tenant00003DbHost: readEnvText('MONITOR_TENANT_00003_DB_HOST', 'tenant_00003_db'),
    tenant00003DbPort: readEnvPort('MONITOR_TENANT_00003_DB_PORT', 5432),
  };

  return {
    nodes: [
      { id: 'l0-sso-fe', layer: 'L0', group: 'Frontend', label: 'SSO Login FE', type: 'http', endpoint: runtime.loginFrontendUrl, sortOrder: 10 },
      { id: 'l0-os-fe', layer: 'L0', group: 'Frontend', label: 'OS FE', type: 'http', endpoint: runtime.osFrontendUrl, sortOrder: 20 },
      { id: 'l0-tenant-mgmt-fe', layer: 'L0', group: 'Frontend', label: 'Tenant Mgmt FE', type: 'http', endpoint: runtime.tenantMgmtFrontendUrl, sortOrder: 30 },
      { id: 'l0-monitor-fe', layer: 'L0', group: 'Frontend', label: 'System Monitor FE', type: 'http', endpoint: runtime.systemMonitorFrontendUrl, sortOrder: 40 },
      { id: 'l1-sso-be', layer: 'L1', group: 'Service BE', label: 'SSO BE', type: 'tcp', host: runtime.loginBackendHost, port: runtime.loginBackendPort, sortOrder: 50 },
      { id: 'l1-tenant-mgmt-be', layer: 'L1', group: 'Service BE', label: 'Tenant Mgmt BE', type: 'http', endpoint: runtime.tenantMgmtBackendUrl, sortOrder: 60 },
      { id: 'l1-monitor-be', layer: 'L1', group: 'Service BE', label: 'System Monitor BE', type: 'http', endpoint: runtime.systemMonitorBackendUrl, sortOrder: 70 },
      { id: 'l2-redis', layer: 'L2', group: 'Infrastructure', label: 'Redis', type: 'tcp', host: runtime.redisHost, port: runtime.redisPort, sortOrder: 80 },
      { id: 'l3-central-db', layer: 'L3', group: 'Database', label: 'Central DB', type: 'tcp', host: runtime.centralDbHost, port: runtime.centralDbPort, sortOrder: 90 },
      { id: 'l3-tenant-00001-db', layer: 'L4', group: 'Database', label: 'Tenant 00001 DB', type: 'tcp', host: runtime.tenant00001DbHost, port: runtime.tenant00001DbPort, sortOrder: 100 },
      { id: 'l3-tenant-00002-db', layer: 'L4', group: 'Database', label: 'Tenant 00002 DB', type: 'tcp', host: runtime.tenant00002DbHost, port: runtime.tenant00002DbPort, sortOrder: 110 },
      { id: 'l3-tenant-00003-db', layer: 'L4', group: 'Database', label: 'Tenant 00003 DB', type: 'tcp', host: runtime.tenant00003DbHost, port: runtime.tenant00003DbPort, sortOrder: 120 },
    ],
    edges: [
      ['l0-sso-fe', 'l1-sso-be'],
      ['l0-os-fe', 'l1-sso-be'],
      ['l0-tenant-mgmt-fe', 'l1-tenant-mgmt-be'],
      ['l0-monitor-fe', 'l1-monitor-be'],
      ['l1-sso-be', 'l2-redis'],
      ['l1-sso-be', 'l3-central-db'],
      ['l1-tenant-mgmt-be', 'l3-central-db'],
      ['l1-tenant-mgmt-be', 'l3-tenant-00001-db'],
      ['l1-tenant-mgmt-be', 'l3-tenant-00002-db'],
      ['l1-tenant-mgmt-be', 'l3-tenant-00003-db'],
      ['l1-monitor-be', 'l3-central-db'],
    ],
  };
}

function buildUatTargets() {
  return {
    nodes: [
      { id: 'l0-sso-fe', layer: 'L0', group: 'Frontend', label: 'SSO Login FE', type: 'http', endpoint: 'http://10.14.1.22:49999/auth/login', sortOrder: 10 },
      { id: 'l0-os-fe', layer: 'L0', group: 'Frontend', label: 'OS FE', type: 'http', endpoint: 'http://10.14.1.22:40000/', sortOrder: 20 },
      { id: 'l0-tenant-mgmt-fe', layer: 'L0', group: 'Frontend', label: 'Tenant Mgmt FE', type: 'http', endpoint: 'http://10.14.1.22:41002/', sortOrder: 30 },
      { id: 'l0-monitor-fe', layer: 'L0', group: 'Frontend', label: 'System Monitor FE', type: 'http', endpoint: 'http://10.14.1.22:41003/', sortOrder: 40 },
      { id: 'l1-sso-be', layer: 'L1', group: 'Service BE', label: 'SSO BE', type: 'http', endpoint: 'http://10.14.1.21:39999/api-docs', sortOrder: 50 },
      { id: 'l1-monitor-be', layer: 'L1', group: 'Service BE', label: 'System Monitor BE', type: 'http', endpoint: 'http://10.14.1.21:31003/health', sortOrder: 60 },
      { id: 'l2-central-be', layer: 'L2', group: 'Data BE', label: 'Central L1 BE', type: 'http', endpoint: 'http://10.14.1.20:20001/api-docs', sortOrder: 70 },
      { id: 'l2-tenant-be', layer: 'L2', group: 'Data BE', label: 'Tenant L1 BE', type: 'http', endpoint: 'http://10.14.1.20:21001/health', sortOrder: 80 },
      { id: 'l2-service-be', layer: 'L2', group: 'Service BE', label: 'Tenant Mgmt L2 BE', type: 'http', endpoint: 'http://10.14.1.21:31002/health', sortOrder: 90 },
      { id: 'l3-central-db', layer: 'L3', group: 'Database', label: 'Central DB', type: 'tcp', host: '10.14.1.17', port: 10000, sortOrder: 100 },
      { id: 'l3-tenant-a-db', layer: 'L4', group: 'Database', label: 'Tenant A DB', type: 'tcp', host: '10.14.1.18', port: 10001, sortOrder: 110 },
      { id: 'l3-tenant-b-db', layer: 'L4', group: 'Database', label: 'Tenant B DB', type: 'tcp', host: '10.14.1.19', port: 10002, sortOrder: 120 },
      { id: 'l3-tenant-c-db', layer: 'L4', group: 'Database', label: 'Tenant C DB', type: 'tcp', host: '10.14.1.25', port: 10003, sortOrder: 130 },
    ],
    edges: [
      ['l0-sso-fe', 'l1-sso-be'],
      ['l0-os-fe', 'l1-sso-be'],
      ['l0-tenant-mgmt-fe', 'l2-service-be'],
      ['l0-monitor-fe', 'l1-monitor-be'],
      ['l1-sso-be', 'l2-central-be'],
      ['l1-monitor-be', 'l2-central-be'],
      ['l1-monitor-be', 'l2-tenant-be'],
      ['l1-monitor-be', 'l2-service-be'],
      ['l2-central-be', 'l3-central-db'],
      ['l2-tenant-be', 'l3-tenant-a-db'],
      ['l2-tenant-be', 'l3-tenant-b-db'],
      ['l2-tenant-be', 'l3-tenant-c-db'],
    ],
  };
}

function buildTargetsFallback(hostname, profile) {
  return normalizeProfile(profile) === 'uat'
    ? buildUatTargets()
    : buildDevelopmentDockerTargets();
}

function usesRuntimeDevelopmentRouting(profileCode) {
  return normalizeProfile(profileCode) === 'development';
}

async function withCentralDb(fn) {
  const client = new Client({ connectionString: CENTRAL_DATABASE_URL });
  await client.connect();
  try {
    return await fn(client);
  } finally {
    await client.end().catch(() => undefined);
  }
}

async function ensureMonitorRoutingTables() {
  await withCentralDb(async (client) => {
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

    await client.query(`
      create table if not exists monitor_vm_storage_target_profile (
        profile_code text not null,
        vm_id text not null,
        label text not null,
        mode text not null check (mode in ('local','ssh')),
        host text not null,
        path text not null default '/',
        ssh_user text,
        ssh_port integer,
        is_active boolean not null default true,
        sort_order integer not null default 100,
        updated_at timestamptz not null default now(),
        updated_by text not null default 'system',
        primary key (profile_code, vm_id)
      );
    `);

    await client.query(`
      create table if not exists monitor_vm_storage_state (
        profile_code text not null,
        vm_id text not null,
        last_status text not null check (last_status in ('healthy','critical','unknown')),
        last_available_percent numeric(6,2),
        last_checked_at timestamptz not null default now(),
        last_alert_at timestamptz,
        primary key (profile_code, vm_id)
      );
    `);

    await client.query(`
      create table if not exists monitor_alert_log (
        id bigserial primary key,
        profile_code text not null,
        vm_id text not null,
        vm_label text not null,
        host text not null,
        severity text not null check (severity in ('info','warning','critical')),
        event_type text not null,
        message text not null,
        available_percent numeric(6,2),
        threshold_percent numeric(6,2),
        created_at timestamptz not null default now(),
        created_by text not null default 'system-monitor'
      );
    `);

    await client.query(`
      create index if not exists idx_monitor_alert_log_profile_created_at
      on monitor_alert_log (profile_code, created_at desc);
    `);

    await client.query(`
      insert into monitor_service_target_profile (profile_code, node_id, layer, group_name, label, check_type, endpoint_url, host, port, sort_order, updated_by)
      values
        ('uat', 'l0-sso-fe', 'L0', 'Frontend', 'SSO Login FE', 'http', 'http://10.14.1.22:49999/auth/login', null, null, 10, 'seed'),
        ('uat', 'l0-os-fe', 'L0', 'Frontend', 'OS FE', 'http', 'http://10.14.1.22:40000/', null, null, 20, 'seed'),
        ('uat', 'l0-tenant-mgmt-fe', 'L0', 'Frontend', 'Tenant Mgmt FE', 'http', 'http://10.14.1.22:41002/', null, null, 30, 'seed'),
        ('uat', 'l0-monitor-fe', 'L0', 'Frontend', 'System Monitor FE', 'http', 'http://10.14.1.22:41003/', null, null, 40, 'seed'),
        ('uat', 'l1-sso-be', 'L1', 'Service BE', 'SSO BE', 'http', 'http://10.14.1.21:39999/api-docs', null, null, 50, 'seed'),
        ('uat', 'l1-monitor-be', 'L1', 'Service BE', 'System Monitor BE', 'http', 'http://10.14.1.21:31003/health', null, null, 60, 'seed'),
        ('uat', 'l2-central-be', 'L2', 'Data BE', 'Central L1 BE', 'http', 'http://10.14.1.20:20001/api-docs', null, null, 70, 'seed'),
        ('uat', 'l2-tenant-be', 'L2', 'Data BE', 'Tenant L1 BE', 'http', 'http://10.14.1.20:21001/health', null, null, 80, 'seed'),
        ('uat', 'l2-service-be', 'L2', 'Service BE', 'Tenant Mgmt L2 BE', 'http', 'http://10.14.1.21:31002/health', null, null, 90, 'seed'),
        ('uat', 'l3-central-db', 'L3', 'Database', 'Central DB', 'tcp', null, '10.14.1.17', 10000, 100, 'seed'),
        ('uat', 'l3-tenant-a-db', 'L4', 'Database', 'Tenant A DB', 'tcp', null, '10.14.1.18', 10001, 110, 'seed'),
        ('uat', 'l3-tenant-b-db', 'L4', 'Database', 'Tenant B DB', 'tcp', null, '10.14.1.19', 10002, 120, 'seed'),
        ('uat', 'l3-tenant-c-db', 'L4', 'Database', 'Tenant C DB', 'tcp', null, '10.14.1.25', 10003, 130, 'seed')
      on conflict (profile_code, node_id) do nothing;
    `);

    await client.query(`
      insert into monitor_service_edge_profile (profile_code, edge_id, source_node_id, target_node_id, sort_order, updated_by)
      values
        ('uat', 'e-l0-sso-l1-sso', 'l0-sso-fe', 'l1-sso-be', 10, 'seed'),
        ('uat', 'e-l0-os-l1-sso', 'l0-os-fe', 'l1-sso-be', 20, 'seed'),
        ('uat', 'e-l0-tenant-mgmt-l2-service', 'l0-tenant-mgmt-fe', 'l2-service-be', 30, 'seed'),
        ('uat', 'e-l0-monitor-l1-monitor', 'l0-monitor-fe', 'l1-monitor-be', 40, 'seed'),
        ('uat', 'e-l1-sso-l2-central', 'l1-sso-be', 'l2-central-be', 50, 'seed'),
        ('uat', 'e-l1-monitor-l2-central', 'l1-monitor-be', 'l2-central-be', 60, 'seed'),
        ('uat', 'e-l1-monitor-l2-tenant', 'l1-monitor-be', 'l2-tenant-be', 70, 'seed'),
        ('uat', 'e-l1-monitor-l2-service', 'l1-monitor-be', 'l2-service-be', 80, 'seed'),
        ('uat', 'e-l2-central-l3-central', 'l2-central-be', 'l3-central-db', 90, 'seed'),
        ('uat', 'e-l2-tenant-l3-a', 'l2-tenant-be', 'l3-tenant-a-db', 100, 'seed'),
        ('uat', 'e-l2-tenant-l3-b', 'l2-tenant-be', 'l3-tenant-b-db', 110, 'seed'),
        ('uat', 'e-l2-tenant-l3-c', 'l2-tenant-be', 'l3-tenant-c-db', 120, 'seed')
      on conflict (profile_code, edge_id) do nothing;
    `);

    await client.query(`
      insert into monitor_vm_storage_target_profile
        (profile_code, vm_id, label, mode, host, path, ssh_user, ssh_port, sort_order, updated_by)
      values
        ('development', 'dev-vm', 'Development VM ({hostname})', 'local', '{hostname}', '/', null, null, 10, 'seed'),
        ('uat', 'vm1-frontend', 'VM1 Frontend (10.14.1.22)', 'ssh', '10.14.1.22', '/', null, 22, 10, 'seed'),
        ('uat', 'vm2-service-be', 'VM2 Service BE (10.14.1.21)', 'ssh', '10.14.1.21', '/', null, 22, 20, 'seed'),
        ('uat', 'vm3-core-be', 'VM3 Core BE (10.14.1.20)', 'ssh', '10.14.1.20', '/', null, 22, 30, 'seed'),
        ('uat', 'vm4-central-db', 'VM4 Central DB (10.14.1.17)', 'ssh', '10.14.1.17', '/', null, 22, 40, 'seed'),
        ('uat', 'vm5-tenant-a-db', 'VM5 Tenant A DB (10.14.1.18)', 'ssh', '10.14.1.18', '/', null, 22, 50, 'seed'),
        ('uat', 'vm6-tenant-b-db', 'VM6 Tenant B DB (10.14.1.19)', 'ssh', '10.14.1.19', '/', null, 22, 60, 'seed'),
        ('uat', 'vm7-tenant-c-db', 'VM7 Tenant C DB (10.14.1.25)', 'ssh', '10.14.1.25', '/', null, 22, 70, 'seed')
      on conflict (profile_code, vm_id) do nothing;
    `);
  });
}

function getAlertCooldownMs() {
  if (Number.isFinite(VM_STORAGE_ALERT_COOLDOWN_MINUTES) && VM_STORAGE_ALERT_COOLDOWN_MINUTES >= 0) {
    return VM_STORAGE_ALERT_COOLDOWN_MINUTES * 60 * 1000;
  }
  return 30 * 60 * 1000;
}

async function recordVmStorageAlerts({ profile, threshold, vms, createdBy }) {
  const cooldownMs = getAlertCooldownMs();
  const now = new Date();
  const vmIds = vms.map((vm) => String(vm.id || '').trim()).filter(Boolean);
  if (vmIds.length === 0) return { logged: 0 };

  return withCentralDb(async (client) => {
    await client.query('begin');
    try {
      const prevRows = await client.query(
        `select vm_id, last_status, last_alert_at
         from monitor_vm_storage_state
         where profile_code = $1
           and vm_id = any($2::text[])`,
        [profile, vmIds],
      );

      const prevState = new Map(prevRows.rows.map((row) => [row.vm_id, row]));
      let logged = 0;

      for (const vm of vms) {
        const vmId = String(vm.id || '').trim();
        if (!vmId) continue;

        const status = String(vm.status || 'unknown');
        const prev = prevState.get(vmId);
        const availablePercent = Number.isFinite(vm.availablePercent) ? Number(vm.availablePercent) : null;
        const lastAlertAtMs = prev?.last_alert_at ? new Date(prev.last_alert_at).getTime() : 0;
        const cooledDown = !lastAlertAtMs || (Date.now() - lastAlertAtMs) >= cooldownMs;

        let severity = '';
        let eventType = '';
        let message = '';
        let shouldLog = false;

        if (status === 'critical') {
          if (!prev || prev.last_status !== 'critical' || cooledDown) {
            severity = 'critical';
            eventType = 'vm_storage_critical';
            message = `${vm.label} remaining free ${availablePercent == null ? 'N/A' : availablePercent.toFixed(2)}% below threshold ${threshold}%`;
            shouldLog = true;
          }
        } else if (status === 'healthy' && prev?.last_status === 'critical') {
          severity = 'info';
          eventType = 'vm_storage_recovered';
          message = `${vm.label} recovered to ${availablePercent == null ? 'N/A' : availablePercent.toFixed(2)}% free (threshold ${threshold}%)`;
          shouldLog = true;
        }

        if (shouldLog) {
          await client.query(
            `insert into monitor_alert_log
              (profile_code, vm_id, vm_label, host, severity, event_type, message, available_percent, threshold_percent, created_by)
             values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
            [
              profile,
              vmId,
              String(vm.label || vmId),
              String(vm.host || ''),
              severity,
              eventType,
              message,
              availablePercent,
              threshold,
              createdBy,
            ],
          );
          logged += 1;
        }

        await client.query(
          `insert into monitor_vm_storage_state
            (profile_code, vm_id, last_status, last_available_percent, last_checked_at, last_alert_at)
           values ($1,$2,$3,$4,$5,$6)
           on conflict (profile_code, vm_id) do update
             set last_status = excluded.last_status,
                 last_available_percent = excluded.last_available_percent,
                 last_checked_at = excluded.last_checked_at,
                 last_alert_at = coalesce(excluded.last_alert_at, monitor_vm_storage_state.last_alert_at)`,
          [
            profile,
            vmId,
            status === 'healthy' || status === 'critical' ? status : 'unknown',
            availablePercent,
            now,
            shouldLog ? now : null,
          ],
        );
      }

      await client.query('commit');
      return { logged };
    } catch (error) {
      await client.query('rollback');
      throw error;
    }
  });
}

function resolveTemplate(value, hostname) {
  if (!value) return value;
  return String(value).replace(/\{hostname\}/g, hostname || '');
}

function normalizeProfile(profile) {
  const normalized = String(profile || MONITOR_PROFILE || 'development').trim().toLowerCase();
  return normalized || 'development';
}

function normalizeNode(input) {
  return {
    id: String(input.id || '').trim(),
    layer: String(input.layer || '').trim(),
    group: String(input.group || '').trim(),
    label: String(input.label || '').trim(),
    type: String(input.type || '').trim().toLowerCase(),
    endpoint: input.endpoint == null ? null : String(input.endpoint),
    host: input.host == null ? null : String(input.host),
    port: input.port == null ? null : Number(input.port),
    sortOrder: Number(input.sortOrder || input.sort_order || 100),
    isActive: input.isActive == null ? true : Boolean(input.isActive),
  };
}

function normalizeEdge(input) {
  return {
    id: String(input.id || '').trim(),
    source: String(input.source || '').trim(),
    target: String(input.target || '').trim(),
    sortOrder: Number(input.sortOrder || input.sort_order || 100),
    isActive: input.isActive == null ? true : Boolean(input.isActive),
  };
}

function getStorageCriticalThreshold() {
  if (
    Number.isFinite(VM_STORAGE_CRITICAL_FREE_PERCENT) &&
    VM_STORAGE_CRITICAL_FREE_PERCENT >= 0 &&
    VM_STORAGE_CRITICAL_FREE_PERCENT <= 100
  ) {
    return VM_STORAGE_CRITICAL_FREE_PERCENT;
  }
  return 10;
}

function parseDfLine(stdout) {
  const lines = String(stdout || '').trim().split('\n').filter(Boolean);
  if (lines.length < 2) throw new Error('Unexpected df output');
  const dataLine = lines[lines.length - 1];
  const cols = dataLine.trim().split(/\s+/);
  if (cols.length < 6) throw new Error('Unexpected df columns');

  const totalKb = Number(cols[1]);
  const usedKb = Number(cols[2]);
  const availableKb = Number(cols[3]);
  const usedPercent = Number(String(cols[4]).replace('%', ''));
  if (![totalKb, usedKb, availableKb, usedPercent].every(Number.isFinite)) {
    throw new Error('Invalid numeric values from df');
  }

  const availablePercent = Math.max(0, Math.min(100, 100 - usedPercent));
  return {
    totalBytes: totalKb * 1024,
    usedBytes: usedKb * 1024,
    availableBytes: availableKb * 1024,
    usedPercent,
    availablePercent,
  };
}

async function readDiskUsageLocal(path) {
  const { stdout } = await execFileAsync('df', ['-kP', path], {
    timeout: 5000,
    maxBuffer: 128 * 1024,
  });
  return parseDfLine(stdout);
}

function getSshConnectTimeoutSec() {
  if (Number.isFinite(VM_STORAGE_SSH_CONNECT_TIMEOUT_SEC) && VM_STORAGE_SSH_CONNECT_TIMEOUT_SEC > 0 && VM_STORAGE_SSH_CONNECT_TIMEOUT_SEC <= 30) {
    return VM_STORAGE_SSH_CONNECT_TIMEOUT_SEC;
  }
  return 4;
}

async function readDiskUsageSsh(target) {
  const sshUser = String(target.sshUser || VM_STORAGE_SSH_USER || '').trim();
  const sshHost = String(target.sshHost || target.host || '').trim();
  const sshPort = Number(target.sshPort || 22);
  const timeoutSec = getSshConnectTimeoutSec();

  if (!sshUser) throw new Error('Missing sshUser');
  if (!sshHost) throw new Error('Missing sshHost');
  if (!Number.isFinite(sshPort) || sshPort <= 0) throw new Error('Invalid sshPort');

  const args = [
    '-o', 'BatchMode=yes',
    '-o', `ConnectTimeout=${timeoutSec}`,
  ];

  if (!VM_STORAGE_SSH_STRICT_HOST_KEY_CHECKING) {
    args.push('-o', 'StrictHostKeyChecking=no', '-o', 'UserKnownHostsFile=/dev/null');
  }
  if (VM_STORAGE_SSH_KEY_PATH) {
    args.push('-i', VM_STORAGE_SSH_KEY_PATH);
  }

  args.push('-p', String(sshPort), `${sshUser}@${sshHost}`, `df -kP ${target.path || '/'}`);

  const { stdout } = await execFileAsync('ssh', args, {
    timeout: (timeoutSec + 2) * 1000,
    maxBuffer: 128 * 1024,
  });
  return parseDfLine(stdout);
}

function parseVmStorageTargets(defaultHostname) {
  if (!VM_STORAGE_TARGETS) {
    return [
      {
        id: 'dev-vm',
        label: `Development VM (${defaultHostname})`,
        mode: 'local',
        host: defaultHostname,
        path: VM_STORAGE_LOCAL_PATH,
      },
    ];
  }

  try {
    const raw = JSON.parse(VM_STORAGE_TARGETS);
    if (!Array.isArray(raw)) throw new Error('VM_STORAGE_TARGETS should be an array');

    const targets = raw
      .map((item, index) => ({
        id: String(item.id || `vm-${index + 1}`).trim(),
        label: String(item.label || item.host || `VM-${index + 1}`).trim(),
        mode: String(item.mode || 'local').trim().toLowerCase(),
        host: String(item.host || defaultHostname).trim(),
        path: String(item.path || '/').trim() || '/',
        sshUser: item.sshUser ? String(item.sshUser).trim() : '',
        sshHost: item.sshHost ? String(item.sshHost).trim() : '',
        sshPort: item.sshPort == null ? 22 : Number(item.sshPort),
      }))
      .filter((item) => item.id && item.label && item.host);

    if (targets.length > 0) return targets;
  } catch (error) {
    addActivity('error', 'Invalid VM_STORAGE_TARGETS', { error: error.message || String(error) });
  }

  return [
    {
      id: 'dev-vm',
      label: `Development VM (${defaultHostname})`,
      mode: 'local',
      host: defaultHostname,
      path: VM_STORAGE_LOCAL_PATH,
    },
  ];
}

async function collectVmStorage(target, threshold) {
  try {
    let usage;
    if (target.mode === 'local') {
      usage = await readDiskUsageLocal(target.path);
    } else if (target.mode === 'ssh') {
      usage = await readDiskUsageSsh(target);
    } else {
      return {
        id: target.id,
        label: target.label,
        host: target.host,
        path: target.path,
        status: 'unknown',
        message: `Unsupported mode: ${target.mode}`,
      };
    }

    const status = usage.availablePercent < threshold ? 'critical' : 'healthy';
    return {
      id: target.id,
      label: target.label,
      host: target.host,
      path: target.path,
      status,
      message: status === 'critical'
        ? `Free space below ${threshold}%`
        : 'Disk usage normal',
      ...usage,
    };
  } catch (error) {
    return {
      id: target.id,
      label: target.label,
      host: target.host,
      path: target.path,
      status: 'unknown',
      message: error.message || 'Disk usage check failed',
    };
  }
}

async function upsertRoutingProfile({ profile, nodes, edges, updatedBy = 'api', prune = false }) {
  return withCentralDb(async (client) => {
    await client.query('begin');
    try {
      for (const raw of nodes) {
        const n = normalizeNode(raw);
        if (!n.id || !n.layer || !n.group || !n.label || !['http', 'tcp'].includes(n.type)) {
          throw new Error(`Invalid node payload: ${JSON.stringify(raw)}`);
        }
        if (n.type === 'http' && !n.endpoint) throw new Error(`HTTP node endpoint is required: ${n.id}`);
        if (n.type === 'tcp' && (!n.host || !Number.isFinite(n.port))) throw new Error(`TCP node host/port is required: ${n.id}`);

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
          [profile, n.id, n.layer, n.group, n.label, n.type, n.endpoint, n.host, n.port, n.isActive, n.sortOrder, updatedBy],
        );
      }

      for (const raw of edges) {
        const e = normalizeEdge(raw);
        if (!e.id || !e.source || !e.target) {
          throw new Error(`Invalid edge payload: ${JSON.stringify(raw)}`);
        }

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
          [profile, e.id, e.source, e.target, e.isActive, e.sortOrder, updatedBy],
        );
      }

      if (prune) {
        const nodeIds = nodes.map((n) => normalizeNode(n).id).filter(Boolean);
        const edgeIds = edges.map((e) => normalizeEdge(e).id).filter(Boolean);

        if (nodeIds.length > 0) {
          await client.query(
            `delete from monitor_service_target_profile
             where profile_code = $1
               and node_id <> all($2::text[])`,
            [profile, nodeIds],
          );
        }
        if (edgeIds.length > 0) {
          await client.query(
            `delete from monitor_service_edge_profile
             where profile_code = $1
               and edge_id <> all($2::text[])`,
            [profile, edgeIds],
          );
        }
      }

      await client.query('commit');
      return { ok: true, profile, nodes: nodes.length, edges: edges.length, prune };
    } catch (error) {
      await client.query('rollback');
      throw error;
    }
  });
}

async function syncDevelopmentRoutingProfile() {
  const { nodes, edges } = buildDevelopmentDockerTargets();
  return upsertRoutingProfile({
    profile: 'development',
    nodes,
    edges,
    updatedBy: 'seed',
    prune: true,
  });
}

async function deleteRoutingNode({ profile, nodeId }) {
  return withCentralDb(async (client) => {
    const inUse = await client.query(
      `select edge_id
       from monitor_service_edge_profile
       where profile_code = $1
         and is_active = true
         and (source_node_id = $2 or target_node_id = $2)
       limit 1`,
      [profile, nodeId],
    );
    if (inUse.rowCount > 0) {
      throw new Error(`Node ${nodeId} is referenced by edge ${inUse.rows[0].edge_id}. Delete edge first.`);
    }

    const result = await client.query(
      `delete from monitor_service_target_profile
       where profile_code = $1
         and node_id = $2`,
      [profile, nodeId],
    );
    return { deleted: result.rowCount > 0 };
  });
}

async function deleteRoutingEdge({ profile, edgeId }) {
  return withCentralDb(async (client) => {
    const result = await client.query(
      `delete from monitor_service_edge_profile
       where profile_code = $1
         and edge_id = $2`,
      [profile, edgeId],
    );
    return { deleted: result.rowCount > 0 };
  });
}

async function loadRoutingFromCentralDb(profileCode, hostname) {
  return withCentralDb(async (client) => {
    const nodeRows = await client.query(`
      select node_id, layer, group_name, label, check_type, endpoint_url, host, port
      from monitor_service_target_profile
      where profile_code = $1
        and is_active = true
      order by sort_order asc, node_id asc
    `, [profileCode]);

    const edgeRows = await client.query(`
      select source_node_id, target_node_id
      from monitor_service_edge_profile
      where profile_code = $1
        and is_active = true
      order by sort_order asc, edge_id asc
    `, [profileCode]);

    const nodes = nodeRows.rows.map((r) => ({
      id: r.node_id,
      layer: r.layer,
      group: r.group_name,
      label: r.label,
      type: r.check_type,
      endpoint: resolveTemplate(r.endpoint_url || undefined, hostname) || undefined,
      host: resolveTemplate(r.host || undefined, hostname) || undefined,
      port: r.port == null ? undefined : Number(r.port),
    }));

    const edges = edgeRows.rows.map((r) => [r.source_node_id, r.target_node_id]);
    if (nodes.length === 0 || edges.length === 0) {
      throw new Error(`No routing data found for profile=${profileCode}`);
    }
    return { nodes, edges };
  });
}

async function loadVmStorageTargetsFromCentralDb(profileCode, hostname) {
  return withCentralDb(async (client) => {
    const rows = await client.query(`
      select vm_id, label, mode, host, path, ssh_user, ssh_port
      from monitor_vm_storage_target_profile
      where profile_code = $1
        and is_active = true
      order by sort_order asc, vm_id asc
    `, [profileCode]);

    if (rows.rowCount === 0) {
      throw new Error(`No vm storage targets found for profile=${profileCode}`);
    }

    return rows.rows.map((row) => ({
      id: row.vm_id,
      label: resolveTemplate(row.label || row.vm_id, hostname),
      mode: String(row.mode || 'local').toLowerCase(),
      host: resolveTemplate(row.host || hostname, hostname),
      path: row.path || '/',
      sshUser: row.ssh_user || '',
      sshPort: row.ssh_port == null ? 22 : Number(row.ssh_port),
    }));
  });
}

async function checkHttp(endpoint, timeoutMs = 3000) {
  const start = Date.now();
  try {
    const response = await axios.get(endpoint, { timeout: timeoutMs, validateStatus: () => true });
    const latency = Date.now() - start;
    const ok = response.status >= 200 && response.status < 500;
    return {
      status: ok ? 'healthy' : 'unhealthy',
      latencyMs: latency,
      message: `HTTP ${response.status}`,
    };
  } catch (error) {
    return {
      status: 'unhealthy',
      latencyMs: Date.now() - start,
      message: error.code || error.message || 'HTTP error',
    };
  }
}

function checkTcp(host, port, timeoutMs = 3000) {
  const start = Date.now();
  return new Promise((resolve) => {
    const socket = new net.Socket();
    let done = false;

    const finish = (status, message) => {
      if (done) return;
      done = true;
      socket.destroy();
      resolve({ status, latencyMs: Date.now() - start, message });
    };

    socket.setTimeout(timeoutMs);
    socket.once('connect', () => finish('healthy', 'TCP connected'));
    socket.once('timeout', () => finish('unhealthy', 'TCP timeout'));
    socket.once('error', (err) => finish('unhealthy', err.code || err.message || 'TCP error'));

    socket.connect(port, host);
  });
}

app.get('/health', (req, res) => {
  return res.json({ status: 'ok', service: 'system-monitor-backend' });
});

app.get('/api/monitor/routing', centralAdminOnly, async (req, res) => {
  const profile = normalizeProfile(req.query.profile);
  try {
    const routing = usesRuntimeDevelopmentRouting(profile)
      ? buildDevelopmentDockerTargets()
      : await loadRoutingFromCentralDb(profile, req.query.hostname ? String(req.query.hostname) : '');
    return res.json({
      profile,
      source: usesRuntimeDevelopmentRouting(profile) ? 'runtime_env' : 'central_db',
      nodes: routing.nodes,
      edges: routing.edges.map(([source, target]) => ({ source, target })),
    });
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Failed to load routing', profile });
  }
});

app.get('/api/monitor/vm-storage-targets', centralAdminOnly, async (req, res) => {
  const profile = normalizeProfile(req.query.profile);
  const hostname = String(req.query.hostname || req.headers['x-forwarded-host'] || req.hostname || 'localhost').split(':')[0];

  try {
    const targets = await loadVmStorageTargetsFromCentralDb(profile, hostname);
    return res.json({ profile, source: 'central_db', targets });
  } catch (error) {
    const targets = parseVmStorageTargets(hostname);
    return res.json({
      profile,
      source: 'env_fallback',
      message: error.message || 'Failed to load vm storage targets from central db',
      targets,
    });
  }
});

app.post('/api/monitor/routing/sync', centralAdminOnly, async (req, res) => {
  const profile = normalizeProfile(req.body.profile);
  const nodes = Array.isArray(req.body.nodes) ? req.body.nodes : [];
  const edges = Array.isArray(req.body.edges) ? req.body.edges : [];
  const prune = Boolean(req.body.prune);
  const updatedBy = req.user?.email || 'api';

  if (nodes.length === 0 || edges.length === 0) {
    return res.status(400).json({ message: 'nodes and edges are required' });
  }

  try {
    const result = await upsertRoutingProfile({ profile, nodes, edges, updatedBy, prune });
    addActivity('routing', `Routing sync for profile=${profile}`, { nodes: nodes.length, edges: edges.length, prune, updatedBy });
    return res.json(result);
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Routing sync failed', profile });
  }
});

app.delete('/api/monitor/routing/:profile/nodes/:nodeId', centralAdminOnly, async (req, res) => {
  const profile = normalizeProfile(req.params.profile);
  const nodeId = String(req.params.nodeId || '').trim();
  if (!nodeId) return res.status(400).json({ message: 'nodeId is required' });

  try {
    const result = await deleteRoutingNode({ profile, nodeId });
    addActivity('routing', `Delete node ${nodeId} for profile=${profile}`, { deleted: result.deleted, by: req.user?.email || 'api' });
    if (!result.deleted) return res.status(404).json({ message: 'Node not found', profile, nodeId });
    return res.json({ ok: true, profile, nodeId, deleted: true });
  } catch (error) {
    return res.status(409).json({ message: error.message || 'Delete node failed', profile, nodeId });
  }
});

app.delete('/api/monitor/routing/:profile/edges/:edgeId', centralAdminOnly, async (req, res) => {
  const profile = normalizeProfile(req.params.profile);
  const edgeId = String(req.params.edgeId || '').trim();
  if (!edgeId) return res.status(400).json({ message: 'edgeId is required' });

  try {
    const result = await deleteRoutingEdge({ profile, edgeId });
    addActivity('routing', `Delete edge ${edgeId} for profile=${profile}`, { deleted: result.deleted, by: req.user?.email || 'api' });
    if (!result.deleted) return res.status(404).json({ message: 'Edge not found', profile, edgeId });
    return res.json({ ok: true, profile, edgeId, deleted: true });
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Delete edge failed', profile, edgeId });
  }
});

app.get('/api/monitor/topology', centralAdminOnly, async (req, res) => {
  const hostname = String(req.query.hostname || req.headers['x-forwarded-host'] || req.hostname || '10.14.1.22').split(':')[0];
  const profile = normalizeProfile(req.query.profile);
  let routing;
  let source = 'central_db';
  if (usesRuntimeDevelopmentRouting(profile)) {
    routing = buildDevelopmentDockerTargets();
    source = 'runtime_env';
  } else {
    try {
      routing = await loadRoutingFromCentralDb(profile, hostname);
    } catch (error) {
      console.warn('[system-monitor] load routing from central db failed, use fallback:', error.message || error);
      routing = buildTargetsFallback(hostname, profile);
      source = 'fallback';
    }
  }

  const checks = await Promise.all(
    routing.nodes.map(async (target) => {
      if (target.type === 'http') {
        const result = await checkHttp(target.endpoint);
        return { ...target, ...result };
      }
      const result = await checkTcp(target.host, target.port);
      return { ...target, ...result };
    }),
  );

  const unhealthyCount = checks.filter((x) => x.status !== 'healthy').length;
  addActivity('monitor', `Topology check by ${req.user.email || req.user.sub || 'admin'}`, { unhealthyCount });

  return res.json({
    checkedAt: new Date().toISOString(),
    profile,
    source,
    summary: {
      total: checks.length,
      healthy: checks.length - unhealthyCount,
      unhealthy: unhealthyCount,
    },
    nodes: checks,
    edges: routing.edges.map(([source, target]) => ({ source, target })),
  });
});

app.get('/api/monitor/vm-storage', centralAdminOnly, async (req, res) => {
  const hostname = String(req.query.hostname || req.headers['x-forwarded-host'] || req.hostname || 'localhost').split(':')[0];
  const profile = normalizeProfile(req.query.profile);
  const threshold = getStorageCriticalThreshold();
  let targets;
  let source = 'central_db';
  try {
    targets = await loadVmStorageTargetsFromCentralDb(profile, hostname);
  } catch (error) {
    console.warn('[system-monitor] load vm storage targets from central db failed, use fallback:', error.message || error);
    targets = parseVmStorageTargets(hostname);
    source = 'env_fallback';
  }
  const vms = await Promise.all(targets.map((target) => collectVmStorage(target, threshold)));

  const critical = vms.filter((vm) => vm.status === 'critical').length;
  const healthy = vms.filter((vm) => vm.status === 'healthy').length;
  const unknown = vms.filter((vm) => vm.status === 'unknown').length;

  addActivity('monitor', `VM storage check by ${req.user.email || req.user.sub || 'admin'}`, {
    total: vms.length,
    critical,
    healthy,
    unknown,
  });

  let alertResult = { logged: 0 };
  try {
    alertResult = await recordVmStorageAlerts({
      profile,
      threshold,
      vms,
      createdBy: req.user?.email || req.user?.sub || 'system-monitor',
    });
    if (alertResult.logged > 0) {
      addActivity('audit', `VM storage alerts logged for profile=${profile}`, { logged: alertResult.logged });
    }
  } catch (error) {
    console.warn('[system-monitor] failed to persist vm storage alerts:', error.message || error);
    addActivity('error', 'Failed to persist vm storage alerts', { error: error.message || String(error) });
  }

  return res.json({
    checkedAt: new Date().toISOString(),
    profile,
    source,
    thresholdRemainingPercent: threshold,
    summary: {
      total: vms.length,
      healthy,
      critical,
      unknown,
    },
    alerts: {
      persisted: true,
      logged: alertResult.logged,
    },
    vms,
  });
});

app.get('/api/monitor/alerts', centralAdminOnly, async (req, res) => {
  const profile = normalizeProfile(req.query.profile);
  const limit = Math.max(1, Math.min(200, Number(req.query.limit || 50)));
  try {
    const rows = await withCentralDb(async (client) => {
      const result = await client.query(
        `select id, profile_code, vm_id, vm_label, host, severity, event_type, message,
                available_percent, threshold_percent, created_at, created_by
         from monitor_alert_log
         where profile_code = $1
         order by created_at desc
         limit $2`,
        [profile, limit],
      );
      return result.rows;
    });
    addActivity('audit', `Fetched monitor alerts profile=${profile}`, { count: rows.length });
    return res.json({ profile, count: rows.length, data: rows });
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Failed to load monitor alerts', profile });
  }
});

app.get('/api/monitor/login-logs', centralAdminOnly, async (req, res) => {
  try {
    const response = await axios.get(LOGIN_HISTORY_URL, {
      headers: { Authorization: `Bearer ${req.token}` },
      timeout: 5000,
      validateStatus: () => true,
    });

    addActivity('audit', 'Fetched login logs', { status: response.status });

    if (response.status >= 400) {
      return res.json({
        source: LOGIN_HISTORY_URL,
        degraded: true,
        message: 'Upstream login-history API returned error',
        upstreamStatus: response.status,
        upstreamBody: response.data,
        data: { data: [] },
      });
    }

    return res.json({
      source: LOGIN_HISTORY_URL,
      data: response.data,
    });
  } catch (error) {
    addActivity('error', 'Failed to fetch login logs', { error: error.message });
    return res.json({
      source: LOGIN_HISTORY_URL,
      degraded: true,
      message: 'Failed to fetch login logs',
      error: error.message,
      data: { data: [] },
    });
  }
});

app.get('/api/monitor/activity-logs', centralAdminOnly, (req, res) => {
  return res.json({
    count: activityLogs.length,
    data: activityLogs,
  });
});

app.listen(PORT, () => {
  console.log(`[system-monitor-backend] listening on ${PORT}`);
  addActivity('system', 'System monitor backend started', { port: PORT });
  ensureMonitorRoutingTables()
    .then(async () => {
      if (MONITOR_PROFILE === 'development') {
        await syncDevelopmentRoutingProfile();
        addActivity('system', 'Development routing synced to local Docker topology');
      }
      addActivity('system', 'Central monitor routing tables ready');
    })
    .catch((error) => addActivity('error', 'Failed to init central monitor routing tables', { error: error.message || String(error) }));
});
