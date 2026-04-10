window.Windows = (function () {
  const { apps } = window.AppRegistry;
  const { $, $$ } = window.UI;

  const host = $("#windowHost");
  const tasks = $("#tasks");

  // ===== Config =====
  const LOGIN_FRONTEND_PORT = (window.__getServicePort__ && window.__getServicePort__("login-frontend")) || 49999;
  const LOGIN_FRONTEND_ORIGIN = `${window.location.protocol}//${window.location.hostname}:${LOGIN_FRONTEND_PORT}`;
  // Use login FE API proxy to avoid hard-coding login backend host in multi-VM deployments.
  const SESSION_TICKET_URL = `${window.location.protocol}//${window.location.hostname}:${LOGIN_FRONTEND_PORT}/api/auth/session-ticket`;
  const SESSION_VALIDATE_URL = `${window.location.protocol}//${window.location.hostname}:${LOGIN_FRONTEND_PORT}/api/auth/validate`;

  function getFrameOrigin(iframe) {
    try {
      const src = iframe.getAttribute("src") || iframe.src || "";
      if (!src) return null;
      return new URL(src, window.location.href).origin;
    } catch (_) {
      return null;
    }
  }

  function canAcceptOrigin(origin) {
    if (!origin) return false;
    if (origin === window.location.origin) return true;
    if (origin === LOGIN_FRONTEND_ORIGIN) return true;

    const knownOrigins = new Set();
    Object.values(apps || {}).forEach((app) => {
      if (!app || !app.entry) return;
      try {
        knownOrigins.add(new URL(app.entry, window.location.href).origin);
      } catch (_) {}
    });
    return knownOrigins.has(origin);
  }

  function getAuthPayload() {
    const claims = window.__THEONE_AUTH || {};
    return {
      email: claims.email || localStorage.getItem("authEmail") || null,
      companyCode: claims.companyCode || localStorage.getItem("company_code") || null,
      accountType: claims.accountType || null,
      systemRole: claims.systemRole || null,
      displayRoleKey: claims.displayRoleKey || null,
      tenantRoleName: claims.tenantRoleName || null,
      role: claims.displayRoleKey || claims.systemRole || claims.accountType || null,
      roles: Array.isArray(claims.roles) ? claims.roles : [],
      sub: claims.sub || claims.id || null,
    };
  }

  function getBearerTokenHeader() {
    try {
      const token = String(localStorage.getItem("authToken") || "").trim();
      if (token) {
        return { Authorization: `Bearer ${token}` };
      }
    } catch (_) {
      // ignore storage errors
    }
    return {};
  }

  async function resolveValidatedAuthPayload() {
    const fallback = getAuthPayload();
    try {
      const response = await fetch(SESSION_VALIDATE_URL, {
        method: "GET",
        credentials: "include",
        headers: {
          ...getBearerTokenHeader(),
        },
      });
      if (!response.ok) {
        return fallback;
      }

      const data = await response.json().catch(() => null);
      const user = data && data.success ? data.user : null;
      if (!user || typeof user !== "object") {
        return fallback;
      }

      const merged = {
        ...fallback,
        email: user.email || fallback.email,
        companyCode: user.companyCode || fallback.companyCode,
        accountType: user.accountType || fallback.accountType,
        systemRole: user.systemRole || fallback.systemRole,
        displayRoleKey: user.displayRoleKey || fallback.displayRoleKey,
        tenantRoleName: user.tenantRoleName || fallback.tenantRoleName,
        role: user.displayRoleKey || user.systemRole || user.accountType || fallback.role,
        roles: Array.isArray(user.roles) ? user.roles : fallback.roles,
        sub: user.sub || user.id || fallback.sub,
      };

      // Keep shell context aligned with the currently valid cookie-backed identity.
      window.__THEONE_AUTH = user;
      try {
        if (merged.email) localStorage.setItem("authEmail", String(merged.email));
        if (merged.companyCode) localStorage.setItem("company_code", String(merged.companyCode).toUpperCase());
      } catch (_) {}

      return merged;
    } catch (_) {
      return fallback;
    }
  }

  async function issueSessionTicket(serviceKey) {
    const response = await fetch(SESSION_TICKET_URL, {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        ...getBearerTokenHeader(),
      },
      body: JSON.stringify({ serviceKey }),
    });

    if (!response.ok) {
      throw new Error(`Ticket issue failed: ${response.status}`);
    }
    const data = await response.json();
    if (!data?.success || !data?.ticket) {
      throw new Error("Ticket payload missing");
    }
    return String(data.ticket);
  }

  function postToIframe(iframe, message) {
    const targetOrigin = getFrameOrigin(iframe);
    if (!targetOrigin) return;
    try {
      iframe.contentWindow.postMessage(message, targetOrigin);
    } catch (_) {
      // best effort only
    }
  }

  async function refreshShellServices(reason) {
    try {
      if (window.ServiceManifest && typeof window.ServiceManifest.load === "function") {
        await window.ServiceManifest.load({ force: true });
      } else {
        window.AppRegistry?.rebuild?.();
        window.DesktopIcons?.render?.();
        window.StartMenu?.renderPinned?.();
        window.StartMenu?.renderRightLists?.();
      }

      window.dispatchEvent(
        new CustomEvent("theone:shell-services-refreshed", {
          detail: {
            reason: reason || "manual",
          },
        }),
      );
    } catch (error) {
      console.warn("shell service refresh failed:", error);
    }
  }

  const state = {
    z: 20,
    openMap: new Map(), // appId -> meta
    activeId: null,
    recent: window.StorageX.getJSON(window.StorageX.LS.RECENT, []),

    // global drag/resize session (避免每個 window 綁一堆 listeners)
    session: {
      mode: null, // "drag" | "resize" | null
      appId: null,
      el: null,
      // drag
      sx: 0,
      sy: 0,
      sl: 0,
      st: 0,
      // resize
      rsx: 0,
      rsy: 0,
      rw: 0,
      rh: 0,
    },
  };

  let manifestReadyPromise = null;

  async function ensureManifestReadyForOpen() {
    try {
      const source = (window.ServiceManifest && window.ServiceManifest.getSource)
        ? String(window.ServiceManifest.getSource() || "")
        : String(window.__SERVICE_LIST_SOURCE__ || "");

      if (source === "manifest") {
        return;
      }

      if (!manifestReadyPromise) {
        manifestReadyPromise = (async () => {
          if (window.__THEONE_AUTH_READY__ && typeof window.__THEONE_AUTH_READY__.then === "function") {
            await window.__THEONE_AUTH_READY__.catch(() => {});
          }
          if (window.ServiceManifest && typeof window.ServiceManifest.load === "function") {
            await window.ServiceManifest.load({ force: true }).catch(() => {});
          }
          window.AppRegistry?.rebuild?.();
          window.DesktopIcons?.render?.();
          window.StartMenu?.renderPinned?.();
          window.StartMenu?.renderRightLists?.();
        })().finally(() => {
          manifestReadyPromise = null;
        });
      }

      await manifestReadyPromise;
    } catch (_) {
      // Fall back to current registry if manifest refresh fails.
    }
  }

  function saveRecent() {
    window.StorageX.setJSON(window.StorageX.LS.RECENT, state.recent);
  }

  function getLoginFrontendBase() {
    const port = (window.__getServicePort__ && window.__getServicePort__('login-frontend')) || 49999;
    return `${window.location.protocol}//${window.location.hostname}:${port}`;
  }

  async function persistRecentToServer(appId) {
    try {
      await fetch(`${getLoginFrontendBase()}/api/os/user-prefs/recent`, {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ appId }),
      });
    } catch (_) {
      // best-effort; localStorage already saved
    }
  }

  async function loadRecentFromServer() {
    try {
      const res = await fetch(`${getLoginFrontendBase()}/api/os/user-prefs`, {
        method: 'GET',
        credentials: 'include',
      });
      if (!res.ok) return;
      const data = await res.json();
      const serverIds = data?.data?.recentAppIds;
      if (Array.isArray(serverIds) && serverIds.length > 0) {
        // Merge: server is authoritative, but keep any local entries not on server
        const local = state.recent;
        const merged = [...new Set([...serverIds, ...local])].slice(0, 8);
        state.recent = merged;
        saveRecent();
        window.StartMenu?.renderRightLists?.();
      }
    } catch (_) {
      // fallback to localStorage already loaded
    }
  }

  function pushRecent(appId) {
    state.recent = [appId, ...state.recent.filter((x) => x !== appId)].slice(0, 8);
    saveRecent();
    void persistRecentToServer(appId);
    if (window.StartMenu && typeof window.StartMenu.renderRightLists === "function") {
      window.StartMenu.renderRightLists();
    }
  }

  function focus(appId) {
    const meta = state.openMap.get(appId);
    if (!meta) return;

    state.activeId = appId;
    meta.el.style.zIndex = ++state.z;

    $$(".task").forEach((t) => t.classList.toggle("active", t.dataset.id === appId));
  }

  function syncOpenServiceAuth(targetAppId) {
    state.openMap.forEach((meta, appId) => {
      if (!meta || !meta.el) return;
      if (targetAppId && appId !== targetAppId) return;
      postAuthToIframe(meta.el, appId);
    });
  }

  function addTask(appId, title) {
    const t = document.createElement("div");
    t.className = "task";
    t.dataset.id = appId;
    t.innerHTML = `<span class="mini"></span>${title}`;
    t.addEventListener("click", () => {
      const meta = state.openMap.get(appId);
      if (!meta) return;
      if (meta.minimized) restore(appId);
      focus(appId);
    });
    tasks.appendChild(t);
  }

  function removeTask(appId) {
    const t = $(`.task[data-id="${appId}"]`);
    if (t) t.remove();
  }

  // ===== iframe auth bridging =====
  function postAuthToIframe(w, appId) {
    const iframe = w.querySelector("iframe.appFrame");
    if (!iframe) return;
    const appMeta = apps[appId] || {};
    const serviceKey = String(appMeta.serviceKey || "").trim().toLowerCase();
    const authMode = String(appMeta.authMode || (serviceKey ? "sso-session-ticket" : "none"))
      .trim()
      .toLowerCase();

    const send = async () => {
      try {
        const payload = await resolveValidatedAuthPayload();
        const nextPayload = { ...payload };

        if (authMode === "sso-session-ticket" && serviceKey) {
          const ticket = await issueSessionTicket(serviceKey);
          nextPayload.ticket = ticket;
        }

        postToIframe(iframe, {
          type: "theone:service",
          action: "auth",
          appId,
          payload: nextPayload,
        });
      } catch (e) {
        console.warn("postMessage auth failed:", e);
      }
    };

    // 1) 正常：等 iframe load（只綁一次，避免重覆綁定）
    if (!iframe.dataset.authLoadBound) {
      iframe.addEventListener("load", () => {
        void send();
      });
      iframe.dataset.authLoadBound = "1";
    }

    // 2) 保險：下一個 tick 再送一次（避免 miss load）
    setTimeout(() => void send(), 0);

    // 3) 額外保險：延遲再送幾次（等 React hydration 完成）
    setTimeout(() => void send(), 500);
    setTimeout(() => void send(), 1500);

    // Push current shell context on open so microservice can sync immediately.
    const pushShellContext = () => {
      try {
        const lang = document.documentElement.lang || localStorage.getItem("lang") || "zh-Hant";
        postToIframe(iframe, { type: "theone:lang", lang });
      } catch (_) {}
      try {
        const theme = document.documentElement.dataset.theme || document.body.dataset.theme || "light";
        postToIframe(iframe, { type: "theone:theme", theme });
      } catch (_) {}
    };
    // Send on load event (most reliable) + early timeout + hydration retries
    if (!iframe.dataset.ctxLoadBound) {
      iframe.addEventListener("load", pushShellContext);
      iframe.dataset.ctxLoadBound = "1";
    }
    setTimeout(pushShellContext, 50);
    setTimeout(pushShellContext, 600);
    setTimeout(pushShellContext, 2000);
  }

  // ===== Window actions =====
  async function open(appId) {
    await ensureManifestReadyForOpen();

    const app = apps[appId];
    if (!app) return;
    window.OsEventLog && window.OsEventLog.push('info', 'app-open',
      'Open: ' + appId + (app.kind ? ' [' + app.kind + ']' : '') + (app.authMode ? ' auth=' + app.authMode : ''), null);
    if (state.openMap.has(appId)) {
      restore(appId);
      focus(appId);
      syncOpenServiceAuth(appId);
      pushRecent(appId);
      return;
    }

    const w = document.createElement("div");
    w.className = "window";
    w.dataset.id = appId;
    w.style.zIndex = ++state.z;

    // cascade
    const offset = 26 + $$(".window", host).length * 18;
    w.style.left = 160 + offset + "px";
    w.style.top = 120 + offset + "px";

    w.innerHTML = `
      <div class="wTitlebar">
        <div class="wTitle">
          <button class="mobileBack" data-win="close" title="返回">
            <svg viewBox="0 0 24 24"><path d="M15.41 7.41 14 6l-6 6 6 6 1.41-1.41L10.83 12z"/></svg>
          </button>
          <span>${app.title}</span>
          <span class="badge">${app.badge || ""}</span>
        </div>
        <div class="wBtns">
          <div class="wBtn" data-win="min" title="最小化">—</div>
          <div class="wBtn" data-win="max" title="最大化">□</div>
          <div class="wBtn close" data-win="close" title="關閉">×</div>
        </div>
      </div>
      <div class="wBody">${app.content()}</div>
      <div class="resizeHandle" title="Resize"></div>
    `;

    host.appendChild(w);

    state.openMap.set(appId, { el: w, minimized: false, maximized: false });
    addTask(appId, app.title);

    bindWindowBehavior(w);
    focus(appId);
    pushRecent(appId);

    // ✅ Step 3: send auth context to iframe apps
    postAuthToIframe(w, appId);
  }

  function close(appId) {
    const meta = state.openMap.get(appId);
    if (!meta) return;
    meta.el.remove();
    state.openMap.delete(appId);
    removeTask(appId);

    const next = Array.from(state.openMap.keys()).pop();
    if (next) focus(next);
    else state.activeId = null;
  }

  function minimize(appId) {
    const meta = state.openMap.get(appId);
    if (!meta) return;
    meta.minimized = true;
    meta.el.classList.add("min");
    $$(".task").forEach((t) => {
      if (t.dataset.id === appId) t.classList.remove("active");
    });
    state.activeId = null;
  }

  function restore(appId) {
    const meta = state.openMap.get(appId);
    if (!meta) return;
    meta.minimized = false;
    meta.el.classList.remove("min");
  }

  function toggleMax(appId) {
    const meta = state.openMap.get(appId);
    if (!meta) return;
    meta.maximized = !meta.maximized;
    meta.el.classList.toggle("max", meta.maximized);
    focus(appId);
  }

  // ===== Behavior binding (per window, but global move/up) =====
  function bindWindowBehavior(w) {
    const appId = w.dataset.id;

    w.addEventListener("mousedown", () => focus(appId));

    // buttons (both desktop .wBtn and mobile .mobileBack)
    $$("[data-win]", w).forEach((btn) => {
      btn.addEventListener("click", () => {
        const act = btn.dataset.win;
        if (act === "min") minimize(appId);
        if (act === "max") toggleMax(appId);
        if (act === "close") close(appId);
      });
    });

    // drag start (desktop only)
    const bar = $(".wTitlebar", w);
    bar.addEventListener("mousedown", (e) => {
      if (window.innerWidth <= 600) return;
      const meta = state.openMap.get(appId);
      if (meta?.maximized) return;
      if (e.target.closest(".wBtns")) return;

      focus(appId);

      state.session.mode = "drag";
      state.session.appId = appId;
      state.session.el = w;

      state.session.sx = e.clientX;
      state.session.sy = e.clientY;
      state.session.sl = parseInt(w.style.left || "0", 10);
      state.session.st = parseInt(w.style.top || "0", 10);

      e.preventDefault();
    });

    // resize start
    const handle = $(".resizeHandle", w);
    handle.addEventListener("mousedown", (e) => {
      const meta = state.openMap.get(appId);
      if (meta?.maximized) return;

      focus(appId);

      state.session.mode = "resize";
      state.session.appId = appId;
      state.session.el = w;

      state.session.rsx = e.clientX;
      state.session.rsy = e.clientY;

      // Store initial size in CSS pixels (not viewport pixels)
      const z = getZoom();
      const rect = w.getBoundingClientRect();
      state.session.rw = rect.width / z;
      state.session.rh = rect.height / z;

      e.preventDefault();
      e.stopPropagation();
    });
  }

  // ===== One global mouse handlers =====
  function getZoom() {
    return parseFloat(document.documentElement.style.zoom) || 1;
  }

  window.addEventListener("mousemove", (e) => {
    const s = state.session;
    if (!s.mode || !s.el) return;
    const z = getZoom();

    if (s.mode === "drag") {
      const dx = (e.clientX - s.sx) / z;
      const dy = (e.clientY - s.sy) / z;
      s.el.style.left = Math.max(8, s.sl + dx) + "px";
      s.el.style.top = Math.max(8, s.st + dy) + "px";
      return;
    }

    if (s.mode === "resize") {
      const dx = (e.clientX - s.rsx) / z;
      const dy = (e.clientY - s.rsy) / z;

      const minW = parseInt(getComputedStyle(s.el).minWidth, 10) || 520;
      const minH = parseInt(getComputedStyle(s.el).minHeight, 10) || 320;

      s.el.style.width = Math.max(minW, s.rw + dx) + "px";
      s.el.style.height = Math.max(minH, s.rh + dy) + "px";
    }
  });

  window.addEventListener("mouseup", () => {
    state.session.mode = null;
    state.session.appId = null;
    state.session.el = null;
  });

  // ===== Service -> Shell message bus =====
  window.addEventListener("message", (event) => {
    if (!canAcceptOrigin(event.origin)) return;

    const msg = event.data;
    if (!msg || msg.type !== "theone:shell") return;

    // examples:
    // { type:"theone:shell", action:"toast", payload:{message:"..."} }
    // { type:"theone:shell", action:"recent:add", payload:{appId:"users"} }
    // { type:"theone:shell", action:"window:close", payload:{appId:"users"} }

    if (msg.action === "toast") {
      console.log("[toast]", msg.payload?.message || "");
    }

    if (msg.action === "recent:add") {
      if (msg.payload?.appId) pushRecent(msg.payload.appId);
    }

    if (msg.action === "window:close") {
      if (msg.payload?.appId) close(msg.payload.appId);
    }

    if (msg.action === "window:focus") {
      if (msg.payload?.appId) focus(msg.payload.appId);
    }

    if (msg.action === "manifest:refresh") {
      void refreshShellServices(msg.payload?.reason || "service-request");
    }

    if (msg.action === "auth:refresh" || msg.action === "auth:request") {
      syncOpenServiceAuth(msg.payload?.appId || null);
    }
  });

  // Shell-level broadcast: when OS language/theme changes, sync all opened service iframes.
  window.addEventListener("theone:lang", (e) => {
    const lang = e?.detail?.lang || document.documentElement.lang || "zh-Hant";
    $$(".appFrame", host).forEach((iframe) => {
      postToIframe(iframe, { type: "theone:lang", lang });
    });
  });

  window.addEventListener("theone:theme", (e) => {
    const theme =
      e?.detail?.theme ||
      document.documentElement.dataset.theme ||
      document.body.dataset.theme ||
      "light";
    $$(".appFrame", host).forEach((iframe) => {
      postToIframe(iframe, { type: "theone:theme", theme });
    });
  });

  return { open, close, minimize, restore, toggleMax, focus, state, loadRecentFromServer, syncOpenServiceAuth };
})();

// Load recent apps from server once auth is ready
window.addEventListener('theone:auth-ready', () => {
  window.Windows?.loadRecentFromServer?.();
  window.Windows?.syncOpenServiceAuth?.();
});
