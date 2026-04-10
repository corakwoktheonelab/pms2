const express = require('express');
const path = require('path');
const { URL } = require('url');

const app = express();
const PORT = Number(process.env.PORT || 41003);

function resolveBackendUrl(req) {
  const configured = String(process.env.BACKEND_URL || '').trim();
  if (!configured) return `http://${req.hostname}:31003`;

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

app.get('/runtime-config.js', (req, res) => {
  const backendUrl = resolveBackendUrl(req);
  res.type('application/javascript').send(`window.__SYSTEM_MONITOR_CONFIG__ = { backendUrl: ${JSON.stringify(backendUrl)} };`);
});

app.use(express.static(path.join(__dirname, 'public')));

app.listen(PORT, () => {
  console.log(`[system-monitor-frontend] listening on ${PORT}`);
});
