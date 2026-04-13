// js/start-menu.js — redesigned Start Menu
window.StartMenu = (function () {
  const { $, $$ } = window.UI;

  // ── DOM refs (populated in init) ─────────────────────────────────────────
  let menu, startBtn, smUserName, smUserEmail, smUserRole, smUserAvatar;
  let smAppGrid, smSearch, smRecentList, smAllList, smSettingsBtn, smLogoutBtn;

  let initialized = false;
  let searchQuery = "";

  // ── i18n helper ──────────────────────────────────────────────────────────
  function t(key, fallback) {
    const i18n = window.TheOneI18N;
    if (!i18n || typeof i18n.t !== "function") return fallback || "";
    const out = i18n.t(key);
    if (!out || out === key) return fallback || "";
    return out;
  }

  // ── Icon markup ───────────────────────────────────────────────────────────
  function iconMarkup(appId, app) {
    const iconUrl = app && (app.iconUrl || app.icon_url)
      ? String(app.iconUrl || app.icon_url).trim().replace(/\{hostname\}/g, window.location.hostname)
      : "";
    if (iconUrl) {
      return '<img class="smAppIconImg" src="' + iconUrl + '" alt="" draggable="false">';
    }
    if (app && app.svg) {
      return app.svg;
    }
    return '<span class="smAppIconFallback">' + String(appId || "?")[0].toUpperCase() + '</span>';
  }

  // ── Show / hide ───────────────────────────────────────────────────────────
  function show(on) {
    if (!menu) return;
    const next = on === undefined ? !menu.classList.contains("show") : !!on;
    menu.classList.toggle("show", next);
    if (next) {
      renderUser();
      renderAppGrid();
      renderRight();
      // auto-focus the topbar global search
      setTimeout(function() {
        var gs = document.getElementById("globalSearch");
        if (gs) { gs.value = ""; gs.focus(); gs.select(); }
      }, 60);
    }
  }

  // ── Left panel: user header ───────────────────────────────────────────────
  function renderUser() {
    var auth    = window.__THEONE_AUTH || {};
    var email   = auth.email || localStorage.getItem("authEmail") || "";
    var company = auth.companyCode || localStorage.getItem("company_code") || "";
    var roleKey = auth.displayRoleKey || "";
    var roleName = roleKey ? t(roleKey, auth.tenantRoleName || auth.accountType || "") : (auth.tenantRoleName || auth.accountType || "");
    var initials = email ? email.slice(0, 2).toUpperCase() : "?";

    if (smUserAvatar) {
      var avatarUrl = localStorage.getItem("theone_avatar_url") || "";
      if (avatarUrl) {
        smUserAvatar.innerHTML = '<img src="' + avatarUrl + '" class="smUserAvatarImg" alt="" />';
      } else {
        smUserAvatar.textContent = initials;
      }
    }
    if (smUserEmail)  smUserEmail.textContent  = email;
    if (smUserName)   smUserName.textContent   = company || email.split("@")[0];
    if (smUserRole)   smUserRole.textContent   = roleName;
  }

  // ── Left panel: app icon grid ─────────────────────────────────────────────
  function renderAppGrid() {
    if (!smAppGrid) return;
    var reg = window.AppRegistry;
    var ids = reg && reg.defaultOrder ? reg.defaultOrder : [];
    smAppGrid.innerHTML = "";

    ids.forEach(function(id) {
      var app   = reg && reg.apps ? reg.apps[id] : null;
      if (!app) return;
      var title = (reg.getTitle ? reg.getTitle(id) : null) || id;

      var btn = document.createElement("button");
      btn.className = "smGridItem";
      btn.title = title;
      btn.innerHTML =
        '<div class="smGridIcon">' + iconMarkup(id, app) + '</div>' +
        '<div class="smGridLabel">' + title + '</div>';
      btn.addEventListener("click", function() {
        window.Windows && window.Windows.open && window.Windows.open(id);
        show(false);
      });
      smAppGrid.appendChild(btn);
    });
  }

  // ── Relative time ─────────────────────────────────────────────────────────
  function relativeTime(ts) {
    if (!ts) return "";
    var diff = Date.now() - ts;
    var min  = Math.floor(diff / 60000);
    if (min < 1)   return t("time.justNow", "剛才");
    if (min < 60)  return t("time.minutesAgo", "{n} 分鐘前").replace("{n}", min);
    var hr = Math.floor(min / 60);
    if (hr < 24)   return t("time.hoursAgo", "{n} 小時前").replace("{n}", hr);
    var day = Math.floor(hr / 24);
    if (day === 1) return t("time.yesterday", "昨天");
    return t("time.daysAgo", "{n} 天前").replace("{n}", day);
  }

  // ── Right: recently used ──────────────────────────────────────────────────
  function renderRecent() {
    if (!smRecentList) return;
    smRecentList.innerHTML = "";

    var recent  = (window.StorageX && window.StorageX.getJSON)
      ? window.StorageX.getJSON(window.StorageX.LS.RECENT, []) : [];
    var reg     = window.AppRegistry;
    var visible = recent.filter(function(id) { return reg && reg.apps && reg.apps[id]; }).slice(0, 5);

    if (!visible.length) {
      smRecentList.innerHTML = '<div class="smEmptyHint">' + t("start.noRecent", "尚未開啟任何應用程式") + '</div>';
      return;
    }

    visible.forEach(function(id) {
      var app   = reg.apps[id];
      var title = (reg.getTitle ? reg.getTitle(id) : null) || id;
      var row   = document.createElement("button");
      row.className = "smListRow";
      row.innerHTML =
        '<div class="smListIcon">' + iconMarkup(id, app) + '</div>' +
        '<div class="smListMeta"><div class="smListTitle">' + title + '</div></div>';
      row.addEventListener("click", function() {
        window.Windows && window.Windows.open && window.Windows.open(id);
        show(false);
      });
      smRecentList.appendChild(row);
    });
  }

  // ── Right: all apps (filtered) ────────────────────────────────────────────
  function renderAllApps(query) {
    if (!smAllList) return;
    smAllList.innerHTML = "";

    var reg = window.AppRegistry;
    var ids = reg && reg.defaultOrder ? reg.defaultOrder : [];
    var q   = (query || "").toLowerCase().trim();

    var filtered = ids.filter(function(id) {
      var app = reg && reg.apps ? reg.apps[id] : null;
      if (!app) return false;
      if (!q)   return true;
      var title = ((reg.getTitle ? reg.getTitle(id) : null) || id).toLowerCase();
      var badge = ((reg.getBadge ? reg.getBadge(id) : null) || "").toLowerCase();
      var kw    = (app.searchKeywords || []).join(" ").toLowerCase();
      return title.includes(q) || badge.includes(q) || kw.includes(q);
    });

    if (!filtered.length) {
      smAllList.innerHTML = '<div class="smEmptyHint">' + t("start.noResults", "找不到符合的應用程式") + '</div>';
      return;
    }

    filtered.forEach(function(id) {
      var app   = reg.apps[id];
      var title = (reg.getTitle ? reg.getTitle(id) : null) || id;
      var row   = document.createElement("button");
      row.className = "smListRow";
      row.innerHTML =
        '<div class="smListIcon">' + iconMarkup(id, app) + '</div>' +
        '<div class="smListMeta"><div class="smListTitle">' + title + '</div></div>';
      row.addEventListener("click", function() {
        window.Windows && window.Windows.open && window.Windows.open(id);
        show(false);
      });
      smAllList.appendChild(row);
    });
  }

  function renderRight(query) {
    renderRecent();
    renderAllApps(query || searchQuery);
  }

  // ── Public composite render helpers (called by shell) ─────────────────────
  function renderPinned()     { renderAppGrid(); }
  function renderRightLists() { renderRight(); }

  // ── Init ──────────────────────────────────────────────────────────────────
  function init() {
    if (initialized) return;
    initialized = true;

    menu         = $("#startMenu");
    startBtn     = $("#startBtn");
    smUserAvatar = $("#smUserAvatar");
    smUserName   = $("#smUserName");
    smUserEmail  = $("#smUserEmail");
    smUserRole   = $("#smUserRole");
    smAppGrid    = $("#smAppGrid");
    smRecentList = $("#smRecentList");
    smAllList    = $("#smAllList");
    smSettingsBtn = $("#smSettingsBtn");
    smLogoutBtn   = $("#smLogoutBtn");

    // Start button toggle
    startBtn && startBtn.addEventListener("click", function() { show(); });

    // Close when clicking outside
    document.addEventListener("click", function(e) {
      if (!menu || !menu.classList.contains("show")) return;
      if (!menu.contains(e.target) && e.target !== startBtn && !(startBtn && startBtn.contains(e.target))) {
        show(false);
      }
    });

    // Settings
    smSettingsBtn && smSettingsBtn.addEventListener("click", function() {
      window.Windows && window.Windows.open && window.Windows.open("settings");
      show(false);
    });

    // Logout
    smLogoutBtn && smLogoutBtn.addEventListener("click", function() {
      show(false);
      var loginPort = (window.__getServicePort__ && window.__getServicePort__("login-frontend")) || 49999;
      var logoutUrl = window.location.protocol + "//" + window.location.hostname + ":" + loginPort + "/api/auth/logout";
      var loginUrl  = window.location.protocol + "//" + window.location.hostname + ":" + loginPort + "/auth/login";
      if (typeof window.__THEONE_CLEAR_CLIENT_CACHE__ === "function") {
        window.__THEONE_CLEAR_CLIENT_CACHE__();
      }
      fetch(logoutUrl, { method: "POST", credentials: "include" })
        .catch(function() {})
        .finally(function() { window.location.href = loginUrl; });
    });

    // Live search via topbar input
    var gs = document.getElementById("globalSearch");
    if (gs) {
      gs.addEventListener("input", function() {
        searchQuery = gs.value;
        if (menu && menu.classList.contains("show")) {
          renderAllApps(searchQuery);
        }
      });
    }

    // Re-render on lang change
    window.addEventListener("theone:lang", function() {
      if (menu && menu.classList.contains("show")) {
        renderUser();
        renderAppGrid();
        renderRight();
      }
    });

    // Re-render avatar when changed in Settings
    window.addEventListener("theone:avatar", function() {
      renderUser();
    });
  }

  // ── Toast helper (kept for compatibility) ─────────────────────────────────
  function showToast(message, timeout) {
    timeout = timeout || 3000;
    var container = document.getElementById("theone-toast-container");
    if (!container) {
      container = document.createElement("div");
      container.id = "theone-toast-container";
      container.style.cssText = "position:fixed;right:12px;top:12px;z-index:10000;display:flex;flex-direction:column;gap:8px;";
      document.body.appendChild(container);
    }
    var toast = document.createElement("div");
    toast.style.cssText = "background:#2d3a4a;color:#fff;padding:10px 16px;border-radius:10px;box-shadow:0 4px 16px rgba(0,0,0,.14);font-size:13px;font-weight:900;opacity:0;transition:opacity 180ms ease,transform 180ms ease;transform:translateY(-6px);";
    toast.textContent = message;
    container.appendChild(toast);
    requestAnimationFrame(function() { toast.style.opacity = "1"; toast.style.transform = "translateY(0)"; });
    setTimeout(function() {
      toast.style.opacity = "0";
      toast.style.transform = "translateY(-6px)";
      setTimeout(function() { toast.remove(); }, 200);
    }, timeout);
  }

  // ── Boot ──────────────────────────────────────────────────────────────────
  setTimeout(function() { try { init(); } catch (_) {} }, 0);

  return { init, show, renderPinned, renderRightLists, showToast };
})();
