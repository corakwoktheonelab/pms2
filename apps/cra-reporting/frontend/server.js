const express = require("express");
const { createProxyMiddleware } = require("http-proxy-middleware");
const path = require("path");
const { URL } = require("url");
const frontendPackage = require("./package.json");

const app = express();
const PORT = Number(process.env.PORT || 41005);

function getRequestOrigin(req) {
  return `${req.protocol}://${req.get("host")}`;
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
  const backendUrl = getRequestOrigin(req);
  const osFrontendOrigin = `${req.protocol}://${req.hostname}:${Number(process.env.OS_FRONTEND_PORT || 40000)}`;
  const loginUrl = `${req.protocol}://${req.hostname}:${Number(process.env.LOGIN_FRONTEND_PORT || 49999)}/auth/login`;
  const serviceVersion = String(process.env.CRA_APP_VERSION || frontendPackage.version || "").trim();
  const workspaceDataMode = String(process.env.CRA_WORKSPACE_DATA_MODE || "live").trim().toLowerCase() === "demo"
    ? "demo"
    : "live";

  res.type("application/javascript").send(
    `window.__CRA_REPORTING_CONFIG__ = ${JSON.stringify({
      backendUrl,
      osFrontendOrigin,
      loginUrl,
      serviceVersion,
      workspaceDataMode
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
