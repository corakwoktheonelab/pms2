// app-registry.js
// Data-driven App Registry: reads window.ServiceList and generates apps + defaultOrder

window.AppRegistry = (function () {
  // --- builtin SVG fallback icons ---
  function iconSvg(type) {
    const m = {
      building: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 3h14a2 2 0 0 1 2 2v16H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm2 4v12h12V7H6Zm2 2h8v2H8V9Zm0 4h8v2H8v-2Z"/></svg>`,
      tiles: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16v4H4V6Zm0 6h10v6H4v-6Zm12 0h4v6h-4v-6Z"/></svg>`,
      user: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16 11a4 4 0 1 0-8 0 4 4 0 0 0 8 0Zm-4 6c-4.42 0-8 2-8 4v1h16v-1c0-2-3.58-4-8-4Z"/></svg>`,
      gear: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19.14 12.94c.04-.31.06-.63.06-.94s-.02-.63-.06-.94l2.03-1.58a.5.5 0 0 0 .12-.64l-1.92-3.32a.5.5 0 0 0-.6-.22l-2.39.96a7.1 7.1 0 0 0-1.63-.94l-.36-2.54A.5.5 0 0 0 13.9 1h-3.8a.5.5 0 0 0-.49.42l-.36 2.54c-.58.23-1.12.54-1.63.94l-2.39-.96a.5.5 0 0 0-.6.22L2.71 7.48a.5.5 0 0 0 .12.64l2.03 1.58c-.04.31-.06.63-.06.94s.02.63.06.94L2.83 14.5a.5.5 0 0 0-.12.64l1.92 3.32c.13.23.4.32.6.22l2.39-.96c.5.4 1.05.71 1.63.94l.36 2.54c.04.24.25.42.49.42h3.8c.24 0 .45-.18.49-.42l.36-2.54c.58-.23 1.12-.54 1.63-.94l2.39.96c.2.1.47.01.6-.22l1.92-3.32a.5.5 0 0 0-.12-.64l-2.03-1.56ZM12 15.5A3.5 3.5 0 1 1 12 8a3.5 3.5 0 0 1 0 7.5Z"/></svg>`,
      app: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5Zm2 1v12h12V6H6Z"/></svg>`,
    };
    return m[type] || m.tiles;
  }

  function normalizeEntry(entry) {
    if (!entry) return "";
    return resolveRuntimeUrl(entry);
  }

  function normalizeIconUrl(v) {
    if (!v) return "";
    return resolveRuntimeUrl(v);
  }

  function resolveRuntimeUrl(value) {
    let host;
    try { host = window.top.location.hostname; } catch (_) { host = window.location.hostname; }
    return String(value || "").trim().replace(/\{hostname\}/g, host);
  }

  function frameContent(entry) {
    const src = normalizeEntry(entry);
    return `<iframe class="appFrame" src="${src}" frameborder="0"></iframe>`;
  }

  // icon HTML: prefer iconUrl(img), else svg fallback
  function iconHtmlFromService(svc) {
    const iconUrl = normalizeIconUrl(svc.iconUrl || svc.icon_url);
    if (iconUrl) {
      const alt = (svc.nameEn || svc.nameZh || svc.id || "app").replace(/"/g, "");
      return `<img class="appIconImg" src="${iconUrl}" alt="${alt}" />`;
    }
    const iconType = svc.icon || "app";
    return iconSvg(iconType);
  }

  function serviceToApp(svc) {
    const id = svc.id;
    const title = svc.nameZh || svc.title || id;
    const badge = svc.badge || svc.nameEn || "";
    const entry = normalizeEntry(svc.entry);
    const serviceKey = String(svc.serviceKey || svc.service_key || "").trim().toLowerCase();
    const authMode = String(
      svc.authMode ||
      svc.auth_mode ||
      (serviceKey ? "sso-session-ticket" : "none"),
    ).trim().toLowerCase();

    return {
      title,
      badge,
      iconSub: badge || title,

      // ✅ key update: keep iconUrl on app object for desktop-icons.js
      iconUrl: normalizeIconUrl(svc.iconUrl || svc.icon_url),

      // keep "svg" as icon HTML (your UI already consumes this)
      svg: iconHtmlFromService(svc),

      entry,
      kind: svc.kind || "micro",
      serviceKey,
      authMode,

      content: function () {
        return frameContent(this.entry);
      },
    };
  }

  // ✅ external list (must be loaded before this file)
  const list = Array.isArray(window.ServiceList) ? window.ServiceList : null;

  // fallback list (if ServiceList missing, you still get a usable desktop)
  const fallbackList = [
    {
      id: "clients",
      nameZh: "客戶管理",
      nameEn: "Clients",
      badge: "Clients",
      icon: "building",
      entry: "services/clients/index.html",
      kind: "micro",
      iconUrl: "", // e.g. "services/customers/icon.png"
    },
    {
      id: "services",
      nameZh: "服務管理",
      nameEn: "Services",
      badge: "Services",
      icon: "tiles",
      entry: "services/services/index.html",
      kind: "micro",
      iconUrl: "",
    },
    {
      id: "users",
      nameZh: "使用者管理",
      nameEn: "Users",
      badge: "Users",
      icon: "user",
      entry: "services/users/index.html",
      kind: "micro",
      iconUrl: "",
    },
    {
      id: "settings",
      nameZh: "系統設定",
      nameEn: "Settings",
      badge: "Settings",
      icon: "gear",
      entry: "services/settings/index.html",
      kind: "micro",
      iconUrl: "",
    },
  ];

  const svcList = list || fallbackList;

  const apps = {};
  const defaultOrder = [];

  svcList.forEach((svc) => {
    if (!svc || !svc.id) return;
    apps[svc.id] = serviceToApp(svc);
    defaultOrder.push(svc.id);
  });

  return { apps, defaultOrder };
})();
