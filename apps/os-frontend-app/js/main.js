(function(){
  function getRoleContext() {
    const claims = window.__THEONE_AUTH || {};
    return {
      companyCode: String(claims.companyCode || localStorage.getItem("company_code") || "").toUpperCase(),
      accountType: String(claims.accountType || "").toLowerCase(),
      displayRoleKey: String(claims.displayRoleKey || "").toLowerCase(),
      tenantRoleName: String(claims.tenantRoleName || "").trim(),
    };
  }

  function fallbackRoleKey(context) {
    if (context.companyCode === "ADMIN") return "system_admin";
    if (context.accountType === "tenant_admin") return "tenant_admin";
    return "tenant_user";
  }

  function resolveRoleLabel(context) {
    const i18n = window.TheOneI18N;
    const t = (key, vars, fallback) => {
      if (!i18n || typeof i18n.t !== "function") return fallback || key;
      const out = i18n.t(key, vars);
      return out && out !== key ? out : (fallback || key);
    };

    const roleKey = context.displayRoleKey || fallbackRoleKey(context);
    const companyCode = context.companyCode || "";

    switch (roleKey) {
      case "system_admin":
        return t("user.role.systemAdmin", null, "Role: System Administrator");
      case "tenant_admin":
        return t("user.role.tenantAdmin", { company: companyCode }, `Role: ${companyCode} Administrator`);
      case "lab_manager":
        return t("user.role.labManager", null, "Role: Laboratory Manager");
      case "analyst":
        return t("user.role.analyst", null, "Role: Analyst");
      case "custom_role":
        if (context.tenantRoleName) {
          return t("user.role.custom", { role: context.tenantRoleName }, `Role: ${context.tenantRoleName}`);
        }
        return t("user.role.tenantUser", null, "Role: Tenant User");
      case "tenant_user":
      default:
        return t("user.role.tenantUser", null, "Role: Tenant User");
    }
  }

  function renderRoleChip() {
    const roleChip = document.getElementById("roleChip");
    if (!roleChip) return;
    const context = getRoleContext();
    roleChip.textContent = resolveRoleLabel(context);
  }

  // ── Register virtual "settings" app in AppRegistry ────────────────────────
  // Must survive AppRegistry.rebuild() which wipes all apps from ServiceList.
  // We wrap rebuild() so the builtin settings entry is re-injected every time.
  (function registerSettingsApp() {
    const reg = window.AppRegistry;
    if (!reg) return;

    function injectSettings() {
      const i18n = window.TheOneI18N;
      const t = (key, fb) => {
        if (!i18n || typeof i18n.t !== "function") return fb;
        const o = i18n.t(key); return (o && o !== key) ? o : fb;
      };
      reg.apps["settings"] = {
        id: "settings",
        entry: "",
        kind: "builtin",
        serviceKey: "",
        authMode: "none",
        searchKeywords: ["settings", "設定", "個人化", "系統設定"],
        titleKey: "nav.settings",
        captionKey: "",
        title: t("nav.settings", "系統設定"),
        badge: "Settings",
        iconUrl: "",
        svg: '<svg viewBox="0 0 24 24" fill="currentColor" width="22" height="22"><path d="M19.14 12.94c.04-.31.06-.63.06-.94s-.02-.63-.06-.94l2.03-1.58a.5.5 0 0 0 .12-.64l-1.92-3.32a.5.5 0 0 0-.6-.22l-2.39.96c-.5-.4-1.05-.71-1.63-.94l-.36-2.54A.5.5 0 0 0 12 1h-4a.5.5 0 0 0-.49.42l-.36 2.54c-.58.23-1.12.54-1.63.94l-2.39-.96a.5.5 0 0 0-.6.22L.61 7.5a.5.5 0 0 0 .12.64l2.03 1.58c-.04.31-.06.63-.06.94s.02.63.06.94L.73 14.52a.5.5 0 0 0-.12.64l1.92 3.32c.13.23.4.32.6.22l2.39-.96c.5.4 1.05.71 1.63.94l.36 2.54c.04.24.25.42.49.42h4c.24 0 .45-.18.49-.42l.36-2.54c.58-.23 1.12-.54 1.63-.94l2.39.96c.2.1.47.01.6-.22l1.92-3.32a.5.5 0 0 0-.12-.64l-2.03-1.58ZM12 15.5A3.5 3.5 0 1 1 12 8a3.5 3.5 0 0 1 0 7.5Z"/></svg>',
        content() { return '<div id="settingsRoot"></div>'; }
      };
    }

    // Inject now
    injectSettings();

    // Wrap rebuild() so settings survives every re-build from ServiceManifest
    const origRebuild = reg.rebuild;
    if (typeof origRebuild === "function") {
      reg.rebuild = function () {
        origRebuild.apply(this, arguments);
        injectSettings();
      };
    }
  })();

  // init theme
  var _initTheme = window.StorageX.getTheme();
  document.body.dataset.theme = _initTheme;
  document.documentElement.dataset.theme = _initTheme;

  // render desktop icons
  window.DesktopIcons.render();

  // init start menu
  window.StartMenu.init();

  // init context menu
  window.ContextMenu.init();

  // init clock
  window.Clock.init();

  // init wallpaper (boot apply already ran, just wire DOM)
  window.Wallpaper && window.Wallpaper.init();

  // ── Hook: render Settings app after its window is created ──────────────
  // MutationObserver watches for the settings window's wBody to appear
  (function hookSettingsRender() {
    const host = document.getElementById("windowHost");
    if (!host) return;
    const observer = new MutationObserver(function(mutations) {
      mutations.forEach(function(m) {
        m.addedNodes.forEach(function(node) {
          if (node.nodeType !== 1) return;
          if (node.dataset && node.dataset.id === "settings") {
            const root = node.querySelector("#settingsRoot");
            if (root && window.SettingsApp) {
              window.SettingsApp.render(root);
            }
          }
        });
      });
    });
    observer.observe(host, { childList: true });
  })();

  function buildSearchMap() {
    const reg = window.AppRegistry;
    const ids = reg && reg.defaultOrder ? reg.defaultOrder : [];
    return ids.map((id) => {
      const app = reg.apps[id];
      if (!app) return null;
      const keywords = new Set();
      [
        id,
        app.serviceKey,
        app.title,
        app.badge,
        app.nameZh,
        app.nameEn,
      ].forEach((v) => {
        const s = String(v || "").trim().toLowerCase();
        if (s) keywords.add(s);
      });
      if (Array.isArray(app.searchKeywords)) {
        app.searchKeywords.forEach((v) => {
          const s = String(v || "").trim().toLowerCase();
          if (s) keywords.add(s);
        });
      }
      // Also include i18n title
      const i18nTitle = reg.getTitle ? reg.getTitle(id) : null;
      if (i18nTitle) keywords.add(i18nTitle.toLowerCase());
      const i18nBadge = reg.getBadge ? reg.getBadge(id) : null;
      if (i18nBadge) keywords.add(i18nBadge.toLowerCase());

      return { id, app, k: Array.from(keywords) };
    }).filter(Boolean);
  }

  // ── Spotlight-style live search ───────────────────────────
  (function initGlobalSearch() {
    const input = document.getElementById("globalSearch");
    if (!input) return;
    const searchBox = input.closest(".search");
    if (!searchBox) return;

    // Create dropdown container
    const dropdown = document.createElement("div");
    dropdown.className = "searchDropdown hidden";
    searchBox.appendChild(dropdown);

    let activeIdx = -1;

    function iconHtml(app) {
      const url = (app.iconUrl || app.icon_url || "").replace(/\{hostname\}/g, location.hostname);
      if (url) return `<img src="${url}" alt="" draggable="false">`;
      if (app.svg) return app.svg;
      return `<span class="fallback">${(app.nameEn || app.id || "?").charAt(0).toUpperCase()}</span>`;
    }

    function t(key, fallback) {
      return (window.TheOneI18N && window.TheOneI18N.t) ? window.TheOneI18N.t(key, fallback) : fallback;
    }

    function renderResults(query) {
      const q = query.trim().toLowerCase();
      dropdown.innerHTML = "";
      activeIdx = -1;

      if (!q) {
        dropdown.classList.add("hidden");
        return;
      }

      const map = buildSearchMap();
      const hits = map.filter((item) =>
        item.k.some((k) => k.includes(q))
      );

      if (!hits.length) {
        dropdown.classList.remove("hidden");
        dropdown.innerHTML = `<div class="searchEmpty">${t("ui.search.noResults", "找不到相符的應用程式")}</div>`;
        return;
      }

      dropdown.classList.remove("hidden");
      hits.forEach((hit, idx) => {
        const reg = window.AppRegistry;
        const title = (reg && reg.getTitle ? reg.getTitle(hit.id) : null) || hit.app.title || hit.id;
        const badge = (reg && reg.getBadge ? reg.getBadge(hit.id) : null) || hit.app.badge || "";

        const btn = document.createElement("button");
        btn.className = "searchHit";
        btn.dataset.idx = idx;
        btn.innerHTML =
          `<div class="searchHitIcon">${iconHtml(hit.app)}</div>` +
          `<div class="searchHitMeta">` +
            `<div class="searchHitTitle">${title}</div>` +
            (badge ? `<div class="searchHitBadge">${badge}</div>` : "") +
          `</div>`;
        btn.addEventListener("click", () => {
          window.Windows && window.Windows.open(hit.id);
          input.value = "";
          dropdown.classList.add("hidden");
        });
        dropdown.appendChild(btn);
      });
    }

    function setActive(idx) {
      const items = dropdown.querySelectorAll(".searchHit");
      items.forEach((el) => el.classList.remove("active"));
      if (idx >= 0 && idx < items.length) {
        items[idx].classList.add("active");
        items[idx].scrollIntoView({ block: "nearest" });
      }
      activeIdx = idx;
    }

    input.addEventListener("input", () => renderResults(input.value));

    input.addEventListener("keydown", (e) => {
      const items = dropdown.querySelectorAll(".searchHit");
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setActive(Math.min(activeIdx + 1, items.length - 1));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setActive(Math.max(activeIdx - 1, 0));
      } else if (e.key === "Enter") {
        e.preventDefault();
        if (activeIdx >= 0 && items[activeIdx]) {
          items[activeIdx].click();
        } else if (items.length > 0) {
          items[0].click();
        }
      } else if (e.key === "Escape") {
        input.value = "";
        dropdown.classList.add("hidden");
        input.blur();
      }
    });

    // Close dropdown when clicking outside
    document.addEventListener("mousedown", (e) => {
      if (!searchBox.contains(e.target)) {
        dropdown.classList.add("hidden");
      }
    });

    // Re-show on focus if there's a query
    input.addEventListener("focus", () => {
      if (input.value.trim()) renderResults(input.value);
    });
  })();

  // ── Mobile hamburger menu ──────────────────────────────────────────────
  (function initMobileMenu() {
    var btn  = document.getElementById("mHamburger");
    var menu = document.getElementById("mMenu");
    if (!btn || !menu) return;

    btn.addEventListener("click", function (e) {
      e.stopPropagation();
      menu.classList.toggle("show");
    });

    // Close when tapping outside
    document.addEventListener("click", function (e) {
      if (!menu.contains(e.target) && e.target !== btn) {
        menu.classList.remove("show");
      }
    });

    var mSettings = document.getElementById("mMenuSettings");
    var mLogout   = document.getElementById("mMenuLogout");

    mSettings && mSettings.addEventListener("click", function () {
      menu.classList.remove("show");
      window.Windows && window.Windows.open && window.Windows.open("settings");
    });

    mLogout && mLogout.addEventListener("click", function () {
      menu.classList.remove("show");
      var loginPort = (window.__getServicePort__ && window.__getServicePort__("login-frontend")) || 49999;
      var logoutUrl = window.location.protocol + "//" + window.location.hostname + ":" + loginPort + "/api/auth/logout";
      var loginUrl  = window.location.protocol + "//" + window.location.hostname + ":" + loginPort + "/auth/login";
      if (typeof window.__THEONE_CLEAR_CLIENT_CACHE__ === "function") {
        window.__THEONE_CLEAR_CLIENT_CACHE__();
      }
      fetch(logoutUrl, { method: "POST", credentials: "include" })
        .catch(function () {})
        .finally(function () { window.location.href = loginUrl; });
    });
  })();

})();
