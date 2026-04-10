const express = require('express');
const axios = require('axios');
const jwt = require('jsonwebtoken');
const { verifyServiceSession, buildSessionContext } = require('../lib/auth');

const router = express.Router();

const SSO_BACKEND_BASE_URL = String(process.env.SSO_BACKEND_BASE_URL || 'http://host.docker.internal:39999').replace(/\/$/, '');
const SERVICE_KEY = String(process.env.SERVICE_KEY || 'consultancy-portal').trim().toLowerCase();
const SERVICE_SESSION_COOKIE_NAME = String(process.env.SERVICE_SESSION_COOKIE_NAME || 'svc_sid_consultancy_portal').trim();
const SERVICE_SESSION_COOKIE_MAX_AGE_SECONDS = Number(process.env.SERVICE_SESSION_COOKIE_MAX_AGE_SECONDS || 8 * 60 * 60);
const SERVICE_SESSION_COOKIE_SECURE = String(process.env.SERVICE_SESSION_COOKIE_SECURE || 'false').toLowerCase() === 'true';
const JWT_SECRET = String(process.env.JWT_SECRET || 'change-me-in-production').trim();

function clearServiceSessionCookie(res) {
  res.cookie(SERVICE_SESSION_COOKIE_NAME, '', {
    httpOnly: true,
    secure: SERVICE_SESSION_COOKIE_SECURE,
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });
}

/**
 * Bootstrap SSO via Redis Token Bridge (Central Authority)
 * 
 * Flow:
 * 1. Frontend passes bridgeId from URL query param
 * 2. Backend exchanges bridgeId with central backend
 * 3. Central validates bridge + returns signed JWT
 * 4. Backend sets service session cookie
 */
router.post('/bootstrap', async (req, res) => {
  try {
    const bridgeId = String(req.body?.bridgeId || req.query?.['auth-bridge-id'] || '').trim();
    if (!bridgeId) {
      clearServiceSessionCookie(res);
      return res.status(400).json({ success: false, message: 'Missing bridgeId' });
    }

    // Exchange bridge with central backend
    // Central backend validates + signs JWT
    const exchangeRes = await axios.post(
      `${SSO_BACKEND_BASE_URL}/api/auth/exchange-bridge`,
      {
        ticket: bridgeId,  // Use bridgeId as ticket field in request body
        serviceKey: SERVICE_KEY,
      },
      { timeout: 5000 }
    );

    const sessionToken = String(exchangeRes.data?.sessionToken || '').trim();
    if (!sessionToken) {
      clearServiceSessionCookie(res);
      return res.status(502).json({ success: false, message: 'Missing session token from central SSO backend' });
    }

    // Never trust bridge payload directly; trust only central-signed token.
    const verified = jwt.verify(sessionToken, JWT_SECRET);
    if (!verified || typeof verified !== 'object') {
      clearServiceSessionCookie(res);
      return res.status(401).json({ success: false, message: 'Invalid session token from central SSO backend' });
    }

    if (String(verified.serviceKey || '').trim().toLowerCase() !== SERVICE_KEY) {
      clearServiceSessionCookie(res);
      return res.status(403).json({ success: false, message: 'Service token audience mismatch' });
    }

    // Set service session cookie
    res.cookie(SERVICE_SESSION_COOKIE_NAME, sessionToken, {
      httpOnly: true,
      secure: SERVICE_SESSION_COOKIE_SECURE,
      sameSite: 'lax',
      path: '/',
      maxAge: Math.max(60, SERVICE_SESSION_COOKIE_MAX_AGE_SECONDS) * 1000,
    });

    return res.json({
      success: true,
      context: exchangeRes.data?.context || null,
    });
  } catch (error) {
    const status = error.response?.status || error.statusCode || 502;
    const message = error.response?.data?.message || error.message || 'Bootstrap failed';
    clearServiceSessionCookie(res);
    console.error('[CRA Auth Bootstrap]', { status, message, bridgeId: req.body?.bridgeId });
    return res.status(status).json({ success: false, message, status: 'error' });
  }
});

router.post('/exchange', async (req, res) => {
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

    const verified = jwt.verify(sessionToken, JWT_SECRET);
    if (!verified || typeof verified !== 'object') {
      return res.status(401).json({ success: false, message: 'Invalid session token from SSO exchange' });
    }

    if (String(verified.serviceKey || '').trim().toLowerCase() !== SERVICE_KEY) {
      return res.status(403).json({ success: false, message: 'Service token audience mismatch' });
    }

    res.cookie(SERVICE_SESSION_COOKIE_NAME, sessionToken, {
      httpOnly: true,
      secure: SERVICE_SESSION_COOKIE_SECURE,
      sameSite: 'lax',
      path: '/',
      maxAge: Math.max(60, SERVICE_SESSION_COOKIE_MAX_AGE_SECONDS) * 1000,
    });

    return res.json({
      success: true,
      context: response.data?.context || null,
    });
  } catch (error) {
    const status = error.response?.status || 502;
    const message = error.response?.data?.message || error.message || 'Ticket exchange failed';
    return res.status(status).json({ success: false, message });
  }
});

router.get('/context', verifyServiceSession, (req, res) => {
  return res.json({
    success: true,
    data: buildSessionContext(req.auth || {}),
  });
});

module.exports = router;
