const fs = require("fs");
const express = require("express");
const { createProxyMiddleware } = require("http-proxy-middleware");
const path = require("path");
const { URL } = require("url");

function loadCraReportingEnv() {
  const envPath =
    process.env.CRA_REPORTING_ENV_FILE || path.resolve(__dirname, "..", ".env");

  if (!fs.existsSync(envPath)) {
    return;
  }

  for (const rawLine of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) {
      continue;
    }

    const separatorIndex = line.indexOf("=");
    if (separatorIndex <= 0) {
      continue;
    }

    const key = line.slice(0, separatorIndex).trim();
    if (!key || process.env[key] !== undefined) {
      continue;
    }

    let value = line.slice(separatorIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    process.env[key] = value;
  }
}

loadCraReportingEnv();

const app = express();
const PORT = Number(process.env.PORT || 41005);

app.set("trust proxy", true);

function getRequestOrigin(req) {
  const proto = req.get("x-forwarded-proto") || req.protocol;
  return `${proto}://${req.get("host")}`;
}

function resolveUrl(req, configured, fallbackPath) {
  const value = String(configured || "").trim();
  if (!value) {
    return `${req.protocol}://${req.hostname}${fallbackPath}`;
  }

  const replaced = value.replace(/\{hostname\}/g, req.hostname);

  try {
    const parsed = new URL(replaced);
    if (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1") {
      parsed.hostname = req.hostname;
    }
    return parsed.toString().replace(/\/$/, parsed.pathname === "/" ? "/" : "");
  } catch (_) {
    return replaced;
  }
}

app.use("/api", createProxyMiddleware({
  changeOrigin: true,
  cookieDomainRewrite: "",
  pathRewrite: (_path, req) => req.originalUrl || req.url,
  proxyTimeout: 10000,
  router: (req) => resolveUrl(req, process.env.BACKEND_URL, ":31005"),
  secure: false,
  timeout: 10000,
  xfwd: true,
  onError(error, req, res) {
    if (res.headersSent) return;
    res.status(502).json({ message: error.message || "API proxy failed" });
  }
}));

app.get("/runtime-config.js", (req, res) => {
  const proto = req.get("x-forwarded-proto") || req.protocol;
  const backendUrl = getRequestOrigin(req);
  const osFrontendOrigin = `${proto}://${req.hostname}:${Number(process.env.OS_FRONTEND_PORT || 40000)}`;
  const loginUrl = `${proto}://${req.hostname}:${Number(process.env.LOGIN_FRONTEND_PORT || 49999)}/auth/login`;

  res.type("application/javascript").send(
    `window.__CRA_REPORTING_CONFIG__ = ${JSON.stringify({
      backendUrl,
      osFrontendOrigin,
      loginUrl
    })};`
  );
});

const distDir = path.join(__dirname, "dist");
app.use(express.static(distDir));

app.get("*", (req, res) => {
  res.sendFile(path.join(distDir, "index.html"));
});

app.listen(PORT, () => {
  console.log(`[cra-reporting-frontend] listening on ${PORT}`);
});
