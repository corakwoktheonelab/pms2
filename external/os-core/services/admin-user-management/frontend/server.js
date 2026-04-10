const express = require('express');
const { createProxyMiddleware } = require('http-proxy-middleware');
const path = require('path');
const { URL } = require('url');

const app = express();
const PORT = Number(process.env.PORT || 41004);

function getRequestOrigin(req) {
  return `${req.protocol}://${req.get('host')}`;
}

function resolveBackendTarget(req) {
  const configured = String(process.env.BACKEND_URL || '').trim();
  if (!configured) return `http://${req.hostname}:31004`;

  const replaced = configured.replace(/\{hostname\}/g, req.hostname);

  try {
    const parsed = new URL(replaced);
    if (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1') {
      parsed.hostname = req.hostname;
      return parsed.toString().replace(/\/$/, '');
    }
    return replaced;
  } catch {
    return replaced;
  }
}

app.use('/api', createProxyMiddleware({
  changeOrigin: true,
  cookieDomainRewrite: '',
  pathRewrite: (_path, req) => req.originalUrl || req.url,
  proxyTimeout: 10000,
  router: (req) => resolveBackendTarget(req),
  secure: false,
  timeout: 10000,
  xfwd: true,
  onError(error, req, res) {
    if (res.headersSent) return;
    res.status(502).json({ message: error.message || 'API proxy failed' });
  },
}));

app.get('/runtime-config.js', (req, res) => {
  const backendUrl = getRequestOrigin(req);
  res.type('application/javascript').send(`window.__ADMIN_USER_CONFIG__ = { backendUrl: ${JSON.stringify(backendUrl)} };`);
});

app.use(express.static(path.join(__dirname, 'public')));

app.listen(PORT, () => {
  console.log(`[admin-user-management-frontend] listening on ${PORT}`);
});
