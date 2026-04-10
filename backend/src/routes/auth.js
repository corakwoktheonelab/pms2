const express = require('express');
const axios = require('axios');
const { verifyServiceSession, buildSessionContext } = require('../lib/auth');

const router = express.Router();

const SSO_BACKEND_BASE_URL = String(process.env.SSO_BACKEND_BASE_URL || 'http://host.docker.internal:39999').replace(/\/$/, '');
const SERVICE_KEY = String(process.env.SERVICE_KEY || 'consultancy-portal').trim().toLowerCase();
const SERVICE_SESSION_COOKIE_NAME = String(process.env.SERVICE_SESSION_COOKIE_NAME || 'svc_sid_consultancy_portal').trim();
const SERVICE_SESSION_COOKIE_MAX_AGE_SECONDS = Number(process.env.SERVICE_SESSION_COOKIE_MAX_AGE_SECONDS || 8 * 60 * 60);
const SERVICE_SESSION_COOKIE_SECURE = String(process.env.SERVICE_SESSION_COOKIE_SECURE || 'false').toLowerCase() === 'true';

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
