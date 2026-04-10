const jwt = require('jsonwebtoken');
const { parseCookies } = require('./cookies');

function extractToken(req, cookieName) {
  const header = String(req.headers.authorization || '').trim();
  if (header.toLowerCase().startsWith('bearer ')) {
    return header.slice(7).trim();
  }

  const cookies = parseCookies(req.headers.cookie || '');
  return String(cookies[cookieName] || '').trim();
}

function verifyServiceSession(req, res, next) {
  const cookieName = process.env.SERVICE_SESSION_COOKIE_NAME || 'svc_sid_consultancy_portal';
  const secret = process.env.JWT_SECRET || '';
  if (!secret) {
    return res.status(500).json({ success: false, message: 'JWT_SECRET is not configured' });
  }

  const token = extractToken(req, cookieName);
  if (!token) {
    return res.status(401).json({ success: false, message: 'Authentication session is required' });
  }

  try {
    const payload = jwt.verify(token, secret, { algorithms: ['HS256'] });
    const userId = String(payload?.sub || payload?.id || '').trim();
    const sid = String(payload?.sid || '').trim();
    const companyCode = String(payload?.companyCode || '').trim();
    const accountType = String(payload?.accountType || '').trim();

    // Guard against partially-formed service tokens that cannot resolve tenant routing.
    if (!userId || !sid || !companyCode || !accountType) {
      return res.status(401).json({ success: false, message: 'Invalid service session payload' });
    }

    req.auth = payload || {};
    req.token = token;
    return next();
  } catch (error) {
    return res.status(401).json({ success: false, message: error.message || 'Invalid session token' });
  }
}

function buildSessionContext(payload) {
  return {
    contextVersion: 1,
    user: {
      id: String(payload?.sub || payload?.id || ''),
      email: String(payload?.email || ''),
      companyCode: String(payload?.companyCode || '').toUpperCase(),
      accountType: String(payload?.accountType || '').toLowerCase(),
    },
    role: {
      displayRoleKey: String(payload?.displayRoleKey || payload?.accountType || 'tenant_user'),
      tenantRoleName: payload?.tenantRoleName || null,
      permissions: Array.isArray(payload?.roles) ? payload.roles : [],
    },
    ui: {
      locale: 'zh-Hant',
      theme: 'light',
      timezone: 'Asia/Hong_Kong',
    },
    serviceContext: {
      serviceKey: process.env.SERVICE_KEY || 'consultancy-portal',
    },
  };
}

function isReadOnlyAccount(payload) {
  const accountType = String(payload?.accountType || '').toLowerCase();
  const roleKey = String(payload?.displayRoleKey || '').toLowerCase();
  const tenantRole = String(payload?.tenantRoleName || '').toLowerCase();

  const readOnlyValues = new Set([
    // 'tenant_user', -- CRA users need write access
    'tenant_client',
    'customer',
    'customer_viewer',
    'viewer',
    'read_only',
    'readonly',
  ]);

  if (readOnlyValues.has(accountType)) return true;
  if (readOnlyValues.has(roleKey)) return true;
  if (readOnlyValues.has(tenantRole)) return true;
  if (roleKey.includes('customer') || roleKey.includes('viewer')) return true;
  if (tenantRole.includes('customer') || tenantRole.includes('viewer')) return true;
  return false;
}

function ensureWriteAccess(req, res, next) {
  if (isReadOnlyAccount(req.auth || {})) {
    return res.status(403).json({ success: false, message: 'This account is read-only for this service' });
  }
  return next();
}

module.exports = {
  verifyServiceSession,
  buildSessionContext,
  ensureWriteAccess,
};
