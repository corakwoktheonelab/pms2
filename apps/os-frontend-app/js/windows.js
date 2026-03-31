window.Windows = (function () {
  const { apps } = window.AppRegistry;
  const { $, $$ } = window.UI;

  const host = $("#windowHost");
  const tasks = $("#tasks");

  // ===== Config =====
  // 之後你拆 domain 時可以改成 allowlist，例如 ["https://admin.theonelims.com"]
  const ALLOWED_ORIGINS = ["*"]; // demo 用 "*"
  const GENERIC_SERVICE_TICKET_KEY = "theone_auth_ticket_v1";
  const SERVICE_TICKET_PREFIX = "theone_service_ticket_v1:";
  const serviceTicketInflight = new Map();

  // Auth context (你可以按需要擴充)
  function getBrowserHost() {
    try {
      return window.top.location.hostname || window.location.hostname || "localhost";
    } catch (_) {
      return window.location.hostname || "localhost";
    }
  }

  function getLoginBackendBaseUrl() {
    var configuredPort = null;
    try {
      configuredPort =
        (window.__getServicePort__ && window.__getServicePort__("login-backend")) ||
        localStorage.getItem("theone_login_backend_port_v1");
    } catch (_) {
      configuredPort = null;
    }

    var portText = String(configuredPort == null ? "" : configuredPort).trim();
    if (!/^\d+$/.test(portText)) return null;
    return window.location.protocol + "//" + getBrowserHost() + ":" + portText;
  }

  function normalizeServiceKey(value) {
    var normalized = String(value == null ? "" : value).trim().toLowerCase();
    return normalized || null;
  }

  function normalizeAuthMode(value) {
    var normalized = String(value == null ? "" : value).trim().toLowerCase();
    return normalized || null;
  }

  function decodeJwtPayload(token) {
    if (!token) return {};
    try {
      const parts = String(token).split(".");
      if (parts.length < 2) return {};
      const b64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
      const pad = b64.length % 4 === 0 ? "" : "=".repeat(4 - (b64.length % 4));
      return JSON.parse(atob(b64 + pad)) || {};
    } catch (_) {
      return {};
    }
  }

  function getAuthPayload() {
    const token = localStorage.getItem("authToken") || localStorage.getItem("access_token") || null;
    const claims = decodeJwtPayload(token);
    return {
      token,
      email: claims.email || localStorage.getItem("authEmail") || null,
      companyCode: claims.companyCode || localStorage.getItem("company_code") || null,
      accountType: claims.accountType || null,
      systemRole: claims.systemRole || null,
      role: localStorage.getItem("role") || claims.systemRole || claims.accountType || null,
    };
  }

  async function requestServiceTicket(serviceKey, token) {
    var normalizedServiceKey = normalizeServiceKey(serviceKey);
    var normalizedToken = String(token || "").trim();
    var backendBaseUrl = getLoginBackendBaseUrl();

    if (!normalizedServiceKey || !normalizedToken || !backendBaseUrl) {
      return null;
    }

    var response = await fetch(backendBaseUrl + "/api/auth/issue-ticket", {
      method: "POST",
      headers: {
        "Authorization": "Bearer " + normalizedToken,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        serviceKey: normalizedServiceKey
      })
    });

    if (!response.ok) {
      throw new Error("Service ticket request failed with status " + response.status);
    }

    return response.json();
  }

  async function buildServiceAuthPayload(options) {
    var payload = getAuthPayload();
    var serviceKey = normalizeServiceKey(options && options.serviceKey);
    var authMode = normalizeAuthMode(options && options.authMode);
    var nextPayload = Object.assign({}, payload, {
      serviceKey: serviceKey,
      authMode: authMode
    });

    if (authMode === "sso-session-ticket" && serviceKey) {
      try {
        var ticketResponse = await requestServiceTicket(serviceKey, payload.token);
        var ticket = String(ticketResponse && ticketResponse.ticket || "").trim();
        if (ticket) {
          nextPayload.ticket = ticket;
          nextPayload.ticketExpiresInSeconds = Number(ticketResponse.expiresInSeconds || 0) || null;
        }
      } catch (error) {
        console.warn("issue service ticket failed:", error);
      }
    }

    return nextPayload;
  }

  function canAcceptOrigin(origin) {
    if (ALLOWED_ORIGINS.includes("*")) return true;
    return ALLOWED_ORIGINS.includes(origin);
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

  function saveRecent() {
    window.StorageX.setJSON(window.StorageX.LS.RECENT, state.recent);
  }

  function pushRecent(appId) {
    state.recent = [appId, ...state.recent.filter((x) => x !== appId)].slice(0, 8);
    saveRecent();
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

  function findAppIdByIframeSource(sourceWin) {
    if (!sourceWin) return null;

    for (const [appId, meta] of state.openMap.entries()) {
      const iframe = meta?.el?.querySelector?.("iframe.appFrame");
      if (!iframe) continue;
      try {
        if (iframe.contentWindow === sourceWin) return appId;
      } catch (_) {
        // Ignore cross-origin access issues and continue scanning.
      }
    }

    return null;
  }

  async function replyAuthToSource(sourceWin, appId, requestPayload) {
    if (!sourceWin) return;

    const meta = appId ? state.openMap.get(appId) : null;
    const payload = await buildServiceAuthPayload({
      authMode: requestPayload?.authMode || meta?.app?.authMode || null,
      serviceKey: requestPayload?.serviceKey || meta?.app?.serviceKey || appId || null,
    });
    const msg = { type: "theone:service", action: "auth", payload, appId: appId || null };

    try {
      sourceWin.postMessage(msg, "*");
    } catch (e) {
      console.warn("postMessage auth reply failed:", e);
    }
  }

  // ===== iframe auth bridging =====
  function postAuthToIframe(w, appId, app) {
    const iframe = w.querySelector("iframe.appFrame");
    if (!iframe) return;
    const payloadPromise = buildAuthPayload(appId);

    const send = async () => {
      try {
        const payload = await buildServiceAuthPayload({
          authMode: app?.authMode || null,
          serviceKey: app?.serviceKey || appId || null,
        });
        const msg = { type: "theone:service", action: "auth", payload, appId };
        iframe.contentWindow.postMessage(msg, "*");
      } catch (e) {
        console.warn("postMessage auth failed:", e);
      }
    };

    // 1) 正常：等 iframe load
    iframe.addEventListener("load", () => {
      void send();
    });

    // 2) 保險：下一個 tick 再送一次（避免 miss load）
    setTimeout(() => {
      void send();
    }, 0);

    // 3) 額外保險：延遲再送幾次（等 React hydration 完成）
    setTimeout(() => {
      void send();
    }, 500);
    setTimeout(() => {
      void send();
    }, 1500);

    // Push current shell context on open so microservice can sync immediately.
    setTimeout(() => {
      try {
        const lang = document.documentElement.lang || localStorage.getItem("lang") || "zh-Hant";
        iframe.contentWindow.postMessage({ type: "theone:lang", lang }, "*");
      } catch (_) {}
      try {
        const theme = document.documentElement.dataset.theme || document.body.dataset.theme || "light";
        iframe.contentWindow.postMessage({ type: "theone:theme", theme }, "*");
      } catch (_) {}
    }, 50);
  }

  // ===== Window actions =====
  function open(appId) {
    const app = apps[appId];
    if (!app) return;

    // already open
    if (state.openMap.has(appId)) {
      restore(appId);
      focus(appId);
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

    // ✅ Inject auth params (companyCode) into iframe src URL
    const iframe = w.querySelector("iframe.appFrame");
    if (iframe && app.kind === "micro") {
      const authPayload = getBaseAuthPayload();
      if (authPayload.companyCode) {
        try {
          const url = new URL(iframe.src, window.location.origin);
          url.searchParams.set("companyCode", authPayload.companyCode);
          iframe.src = url.toString();
        } catch (e) {
          console.warn("Failed to inject companyCode into iframe URL:", e);
        }
      }
    }

    state.openMap.set(appId, { el: w, minimized: false, maximized: false, app });
    addTask(appId, app.title);

    bindWindowBehavior(w);
    focus(appId);
    pushRecent(appId);

    // ✅ Step 3: send auth context to iframe apps
    postAuthToIframe(w, appId, app);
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

    // buttons
    $$(".wBtn", w).forEach((btn) => {
      btn.addEventListener("click", () => {
        const act = btn.dataset.win;
        if (act === "min") minimize(appId);
        if (act === "max") toggleMax(appId);
        if (act === "close") close(appId);
      });
    });

    // drag start
    const bar = $(".wTitlebar", w);
    bar.addEventListener("mousedown", (e) => {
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

      const rect = w.getBoundingClientRect();
      state.session.rw = rect.width;
      state.session.rh = rect.height;

      e.preventDefault();
      e.stopPropagation();
    });
  }

  // ===== One global mouse handlers =====
  window.addEventListener("mousemove", (e) => {
    const s = state.session;
    if (!s.mode || !s.el) return;

    if (s.mode === "drag") {
      const dx = e.clientX - s.sx;
      const dy = e.clientY - s.sy;
      s.el.style.left = Math.max(8, s.sl + dx) + "px";
      s.el.style.top = Math.max(8, s.st + dy) + "px";
      return;
    }

    if (s.mode === "resize") {
      const dx = e.clientX - s.rsx;
      const dy = e.clientY - s.rsy;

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

    if (msg.action === "auth:request") {
      const requestedAppId = msg.payload?.appId || findAppIdByIframeSource(event.source);
      void replyAuthToSource(event.source, requestedAppId, msg.payload || {});
    }

    if (msg.action === "recent:add") {
      if (msg.payload?.appId) pushRecent(msg.payload.appId);
    }

    if (msg.action === "window:close") {
      const requestedId = msg.payload?.appId;
      const resolvedId = requestedId || findAppIdByIframeSource(event.source);
      if (resolvedId) close(resolvedId);
    }

    if (msg.action === "window:focus") {
      const requestedId = msg.payload?.appId;
      const resolvedId = requestedId || findAppIdByIframeSource(event.source);
      if (resolvedId) focus(resolvedId);
    }
  });

  // Shell-level broadcast: when OS language/theme changes, sync all opened service iframes.
  window.addEventListener("theone:lang", (e) => {
    const lang = e?.detail?.lang || document.documentElement.lang || "zh-Hant";
    $$(".appFrame", host).forEach((iframe) => {
      try {
        iframe.contentWindow.postMessage({ type: "theone:lang", lang }, "*");
      } catch (_) {}
    });
  });

  window.addEventListener("theone:theme", (e) => {
    const theme =
      e?.detail?.theme ||
      document.documentElement.dataset.theme ||
      document.body.dataset.theme ||
      "light";
    $$(".appFrame", host).forEach((iframe) => {
      try {
        iframe.contentWindow.postMessage({ type: "theone:theme", theme }, "*");
      } catch (_) {}
    });
  });

  return { open, close, minimize, restore, toggleMax, focus, state };
})();
