const express = require('express');
const cors = require('cors');
const axios = require('axios');
const crypto = require('crypto');

const app = express();
const PORT = Number(process.env.PORT || 31004);
const JWT_SECRET = process.env.JWT_SECRET || 'replace_with_strong_secret';
const L1_CENTRAL_URL = (process.env.L1_CENTRAL_URL || 'http://host.docker.internal:20001').replace(/\/$/, '');
const L1_TENANT_URL = (process.env.L1_TENANT_URL || 'http://host.docker.internal:21001').replace(/\/$/, '');
const SSO_BACKEND_BASE_URL = (process.env.SSO_BACKEND_BASE_URL || 'http://host.docker.internal:39999').replace(/\/$/, '');
const SERVICE_KEY = String(process.env.SERVICE_KEY || 'admin-user-management').trim().toLowerCase();
const SERVICE_SESSION_COOKIE_NAME = String(process.env.SERVICE_SESSION_COOKIE_NAME || 'svc_sid_admin_user_mgmt').trim();
const SERVICE_SESSION_COOKIE_MAX_AGE_SECONDS = Number(process.env.SERVICE_SESSION_COOKIE_MAX_AGE_SECONDS || 8 * 60 * 60);
const SERVICE_SESSION_COOKIE_SECURE = String(process.env.SERVICE_SESSION_COOKIE_SECURE || 'false').toLowerCase() === 'true';

app.use(express.json({ limit: '1mb' }));
app.use(cors({ origin: true, credentials: true }));

function base64UrlDecode(segment) {
  const normalized = segment.replace(/-/g, '+').replace(/_/g, '/');
  const pad = normalized.length % 4 === 0 ? '' : '='.repeat(4 - (normalized.length % 4));
  return Buffer.from(normalized + pad, 'base64').toString('utf8');
}

function parseCookies(raw) {
  if (!raw || typeof raw !== 'string') return {};
  return raw
    .split(';')
    .map((part) => part.trim())
    .filter(Boolean)
    .reduce((acc, part) => {
      const idx = part.indexOf('=');
      if (idx <= 0) return acc;
      const key = decodeURIComponent(part.slice(0, idx).trim());
      const value = decodeURIComponent(part.slice(idx + 1).trim());
      if (key) acc[key] = value;
      return acc;
    }, {});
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
  const fromHeader = req.headers.authorization || '';
  const cookies = parseCookies(req.headers.cookie || '');
  const fromCookie = cookies[SERVICE_SESSION_COOKIE_NAME];
  const token = fromHeader.startsWith('Bearer ')
    ? fromHeader.slice('Bearer '.length).trim()
    : (fromCookie || '').trim();

  if (!token) {
    return res.status(401).json({ message: 'Authorization header is required' });
  }

  try {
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

function buildSessionContext(payload) {
  return {
    contextVersion: 1,
    user: {
      id: String(payload?.sub || ''),
      email: String(payload?.email || ''),
      companyCode: String(payload?.companyCode || '').toUpperCase(),
      accountType: String(payload?.accountType || '').toLowerCase(),
    },
    role: {
      displayRoleKey: String(payload?.displayRoleKey || payload?.systemRole || payload?.accountType || 'tenant_user'),
      tenantRoleName: payload?.tenantRoleName || null,
      permissions: Array.isArray(payload?.roles) ? payload.roles : [],
    },
    ui: {
      locale: 'zh-Hant',
      theme: 'light',
      timezone: 'Asia/Hong_Kong',
    },
    serviceContext: {},
  };
}

function normalizeCompanyCode(code) {
  return String(code || '').trim().toUpperCase();
}

function normalizeCentralRole(role) {
  const val = String(role || '').trim().toLowerCase();
  if (!val) return '';
  if (val === 'admin') return 'central_admin';
  return val;
}

async function callCentral(method, path, data, params) {
  const url = `${L1_CENTRAL_URL}${path}`;
  const res = await axios({ method, url, data, params, timeout: 8000 });
  return res.data;
}

async function callTenant(companyCode, method, path, data, params) {
  const url = `${L1_TENANT_URL}${path}`;
  const res = await axios({
    method,
    url,
    data,
    params,
    timeout: 8000,
    headers: { 'x-company-code': normalizeCompanyCode(companyCode) },
  });
  return res.data;
}

async function callSsoAdmin(token, method, path, data, params, options = {}) {
  const url = `${SSO_BACKEND_BASE_URL}${path}`;
  const res = await axios({
    method,
    url,
    data,
    params,
    timeout: Math.max(1000, Number(options.timeoutMs || 8000)),
    headers: {
      Authorization: `Bearer ${String(token || '').trim()}`,
    },
  });
  return res.data;
}

app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'admin-user-management-backend' });
});

app.post('/api/auth/exchange', async (req, res) => {
  const ticket = String(req.body?.ticket || '').trim();
  if (!ticket) {
    return res.status(400).json({ success: false, message: 'ticket is required' });
  }

  try {
    const response = await axios.post(
      `${SSO_BACKEND_BASE_URL}/api/auth/exchange-ticket`,
      { ticket, serviceKey: SERVICE_KEY },
      { timeout: 5000 },
    );

    const sessionToken = String(response.data?.sessionToken || '').trim();
    if (!sessionToken) {
      return res.status(502).json({ success: false, message: 'Missing session token from SSO exchange' });
    }

    res.cookie(SERVICE_SESSION_COOKIE_NAME, sessionToken, {
      httpOnly: true,
      secure: SERVICE_SESSION_COOKIE_SECURE,
      sameSite: 'lax',
      path: '/',
      maxAge: Math.max(60, SERVICE_SESSION_COOKIE_MAX_AGE_SECONDS) * 1000,
    });

    return res.json({ success: true, context: response.data?.context || null });
  } catch (error) {
    const status = error.response?.status || 502;
    const message = error.response?.data?.message || error.message || 'Ticket exchange failed';
    return res.status(status).json({ success: false, message });
  }
});

app.get('/api/session/context', centralAdminOnly, (req, res) => {
  return res.json({
    success: true,
    data: buildSessionContext(req.user || {}),
  });
});

app.get('/api/admin/system-admins', centralAdminOnly, async (req, res) => {
  try {
    const data = await callCentral('get', '/api/central/system-admins');
    return res.json(data);
  } catch (error) {
    console.error('[admin-user-management] /api/admin/system-admins failed:', {
      message: error?.message,
      code: error?.code,
      status: error?.response?.status,
      data: error?.response?.data,
    });
    return res.status(502).json({ message: error.message || 'Upstream error' });
  }
});

app.get('/api/admin/tenant-admins', centralAdminOnly, async (req, res) => {
  try {
    const companyCode = normalizeCompanyCode(req.query.companyCode || '');
    const data = await callCentral('get', '/api/central/tenant-admins', null, companyCode ? { companyCode } : undefined);
    return res.json(data);
  } catch (error) {
    console.error('[admin-user-management] /api/admin/tenant-admins failed:', {
      message: error?.message,
      code: error?.code,
      status: error?.response?.status,
      data: error?.response?.data,
    });
    return res.status(502).json({ message: error.message || 'Upstream error' });
  }
});

app.post('/api/admin/system-admins', centralAdminOnly, async (req, res) => {
  try {
    const payload = { ...(req.body || {}) };
    if (Object.prototype.hasOwnProperty.call(payload, 'role')) {
      payload.role = normalizeCentralRole(payload.role);
    }
    const data = await callCentral('post', '/api/central/system-admins', payload);
    return res.status(201).json(data);
  } catch (error) {
    const status = error.response?.status || 500;
    return res.status(status).json({ message: error.response?.data?.message || error.message || 'Create failed' });
  }
});

app.post('/api/admin/tenant-admins', centralAdminOnly, async (req, res) => {
  const payload = req.body || {};
  const companyCode = normalizeCompanyCode(payload.companyCode);
  if (!companyCode) {
    return res.status(400).json({ message: 'companyCode is required' });
  }

  let login;
  try {
    login = await callCentral('post', '/api/central/tenant-admins', payload);
    const centralUserId = login?.login?.id || login?.id || login?.loginId;
    if (!centralUserId) {
      throw new Error('Missing loginId from central response');
    }

    await callTenant(companyCode, 'post', '/api/tenant/admins', {
      centralUserId,
      firstName: payload.firstName,
      lastName: payload.lastName,
      displayName: payload.displayName,
      status: payload.status,
    });

    return res.status(201).json({ login });
  } catch (error) {
    if (login && (login.login?.id || login.id || login.loginId)) {
      const loginId = login.login?.id || login.id || login.loginId;
      try {
        await callCentral('delete', `/api/central/tenant-admins/${encodeURIComponent(loginId)}`);
      } catch (_) {}
    }
    const status = error.response?.status || 500;
    return res.status(status).json({ message: error.response?.data?.message || error.message || 'Create failed' });
  }
});

app.put('/api/admin/system-admins/:loginId', centralAdminOnly, async (req, res) => {
  try {
    const payload = { ...(req.body || {}) };
    if (Object.prototype.hasOwnProperty.call(payload, 'role')) {
      payload.role = normalizeCentralRole(payload.role);
    }
    const data = await callCentral('put', `/api/central/system-admins/${encodeURIComponent(req.params.loginId)}`, payload);
    return res.json(data);
  } catch (error) {
    const status = error.response?.status || 500;
    return res.status(status).json({ message: error.response?.data?.message || error.message || 'Update failed' });
  }
});

app.put('/api/admin/tenant-admins/:loginId', centralAdminOnly, async (req, res) => {
  const payload = req.body || {};
  const companyCode = normalizeCompanyCode(payload.companyCode);
  if (!companyCode) {
    return res.status(400).json({ message: 'companyCode is required' });
  }

  try {
    const loginId = req.params.loginId;
    const loginUpdate = await callCentral('put', `/api/central/tenant-admins/${encodeURIComponent(loginId)}`, payload);
    await callTenant(companyCode, 'put', `/api/tenant/admins/${encodeURIComponent(loginId)}`, payload);
    return res.json({ login: loginUpdate });
  } catch (error) {
    const status = error.response?.status || 500;
    return res.status(status).json({ message: error.response?.data?.message || error.message || 'Update failed' });
  }
});

app.delete('/api/admin/system-admins/:loginId', centralAdminOnly, async (req, res) => {
  try {
    const data = await callCentral('delete', `/api/central/system-admins/${encodeURIComponent(req.params.loginId)}`);
    return res.json(data);
  } catch (error) {
    const status = error.response?.status || 500;
    return res.status(status).json({ message: error.response?.data?.message || error.message || 'Delete failed' });
  }
});

app.delete('/api/admin/tenant-admins/:loginId', centralAdminOnly, async (req, res) => {
  const companyCode = normalizeCompanyCode(req.query.companyCode || req.body?.companyCode || '');
  if (!companyCode) {
    return res.status(400).json({ message: 'companyCode is required' });
  }

  try {
    const loginId = req.params.loginId;
    await callTenant(companyCode, 'delete', `/api/tenant/admins/${encodeURIComponent(loginId)}`);
    const data = await callCentral('delete', `/api/central/tenant-admins/${encodeURIComponent(loginId)}`);
    return res.json(data);
  } catch (error) {
    const status = error.response?.status || 500;
    return res.status(status).json({ message: error.response?.data?.message || error.message || 'Delete failed' });
  }
});

app.get('/api/admin/os-services', centralAdminOnly, async (req, res) => {
  try {
    const data = await callSsoAdmin(req.token, 'get', '/api/admin/os-services', undefined, req.query || {});
    return res.json(data);
  } catch (error) {
    const status = error.response?.status || 500;
    return res.status(status).json({ message: error.response?.data?.message || error.message || 'Load failed' });
  }
});

app.post('/api/admin/os-services', centralAdminOnly, async (req, res) => {
  try {
    const data = await callSsoAdmin(req.token, 'post', '/api/admin/os-services', req.body || {});
    return res.status(201).json(data);
  } catch (error) {
    const status = error.response?.status || 500;
    return res.status(status).json({ message: error.response?.data?.message || error.message || 'Create failed' });
  }
});

app.put('/api/admin/os-services/:appId', centralAdminOnly, async (req, res) => {
  try {
    const data = await callSsoAdmin(
      req.token,
      'put',
      `/api/admin/os-services/${encodeURIComponent(req.params.appId)}`,
      req.body || {},
      req.query || {},
    );
    return res.json(data);
  } catch (error) {
    const status = error.response?.status || 500;
    return res.status(status).json({ message: error.response?.data?.message || error.message || 'Update failed' });
  }
});

app.delete('/api/admin/os-services/:appId', centralAdminOnly, async (req, res) => {
  try {
    const data = await callSsoAdmin(
      req.token,
      'delete',
      `/api/admin/os-services/${encodeURIComponent(req.params.appId)}`,
      undefined,
      req.query || {},
    );
    return res.json(data);
  } catch (error) {
    const status = error.response?.status || 500;
    return res.status(status).json({ message: error.response?.data?.message || error.message || 'Delete failed' });
  }
});

app.get('/api/admin/service-marketplace/catalog/releases', centralAdminOnly, async (req, res) => {
  try {
    const data = await callSsoAdmin(
      req.token,
      'get',
      '/api/admin/service-marketplace/catalog/releases',
    );
    return res.json(data);
  } catch (error) {
    const status = error.response?.status || 500;
    return res.status(status).json({ message: error.response?.data?.message || error.message || 'Catalog load failed' });
  }
});

app.post('/api/admin/service-marketplace/catalog/sync', centralAdminOnly, async (req, res) => {
  try {
    const data = await callSsoAdmin(
      req.token,
      'post',
      '/api/admin/service-marketplace/catalog/sync',
      req.body || {},
      undefined,
      { timeoutMs: 10 * 60 * 1000 },
    );
    return res.json(data);
  } catch (error) {
    const status = error.response?.status || 500;
    return res.status(status).json({ message: error.response?.data?.message || error.message || 'Catalog sync failed' });
  }
});

app.get('/api/admin/service-marketplace/installations', centralAdminOnly, async (req, res) => {
  try {
    const data = await callSsoAdmin(
      req.token,
      'get',
      '/api/admin/service-marketplace/installations',
    );
    return res.json(data);
  } catch (error) {
    const status = error.response?.status || 500;
    return res.status(status).json({ message: error.response?.data?.message || error.message || 'Installations load failed' });
  }
});

app.get('/api/admin/service-marketplace/installations/operations', centralAdminOnly, async (req, res) => {
  try {
    const data = await callSsoAdmin(
      req.token,
      'get',
      '/api/admin/service-marketplace/installations/operations',
    );
    return res.json(data);
  } catch (error) {
    const status = error.response?.status || 500;
    return res.status(status).json({ message: error.response?.data?.message || error.message || 'Operations load failed' });
  }
});

app.get('/api/admin/service-marketplace/installations/:installationId/latest-operation', centralAdminOnly, async (req, res) => {
  try {
    const data = await callSsoAdmin(
      req.token,
      'get',
      `/api/admin/service-marketplace/installations/${encodeURIComponent(req.params.installationId)}/latest-operation`,
    );
    return res.json(data);
  } catch (error) {
    const status = error.response?.status || 500;
    return res.status(status).json({ message: error.response?.data?.message || error.message || 'Latest operation load failed' });
  }
});

app.post('/api/admin/service-marketplace/installations/plan', centralAdminOnly, async (req, res) => {
  try {
    const data = await callSsoAdmin(
      req.token,
      'post',
      '/api/admin/service-marketplace/installations/plan',
      req.body || {},
      undefined,
      { timeoutMs: 30 * 1000 },
    );
    return res.json(data);
  } catch (error) {
    const status = error.response?.status || 500;
    return res.status(status).json({ message: error.response?.data?.message || error.message || 'Draft install failed' });
  }
});

app.post('/api/admin/service-marketplace/installations/:installationId/apply', centralAdminOnly, async (req, res) => {
  try {
    const data = await callSsoAdmin(
      req.token,
      'post',
      `/api/admin/service-marketplace/installations/${encodeURIComponent(req.params.installationId)}/apply`,
      req.body || {},
      undefined,
      { timeoutMs: 20 * 60 * 1000 },
    );
    return res.json(data);
  } catch (error) {
    const status = error.response?.status || 500;
    return res.status(status).json({ message: error.response?.data?.message || error.message || 'Install apply failed' });
  }
});

app.post('/api/admin/service-marketplace/installations/:installationId/rollback-last', centralAdminOnly, async (req, res) => {
  try {
    const data = await callSsoAdmin(
      req.token,
      'post',
      `/api/admin/service-marketplace/installations/${encodeURIComponent(req.params.installationId)}/rollback-last`,
      req.body || {},
      undefined,
      { timeoutMs: 10 * 60 * 1000 },
    );
    return res.json(data);
  } catch (error) {
    const status = error.response?.status || 500;
    return res.status(status).json({ message: error.response?.data?.message || error.message || 'Rollback failed' });
  }
});

app.delete('/api/admin/service-marketplace/installations/:installationId', centralAdminOnly, async (req, res) => {
  try {
    const data = await callSsoAdmin(
      req.token,
      'delete',
      `/api/admin/service-marketplace/installations/${encodeURIComponent(req.params.installationId)}`,
      undefined,
      undefined,
      { timeoutMs: 10 * 60 * 1000 },
    );
    return res.json(data);
  } catch (error) {
    const status = error.response?.status || 500;
    return res.status(status).json({ message: error.response?.data?.message || error.message || 'Delete installation failed' });
  }
});

app.listen(PORT, () => {
  console.log(`[admin-user-management-backend] listening on ${PORT}`);
});
