// js/app-registry.js
(function () {
  "use strict";

  // --- helpers ---
  const s = (v) => (v == null ? "" : String(v));
  const t = (key, fallback) => {
    const i18n = window.TheOneI18N;
    if (!key) return fallback || "";
    if (!i18n || typeof i18n.t !== "function") return fallback || "";
    const out = i18n.t(key);
    // if missing, many i18n libs return key itself
    if (!out || out === key) return fallback || "";
    return out;
  };

  function escapeHtml(value) {
    return s(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function escapeAttr(value) {
    return escapeHtml(value).replace(/`/g, "&#96;");
  }

  function getCurrentLang() {
    let stored = "";
    try {
      stored = localStorage.getItem("lang") || "";
    } catch (_) {}
    return s(stored || document.documentElement.lang || "zh-Hant").toLowerCase();
  }

  function localizedName(svc) {
    const lang = getCurrentLang();
    if (lang.startsWith("zh")) {
      return s(svc.nameZh || svc.nameEn || svc.title || svc.id);
    }
    return s(svc.nameEn || svc.nameZh || svc.title || svc.id);
  }

  function iconSvg(type) {
    const m = {
      building: `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20V5a2 2 0 0 1 2-2h6v17"/><path d="M14 20V9a2 2 0 0 1 2-2h4v13"/><path d="M8 7h2"/><path d="M8 11h2"/><path d="M8 15h2"/><path d="M16 11h2"/><path d="M16 15h2"/></svg>`,
      grid: `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6h7v7H4z"/><path d="M13 6h7v7h-7z"/><path d="M4 15h7v5H4z"/><path d="M13 15h7v5h-7z"/></svg>`,
      history: `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/></svg>`,
      key: `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4"/></svg>`,
      database: `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14c0 1.66 4.03 3 9 3s9-1.34 9-3V5"/><path d="M3 12c0 1.66 4.03 3 9 3s9-1.34 9-3"/></svg>`,
      folder: `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>`,
      chart: `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="M18.7 8l-5.1 5.2-2.8-2.7L7 14.3"/></svg>`,
      file: `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/></svg>`,
      form: `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M16 13H8"/><path d="M16 17H8"/><path d="M10 9H8"/></svg>`,
      lims: `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>`,
      report: `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M16 13H8"/><path d="M16 17H8"/></svg>`,
      users: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16 11a4 4 0 1 0-3.999-4A4 4 0 0 0 16 11Zm-8 0a4 4 0 1 0-4-4 4 4 0 0 0 4 4Zm0 2c-3.315 0-6 1.343-6 3v2h12v-2c0-1.657-2.685-3-6-3Zm8 0c-.346 0-.68.023-1 .063 1.802.693 3 1.937 3 2.937v2h6v-2c0-1.657-2.685-3-6-3Z"/></svg>`,
      settings: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19.14 12.94c.04-.31.06-.63.06-.94s-.02-.63-.06-.94l2.03-1.58a.5.5 0 0 0 .12-.64l-1.92-3.32a.5.5 0 0 0-.6-.22l-2.39.96c-.5-.4-1.05-.71-1.63-.94l-.36-2.54A.5.5 0 0 0 12 1h-4a.5.5 0 0 0-.49.42l-.36 2.54c-.58.23-1.12.54-1.63.94l-2.39-.96a.5.5 0 0 0-.6.22L.61 7.5a.5.5 0 0 0 .12.64l2.03 1.58c-.04.31-.06.63-.06.94s.02.63.06.94L.73 14.52a.5.5 0 0 0-.12.64l1.92 3.32c.13.23.4.32.6.22l2.39-.96c.5.4 1.05.71 1.63.94l.36 2.54c.04.24.25.42.49.42h4c.24 0 .45-.18.49-.42l.36-2.54c.58-.23 1.12-.54 1.63-.94l2.39.96c.2.1.47.01.6-.22l1.92-3.32a.5.5 0 0 0-.12-.64l-2.03-1.58ZM12 15.5A3.5 3.5 0 1 1 12 8a3.5 3.5 0 0 1 0 7.5Z"/></svg>`,
      app: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5Zm2 1v12h12V6H6Z"/></svg>`
    };
    return m[type] || m.app;
  }

  function iconHtml(svc) {
    const iconUrl = resolveRuntimeUrl(svc.iconUrl || svc.icon_url);
    if (iconUrl) {
      const alt = s(svc.id || "app").replace(/"/g, "");
      return `<img class="appIconImg" src="${iconUrl}" alt="${alt}" draggable="false" />`;
    }
    return iconSvg(s(svc.icon) || "app");
  }

  function resolveRuntimeUrl(value) {
    // Try top-level window hostname first (for nested iframes), fall back to current
    let host;
    try { host = window.top.location.hostname; } catch (_) { host = window.location.hostname; }
    return s(value).trim().replace(/\{hostname\}/g, host);
  }

  // Resolve {hostname} → actual browser hostname so services work across IPs
  function resolveEntry(entry) {
    return resolveRuntimeUrl(entry);
  }

  function iframeContent(entry) {
    return `<iframe class="appFrame" src="${resolveEntry(entry)}" frameborder="0"></iframe>`;
  }

  function mockFrameContent(app) {
    return `<iframe class="appFrame" srcdoc="${escapeAttr(buildMockServiceHtml(app))}" frameborder="0"></iframe>`;
  }

  function isMockServiceEntry(entry) {
    const value = s(entry).trim();
    if (!value) return false;
    if (/^https?:\/\//i.test(value)) return false;
    if (value.endsWith(".html")) return false;
    if (value.startsWith("/services/") || value.startsWith("services/")) return false;
    return true;
  }

  function getShellRole() {
    const payload = window.__THEONE_AUTH || {};
    const companyCode = String(payload.companyCode || localStorage.getItem("company_code") || "").toUpperCase();
    const accountType = String(payload.accountType || "").toLowerCase();
    const displayRoleKey = String(payload.displayRoleKey || "").toLowerCase();
    const systemRole = String(payload.systemRole || "").toLowerCase();
    const isCentralAdmin =
      companyCode === "ADMIN" &&
      (
        !accountType ||
        accountType === "central_admin" ||
        displayRoleKey === "system_admin" ||
        systemRole === "system_admin"
      );

    if (isCentralAdmin) return "central_admin";
    if (accountType) return accountType;
    return "tenant_user";
  }

  function serviceColor(value) {
    const colors = {
      red: "#CB295D",
      teal: "#388083",
      purple: "#8B5CF6",
      gray: "#6B7280",
      green: "#10B981",
      blue: "#3B82F6",
      orange: "#F59E0B",
      navy: "#3E4065",
    };
    return colors[s(value).trim().toLowerCase()] || "#3E4065";
  }

  function getMockData(serviceId, userRole, companyCode) {
    const normalizedRole = s(userRole).trim().toLowerCase();
    return {
      "tenant-registry": [
        { companyCode: "ECTEST", tenantName: "EC Test Lab", status: "active", createdAt: "2026-01-15", contactEmail: "admin@ectest.com" },
        { companyCode: "LAB-A", tenantName: "Laboratory A", status: "active", createdAt: "2026-01-10", contactEmail: "admin@laba.com" },
      ],
      "tenant-licenses": [
        { companyCode: "ECTEST", licenseType: "Enterprise", status: "active", expiresAt: "2026-12-31", maxUsers: "50" },
        { companyCode: "LAB-A", licenseType: "Professional", status: "active", expiresAt: "2026-06-30", maxUsers: "25" },
      ],
      "schema-migrations": [
        { companyCode: "ECTEST", version: "v2.1.0", status: "applied", appliedAt: "2026-01-20 14:30:00", duration: "45s" },
        { companyCode: "LAB-A", version: "v2.0.5", status: "applied", appliedAt: "2026-01-18 09:15:00", duration: "32s" },
      ],
      "projects": normalizedRole === "tenant_admin" ? [
        { projectId: "P-2026-001", name: "CRA Ready Package", status: "In Progress", createdAt: "2026-01-20", assignee: "user1@ectest.com" },
        { projectId: "P-2026-002", name: "EN 18031 Assessment", status: "Completed", createdAt: "2026-01-15", assignee: "user2@ectest.com" },
      ] : [],
      "my-projects": normalizedRole === "tenant_user" ? [
        { projectId: "P-2026-001", name: "CRA Ready Package", status: "In Progress", myRole: "Analyst", dueDate: "2026-02-15" },
        { projectId: "P-2026-003", name: "Security Assessment", status: "Review", myRole: "Lead", dueDate: "2026-02-28" },
      ] : [],
      "documents": normalizedRole === "tenant_user" ? [
        { documentId: "DOC-001", name: "Project Guidelines.pdf", type: "PDF", uploadedAt: "2026-01-25", size: "2.3 MB" },
        { documentId: "DOC-002", name: "Test Results.xlsx", type: "Excel", uploadedAt: "2026-01-26", size: "1.8 MB" },
      ] : [],
      "reports": normalizedRole === "tenant_admin" ? [
        { reportId: "RPT-001", name: "Monthly Summary", type: "Analytics", generatedAt: "2026-01-28", status: "Ready" },
        { reportId: "RPT-002", name: "User Activity", type: "Audit", generatedAt: "2026-01-27", status: "Ready" },
      ] : [],
      "tenant-registration-form": normalizedRole === "central_admin" ? [
        { companyCode: "ECTEST", organizationName: "EC Test Lab", contactEmail: "admin@ectest.com", licenseType: "Enterprise", status: "approved", submittedAt: "2026-01-15" },
        { companyCode: "LAB-A", organizationName: "Laboratory A", contactEmail: "admin@laba.com", licenseType: "Professional", status: "pending", submittedAt: "2026-01-20" },
      ] : [],
      "login-history": [],
      "system-settings": [],
    }[serviceId] || [];
  }

  function buildMockServiceHtml(app) {
    const role = getShellRole();
    const companyCode = String((window.__THEONE_AUTH && window.__THEONE_AUTH.companyCode) || localStorage.getItem("company_code") || "").toUpperCase();
    const colorVar = serviceColor(app.color);
    const badgeText = role === "central_admin" ? "Central Admin" : role === "tenant_admin" ? "Tenant Admin" : "Tenant User";
    const mockData = getMockData(app.id, role, companyCode);

    let serviceContent = `<div class="card"><div class="muted">This service is available in the OS desktop catalog and follows the same generated preview pattern used by the legacy dashboard for API-backed tools.</div></div>`;

    if (mockData.length > 0) {
      const headers = Object.keys(mockData[0]);
      const headerRow = headers.map((header) => `<th>${escapeHtml(header.charAt(0).toUpperCase() + header.slice(1).replace(/([A-Z])/g, " $1"))}</th>`).join("");
      const rows = mockData.map((item) => (
        `<tr>${headers.map((header) => `<td>${escapeHtml(item[header] == null ? "N/A" : String(item[header]))}</td>`).join("")}</tr>`
      )).join("");
      serviceContent += `
        <div class="card">
          <div style="font-weight:900;margin-bottom:10px">${escapeHtml(app.title)} Data</div>
          <table>
            <thead><tr>${headerRow}</tr></thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
      `;
    }

    serviceContent += `
      <div class="card">
        <button class="btn" onclick="alert('Export to CSV')">Export Data</button>
        <div style="height:12px"></div>
        <div class="muted">Tip: Use filters and search to find specific records. Click Export to download data as CSV.</div>
      </div>
    `;

    return `<!doctype html>
<html><head><meta charset="utf-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<style>
:root{--stroke:rgba(62,64,101,.12);--muted:rgba(29,35,48,.65);}
*{box-sizing:border-box}
body{margin:0;font-family:system-ui,-apple-system,"Segoe UI",Arial,"Noto Sans TC";background:#fff;}
.header{padding:14px 16px;border-bottom:1px solid var(--stroke);display:flex;justify-content:space-between;align-items:center;}
.h1{font-weight:900;font-size:16px}
.badge{padding:6px 10px;border-radius:999px;border:1px solid rgba(62,64,101,.14);background:rgba(62,64,101,.06);font-weight:800}
.main{padding:16px}
.card{border:1px solid var(--stroke);border-radius:14px;padding:14px;background:rgba(255,255,255,.9);margin-bottom:12px}
.btn{padding:10px 12px;border-radius:12px;border:1px solid rgba(62,64,101,.14);background:${colorVar};color:#fff;font-weight:900;cursor:pointer}
.muted{color:var(--muted);font-size:12px;line-height:1.4}
table{width:100%;border-collapse:separate;border-spacing:0;margin-top:10px}
th,td{padding:10px;border-bottom:1px solid var(--stroke);text-align:left;font-size:13px}
th{font-size:12px;color:var(--muted);font-weight:900}
</style></head>
<body>
  <div class="header">
    <div class="h1">${escapeHtml(app.title)}</div>
    <div class="badge">${escapeHtml(badgeText)}</div>
  </div>
  <div class="main">${serviceContent}</div>
</body></html>`;
  }

  function canAccessService(svc) {
    if (!svc) return false;

    const payload = window.__THEONE_AUTH || {};
    const companyCode = String(payload.companyCode || localStorage.getItem("company_code") || "").toUpperCase();
    const accountType = String(payload.accountType || "").toLowerCase();
    const displayRoleKey = String(payload.displayRoleKey || "").toLowerCase();
    const systemRole = String(payload.systemRole || "").toLowerCase();
    const isCentralAdmin =
      companyCode === "ADMIN" &&
      (
        !accountType ||
        accountType === "central_admin" ||
        displayRoleKey === "system_admin" ||
        systemRole === "system_admin"
      );
    const effectiveAccountType = isCentralAdmin ? "central_admin" : accountType;

    if (svc.requiresCentralAdmin) {
      if (!isCentralAdmin) {
        return false;
      }
    }

    const allowedAccountTypes = Array.isArray(svc.allowedAccountTypes)
      ? svc.allowedAccountTypes.map((x) => String(x || "").toLowerCase()).filter(Boolean)
      : [];
    const allowedDisplayRoleKeys = Array.isArray(svc.allowedDisplayRoleKeys)
      ? svc.allowedDisplayRoleKeys.map((x) => String(x || "").toLowerCase()).filter(Boolean)
      : [];

    if (allowedAccountTypes.length > 0) {
      if (!effectiveAccountType) return false;
      if (!allowedAccountTypes.includes(effectiveAccountType)) return false;
    }

    if (allowedDisplayRoleKeys.length > 0) {
      if (!displayRoleKey) return false;
      if (!allowedDisplayRoleKeys.includes(displayRoleKey)) return false;
    }

    return true;
  }

  // ✅ keep stable object reference (so other modules won't hold stale refs)
  const reg = (window.AppRegistry && typeof window.AppRegistry === "object") ? window.AppRegistry : {};
  reg.apps = reg.apps || {};
  reg.defaultOrder = reg.defaultOrder || [];

  function rebuild() {
    reg.defaultOrder.length = 0;
    Object.keys(reg.apps).forEach(k => delete reg.apps[k]);

    const list = Array.isArray(window.ServiceList) ? window.ServiceList : [];
    list.forEach(svc => {
      if (!svc || !svc.id) return;
      if (!canAccessService(svc)) return;

      const id = s(svc.id);
      const titleKey = s(svc.labelKey || svc.titleKey);
      const captionKey = s(svc.captionKey || svc.subKey);

      const fallbackTitle = localizedName(svc);
      const fallbackCaption = s(svc.badge || localizedName(svc) || "");

      reg.apps[id] = {
        id,
        entry: s(svc.entry),
        kind: s(svc.kind) || "micro",
        serviceKey: s(svc.serviceKey || ""),
        authMode: s(svc.authMode || svc.auth_mode || (svc.serviceKey ? "sso-session-ticket" : "none")),
        searchKeywords: Array.isArray(svc.searchKeywords) ? svc.searchKeywords.slice() : [],
        color: s(svc.color || ""),
        nameEn: s(svc.nameEn || ""),
        nameZh: s(svc.nameZh || ""),

        titleKey,
        captionKey,

        title: t(titleKey, fallbackTitle),
        badge: t(captionKey, fallbackCaption),

        iconUrl: resolveRuntimeUrl(svc.iconUrl || svc.icon_url),
        svg: iconHtml(svc),

        content() {
          return isMockServiceEntry(this.entry) ? mockFrameContent(this) : iframeContent(this.entry);
        }
      };

      reg.defaultOrder.push(id);
    });
    window.OsEventLog && window.OsEventLog.push('info', 'registry',
      'AppRegistry rebuilt — ' + reg.defaultOrder.length + ' apps (source: ' + (window.__SERVICE_LIST_SOURCE__ || 'unknown') + ')', null);
  }

  // ✅ (re)attach methods every time, in case some script wiped them
  reg.rebuild = rebuild;

  reg.getTitle = function (id) {
    const app = reg.apps[id];
    if (!app) return id;
    return app.titleKey ? t(app.titleKey, app.title || id) : (app.title || id);
  };

  reg.getBadge = function (id) {
    const app = reg.apps[id];
    if (!app) return "";
    return app.captionKey ? t(app.captionKey, app.badge || "") : (app.badge || "");
  };

  // ✅ publish
  window.AppRegistry = reg;

  // initial build
  rebuild();
  // safety rebuild if ServiceList loads slightly later
  if (!Array.isArray(window.ServiceList) || window.ServiceList.length === 0) {
    setTimeout(rebuild, 0);
    setTimeout(rebuild, 50);
    setTimeout(rebuild, 200);
  }

  // rebuild when language changes
  window.addEventListener("theone:lang", () => rebuild());
  window.addEventListener("theone:auth-ready", () => rebuild());
  if (window.__THEONE_AUTH_READY__ && typeof window.__THEONE_AUTH_READY__.then === "function") {
    window.__THEONE_AUTH_READY__.then(() => rebuild()).catch(() => rebuild());
  }
})();
