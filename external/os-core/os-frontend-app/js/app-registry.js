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

  function iconSvg(type) {
    const m = {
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

  function canAccessService(svc) {
    if (!svc) return false;

    const payload = window.__THEONE_AUTH || {};
    const companyCode = String(payload.companyCode || localStorage.getItem("company_code") || "").toUpperCase();
    const accountType = String(payload.accountType || "").toLowerCase();
    const displayRoleKey = String(payload.displayRoleKey || "").toLowerCase();

    if (svc.requiresCentralAdmin) {
      if (!(companyCode === "ADMIN" && (!accountType || accountType === "central_admin"))) {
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
      if (!accountType) return false;
      if (!allowedAccountTypes.includes(accountType)) return false;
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

      const fallbackTitle = s(svc.nameEn || svc.nameZh || svc.title || id);
      const fallbackCaption = s(svc.badge || svc.nameEn || "");

      reg.apps[id] = {
        id,
        entry: s(svc.entry),
        kind: s(svc.kind) || "micro",
        serviceKey: s(svc.serviceKey || ""),
        authMode: s(svc.authMode || svc.auth_mode || (svc.serviceKey ? "sso-session-ticket" : "none")),
        searchKeywords: Array.isArray(svc.searchKeywords) ? svc.searchKeywords.slice() : [],

        titleKey,
        captionKey,

        title: t(titleKey, fallbackTitle),
        badge: t(captionKey, fallbackCaption),

        iconUrl: resolveRuntimeUrl(svc.iconUrl || svc.icon_url),
        svg: iconHtml(svc),

        content() { return iframeContent(this.entry); }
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
