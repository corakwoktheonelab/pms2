// js/settings.js — Windows 11-style Settings app (runs inside a window body)
window.SettingsApp = (function () {
  "use strict";

  var activeSection = "account";
  var _evtUnsub     = null;   // unsubscribe fn for Events tab onChange listener

  function t(key, fallback) {
    var i18n = window.TheOneI18N;
    if (!i18n || typeof i18n.t !== "function") return fallback || "";
    var out = i18n.t(key);
    return (out && out !== key) ? out : (fallback || "");
  }

  // ── SVG icons (inline, no external deps) ─────────────────────────────────
  var ICONS = {
    account:  '<svg viewBox="0 0 24 24" fill="currentColor" width="20" height="20"><path d="M12 12c2.7 0 4.8-2.1 4.8-4.8S14.7 2.4 12 2.4 7.2 4.5 7.2 7.2 9.3 12 12 12zm0 2.4c-3.2 0-9.6 1.6-9.6 4.8v2.4h19.2v-2.4c0-3.2-6.4-4.8-9.6-4.8z"/></svg>',
    personal: '<svg viewBox="0 0 24 24" fill="currentColor" width="20" height="20"><path d="M12 3c-4.97 0-9 4.03-9 9s4.03 9 9 9c.83 0 1.5-.67 1.5-1.5 0-.39-.15-.74-.39-1.01-.23-.26-.38-.61-.38-1 0-.83.67-1.5 1.5-1.5H16c2.76 0 5-2.24 5-5 0-4.42-4.03-8-9-8zm-5.5 9c-.83 0-1.5-.67-1.5-1.5S5.67 9 6.5 9 8 9.67 8 10.5 7.33 12 6.5 12zm3-4C8.67 8 8 7.33 8 6.5S8.67 5 9.5 5s1.5.67 1.5 1.5S10.33 8 9.5 8zm5 0c-.83 0-1.5-.67-1.5-1.5S13.67 5 14.5 5s1.5.67 1.5 1.5S15.33 8 14.5 8zm3 4c-.83 0-1.5-.67-1.5-1.5S16.67 9 17.5 9s1.5.67 1.5 1.5-.67 1.5-1.5 1.5z"/></svg>',
    display:  '<svg viewBox="0 0 24 24" fill="currentColor" width="20" height="20"><path d="M21 2H3c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h7l-2 3v1h8v-1l-2-3h7c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm0 14H3V4h18v12z"/></svg>',
    lang:     '<svg viewBox="0 0 24 24" fill="currentColor" width="20" height="20"><path d="M12.87 15.07l-2.54-2.51.03-.03c1.74-1.94 2.98-4.17 3.71-6.53H17V4h-7V2H8v2H1v1.99h11.17C11.5 7.92 10.44 9.75 9 11.35 8.07 10.32 7.3 9.19 6.69 8h-2c.73 1.63 1.73 3.17 2.98 4.56l-5.09 5.02L4 19l5-5 3.11 3.11.76-2.04zM18.5 10h-2L12 22h2l1.12-3h4.75L21 22h2l-4.5-12zm-2.62 7l1.62-4.33L19.12 17h-3.24z"/></svg>',
    about:    '<svg viewBox="0 0 24 24" fill="currentColor" width="20" height="20"><path d="M11 7h2v2h-2zm0 4h2v6h-2zm1-9C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8z"/></svg>',
    events:   '<svg viewBox="0 0 24 24" fill="currentColor" width="20" height="20"><path d="M3 13h2v-2H3v2zm0 4h2v-2H3v2zm0-8h2V7H3v2zm4 4h14v-2H7v2zm0 4h14v-2H7v2zM7 7v2h14V7H7z"/></svg>',
    check:    '<svg viewBox="0 0 24 24" fill="currentColor" width="16" height="16"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg>'
  };

  var SECTIONS = [
    { id: "account",  labelKey: "set.account",  label: "帳戶",   icon: "account"  },
    { id: "personal", labelKey: "set.personal", label: "個人化", icon: "personal" },
    { id: "display",  labelKey: "set.display",  label: "顯示",   icon: "display"  },
    { id: "lang",     labelKey: "set.lang",     label: "語言",   icon: "lang"     },
    { id: "events",   labelKey: "set.events",   label: "事件",   icon: "events"   },
    { id: "about",    labelKey: "set.about",    label: "關於",   icon: "about"    }
  ];

  var LANGS = [
    { code: "zh-Hant", name: "繁體中文" },
    { code: "en",      name: "English" },
    { code: "ja",      name: "日本語" },
    { code: "vi",      name: "Tiếng Việt" },
    { code: "hi",      name: "हिन्दी" }
  ];

  // ── Render entry ──────────────────────────────────────────────────────────
  function render(container) {
    if (!container) return;
    container.style.padding = "0";
    container.style.display = "flex";
    container.style.overflow = "hidden";
    container.innerHTML = buildShell();

    bindNav(container);
    showSection(container, activeSection);

    // Listen for live changes
    window.addEventListener("theone:theme", function () { showSection(container, activeSection); });
    window.addEventListener("theone:wall",  function () { showSection(container, activeSection); });
    window.addEventListener("theone:lang",  function () {
      container.innerHTML = buildShell();
      bindNav(container);
      showSection(container, activeSection);
    });
  }

  function buildShell() {
    var html = '<div class="setNav">';
    SECTIONS.forEach(function (s) {
      html += '<button class="setNavItem' + (s.id === activeSection ? ' active' : '') + '" data-sec="' + s.id + '">'
           + ICONS[s.icon]
           + '<span>' + t(s.labelKey, s.label) + '</span></button>';
    });
    html += '</div><div class="setBody"></div>';
    return html;
  }

  function bindNav(container) {
    var items = container.querySelectorAll(".setNavItem");
    items.forEach(function (btn) {
      btn.addEventListener("click", function () {
        activeSection = btn.dataset.sec;
        items.forEach(function (b) { b.classList.toggle("active", b.dataset.sec === activeSection); });
        showSection(container, activeSection);
      });
    });
  }

  function showSection(container, sec) {
    if (_evtUnsub) { _evtUnsub(); _evtUnsub = null; }  // clean up Events tab subscription

      // Auto-flush pending events before leaving Events tab (if any)
      if (activeSection === 'events' && window.OsEventLog && window.OsEventLog.flushAsync) {
        window.OsEventLog.flushAsync().catch(function (err) {
          console.error('[Settings] Auto-flush on exit failed:', err.message);
        });
      }

    var body = container.querySelector(".setBody");
    if (!body) return;
    switch (sec) {
      case "account":  body.innerHTML = renderAccount();  bindAccount(body); break;
      case "personal": body.innerHTML = renderPersonal(); bindPersonal(body); break;
      case "display":  body.innerHTML = renderDisplay();  bindDisplay(body);  break;
      case "lang":     body.innerHTML = renderLang();     bindLang(body);     break;
      case "events":   body.innerHTML = renderEvents();   _evtUnsub = bindEvents(body); break;
      case "about":    body.innerHTML = renderAbout();    break;
    }
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // ACCOUNT
  // ═══════════════════════════════════════════════════════════════════════════
  function renderAccount() {
    var auth    = window.__THEONE_AUTH || {};
    var email   = auth.email || localStorage.getItem("authEmail") || "";
    var company = auth.companyCode || localStorage.getItem("company_code") || "";
    var role    = auth.tenantRoleName || auth.accountType || "";
    var initials = email ? email.slice(0, 2).toUpperCase() : "?";

    // Check for cached avatar URL
    var cached = window.UserSettings ? window.UserSettings.getCache() : {};
    var avatarKey = cached.avatarKey || "";
    var avatarUrl = avatarKey ? localStorage.getItem("theone_avatar_url") : "";

    var avatarInner = avatarUrl
      ? '<img src="' + avatarUrl + '" class="setAvatarImg" alt="avatar" />'
      : initials;

    return '<div class="setSection">'
      + '<h2 class="setTitle">' + t("set.account", "帳戶") + '</h2>'
      + '<div class="setCard setAccountCard">'
        + '<div class="setAvatar" id="setAvatarWrap">' + avatarInner
          + '<label class="setAvatarOverlay" for="setAvatarInput" title="' + t("set.changeAvatar", "更換頭像") + '">'
            + '<svg viewBox="0 0 24 24" fill="#fff" width="22" height="22"><path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a1.003 1.003 0 000-1.42l-2.34-2.34a1.003 1.003 0 00-1.42 0l-1.83 1.83 3.75 3.75 1.84-1.82z"/></svg>'
          + '</label>'
          + '<input type="file" id="setAvatarInput" accept="image/jpeg,image/png,image/webp,image/gif" style="display:none" />'
        + '</div>'
        + '<div class="setAccountInfo">'
          + '<div class="setAccountName">' + (company || email.split("@")[0]) + '</div>'
          + '<div class="setAccountEmail">' + email + '</div>'
          + '<div class="setAccountRole">' + role + '</div>'
        + '</div>'
      + '</div>'
      + '<div class="setCard">'
        + '<div class="setRow"><span class="setRowLabel">' + t("set.org", "組織代碼") + '</span><span class="setRowVal">' + company + '</span></div>'
        + '<div class="setRow"><span class="setRowLabel">' + t("set.email", "電子郵件") + '</span><span class="setRowVal">' + email + '</span></div>'
        + '<div class="setRow"><span class="setRowLabel">' + t("set.role", "角色") + '</span><span class="setRowVal">' + role + '</span></div>'
      + '</div>'
    + '</div>';
  }

  function bindAccount(body) {
    var loginPort = (window.__getServicePort__ && window.__getServicePort__("login-frontend")) || 49999;
    var fileBase  = window.location.protocol + "//" + window.location.hostname + ":" + loginPort;
    var input = body.querySelector("#setAvatarInput");
    if (!input) return;
    input.addEventListener("change", function () {
      var file = input.files && input.files[0];
      if (!file) return;
      if (file.size > 2 * 1024 * 1024) {
        if (window.StartMenu && window.StartMenu.showToast) window.StartMenu.showToast(t("set.avatarTooLarge", "檔案過大 (上限 2MB)"));
        return;
      }
      var fd = new FormData();
      fd.append("file", file);
      var wrap = body.querySelector("#setAvatarWrap");
      if (wrap) wrap.style.opacity = "0.5";
      fetch(fileBase + "/api/os/files/avatar", { method: "POST", credentials: "include", body: fd })
        .then(function (res) { return res.json(); })
        .then(function (json) {
          if (json && json.success && json.data) {
            var url = json.data.url || "";
            if (url) {
              localStorage.setItem("theone_avatar_url", url);
              if (wrap) {
                wrap.innerHTML = '<img src="' + url + '" class="setAvatarImg" alt="avatar" />'
                  + '<label class="setAvatarOverlay" for="setAvatarInput" title="' + t("set.changeAvatar", "更換頭像") + '">'
                    + '<svg viewBox="0 0 24 24" fill="#fff" width="22" height="22"><path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a1.003 1.003 0 000-1.42l-2.34-2.34a1.003 1.003 0 00-1.42 0l-1.83 1.83 3.75 3.75 1.84-1.82z"/></svg>'
                  + '</label>'
                  + '<input type="file" id="setAvatarInput" accept="image/jpeg,image/png,image/webp,image/gif" style="display:none" />';
                wrap.style.opacity = "1";
                bindAccount(body);  // re-bind the new input
              }
              // Broadcast avatar change
              window.dispatchEvent(new CustomEvent("theone:avatar", { detail: { url: url } }));
            }
            if (window.StartMenu && window.StartMenu.showToast) window.StartMenu.showToast(t("set.avatarSaved", "頭像已更新"));
          } else {
            throw new Error((json && json.message) || "upload failed");
          }
        })
        .catch(function (err) {
          console.error("[Settings] avatar upload failed:", err);
          if (wrap) wrap.style.opacity = "1";
          if (window.StartMenu && window.StartMenu.showToast) window.StartMenu.showToast(t("set.avatarFailed", "上傳失敗"));
        });
    });
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // PERSONALISATION (theme + wallpaper)
  // ═══════════════════════════════════════════════════════════════════════════
  function renderPersonal() {
    var wp = window.Wallpaper;
    var curWall = (wp && wp.current) ? wp.current() : "login";
    var curTheme = document.documentElement.dataset.theme;
    var isDark = curTheme === "dark" || curTheme === "theone-dark";

    // Check if current wallpaper is custom
    var isCustom = curWall.indexOf("custom:") === 0;
    var customThumbUrl = isCustom ? localStorage.getItem("theone_custom_wall_url") : "";

    var html = '<div class="setSection">'
      + '<h2 class="setTitle">' + t("set.personal", "個人化") + '</h2>'

      // theme
      + '<div class="setCard">'
        + '<div class="setCardHead">' + t("set.theme", "佈景主題") + '</div>'
        + '<div class="setThemeRow">'
          + '<button class="setThemeBtn' + (!isDark ? ' active' : '') + '" data-theme="light">'
            + '<div class="setThemePreview setThemeLight"></div>'
            + '<span>' + t("set.themeLight", "淺色") + '</span>'
          + '</button>'
          + '<button class="setThemeBtn' + (isDark ? ' active' : '') + '" data-theme="dark">'
            + '<div class="setThemePreview setThemeDark"></div>'
            + '<span>' + t("set.themeDark", "深色") + '</span>'
          + '</button>'
        + '</div>'
      + '</div>'

      // wallpaper
      + '<div class="setCard">'
        + '<div class="setCardHead">' + t("set.wallpaper", "背景") + '</div>'
        + '<div class="setWallGrid">';

    var presets = (wp && wp.PRESETS) ? wp.PRESETS : [];
    presets.forEach(function (p) {
      var label = t(p.labelKey, p.label);
      html += '<button class="setWallItem' + (p.id === curWall ? ' active' : '') + '" data-wall="' + p.id + '" title="' + label + '">'
           + '<div class="wallThumb" data-wall="' + p.id + '"></div>'
           + '<div class="setWallLabel">' + label + '</div>'
           + '</button>';
    });

    // Custom wallpaper upload tile
    var customLabel = t("set.customWall", "自訂上傳");
    var customThumbStyle = customThumbUrl ? 'background:url(' + customThumbUrl + ') center/cover;' : '';
    html += '<button class="setWallItem' + (isCustom ? ' active' : '') + '" id="setCustomWallBtn" title="' + customLabel + '">'
         + '<div class="wallThumb setWallUploadThumb" id="setCustomWallThumb" style="' + customThumbStyle + '">'
           + (customThumbUrl ? '' : '<svg viewBox="0 0 24 24" fill="var(--muted)" width="28" height="28"><path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z"/></svg>')
         + '</div>'
         + '<div class="setWallLabel">' + customLabel + '</div>'
         + '</button>';
    html += '<input type="file" id="setCustomWallInput" accept="image/jpeg,image/png,image/webp,image/gif" style="display:none" />';

    html += '</div></div></div>';
    return html;
  }

  function bindPersonal(body) {
    var loginPort = (window.__getServicePort__ && window.__getServicePort__("login-frontend")) || 49999;
    var fileBase  = window.location.protocol + "//" + window.location.hostname + ":" + loginPort;
    // theme
    body.querySelectorAll(".setThemeBtn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var val = btn.dataset.theme;
        var mapped = val === "dark" ? "theone-dark" : "theone-light";
        document.body.dataset.theme = mapped;
        document.documentElement.dataset.theme = mapped;
        localStorage.setItem("theme", val);
        window.StorageX && window.StorageX.setTheme(mapped);
        window.dispatchEvent(new CustomEvent("theone:theme", { detail: { theme: mapped } }));
        if (typeof postToAppFrames === "function") postToAppFrames({ type: "theone:theme", theme: mapped });
        if (window.UserSettings) window.UserSettings.save({ theme: val });
      });
    });
    // wallpaper (presets)
    body.querySelectorAll(".setWallItem[data-wall]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var wp = window.Wallpaper;
        wp && wp.apply && wp.apply(btn.dataset.wall);
        if (window.UserSettings) window.UserSettings.save({ wallpaper: btn.dataset.wall });
      });
    });
    // custom wallpaper upload
    var customBtn = body.querySelector("#setCustomWallBtn");
    var customInput = body.querySelector("#setCustomWallInput");
    if (customBtn && customInput) {
      customBtn.addEventListener("click", function () {
        // If already has custom wallpaper, clicking activates it; long-press or re-click uploads
        var curWall = window.Wallpaper ? window.Wallpaper.current() : "";
        var hasCustom = localStorage.getItem("theone_custom_wall_url");
        if (hasCustom && curWall.indexOf("custom:") !== 0) {
          // Activate existing custom wallpaper
          var savedKey = localStorage.getItem("theone_custom_wall_key") || "";
          if (savedKey) {
            window.Wallpaper && window.Wallpaper.applyCustom(savedKey, hasCustom);
            if (window.UserSettings) window.UserSettings.save({ wallpaper: "custom:" + savedKey });
            return;
          }
        }
        customInput.click();
      });
      customInput.addEventListener("change", function () {
        var file = customInput.files && customInput.files[0];
        if (!file) return;
        if (file.size > 10 * 1024 * 1024) {
          if (window.StartMenu && window.StartMenu.showToast) window.StartMenu.showToast(t("set.wallTooLarge", "檔案過大 (上限 10MB)"));
          return;
        }
        var fd = new FormData();
        fd.append("file", file);
        var thumb = body.querySelector("#setCustomWallThumb");
        if (thumb) thumb.style.opacity = "0.5";
        fetch(fileBase + "/api/os/files/wallpaper", { method: "POST", credentials: "include", body: fd })
          .then(function (res) { return res.json(); })
          .then(function (json) {
            if (json && json.success && json.data) {
              var url = json.data.url || "";
              var key = json.data.key || "";
              if (url && key) {
                localStorage.setItem("theone_custom_wall_url", url);
                localStorage.setItem("theone_custom_wall_key", key);
                window.Wallpaper && window.Wallpaper.applyCustom(key, url);
                if (window.UserSettings) window.UserSettings.save({ wallpaper: "custom:" + key });
                if (thumb) {
                  thumb.style.background = "url(" + url + ") center/cover";
                  thumb.style.opacity = "1";
                  thumb.innerHTML = "";
                }
                // Mark custom tile as active
                body.querySelectorAll(".setWallItem").forEach(function (item) { item.classList.remove("active"); });
                var customBtnEl = body.querySelector("#setCustomWallBtn");
                if (customBtnEl) customBtnEl.classList.add("active");
              }
              if (window.StartMenu && window.StartMenu.showToast) window.StartMenu.showToast(t("set.wallSaved", "背景已更新"));
            } else {
              throw new Error((json && json.message) || "upload failed");
            }
          })
          .catch(function (err) {
            console.error("[Settings] wallpaper upload failed:", err);
            if (thumb) thumb.style.opacity = "1";
            if (window.StartMenu && window.StartMenu.showToast) window.StartMenu.showToast(t("set.wallFailed", "上傳失敗"));
          });
      });
    }
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // DISPLAY
  // ═══════════════════════════════════════════════════════════════════════════
  function renderDisplay() {
    var defW = localStorage.getItem("theone_win_w") || "780";
    var defH = localStorage.getItem("theone_win_h") || "470";
    var curScale = parseInt(localStorage.getItem("theone_ui_scale") || "100", 10) || 100;
    var presets = [80, 90, 100, 110, 120];

    var html = '<div class="setSection">'
      + '<h2 class="setTitle">' + t("set.display", "顯示") + '</h2>'

      // ── UI Scale card ──
      + '<div class="setCard">'
        + '<div class="setCardHead">' + t("set.uiScale", "介面縮放") + '</div>'
        + '<p class="setHint">' + t("set.uiScaleHint", "變更桌面文字、應用程式與其他項目的大小") + '</p>'
        + '<div class="setFormRow" style="margin-top:10px;">'
          + '<label class="setLabel">' + t("set.scale", "比例") + '</label>'
          + '<input type="range" class="setScaleSlider" id="setScaleSlider" min="70" max="120" step="5" value="' + curScale + '" />'
          + '<span class="setScaleValue" id="setScaleValue">' + curScale + '%</span>'
        + '</div>'
        + '<div class="setScalePresets" id="setScalePresets">';
    presets.forEach(function(p) {
      var label = p === 100 ? p + '% (' + t("set.recommended", "建議") + ')' : p + '%';
      html += '<button class="setScalePreset' + (p === curScale ? ' active' : '') + '" data-scale="' + p + '">' + label + '</button>';
    });
    html += '</div>'
      + '</div>'

      // ── Window Size card ──
      + '<div class="setCard">'
        + '<div class="setCardHead">' + t("set.defaultWinSize", "預設視窗大小") + '</div>'
        + '<div class="setFormRow">'
          + '<label class="setLabel">' + t("set.width", "寬度") + ' (px)</label>'
          + '<input class="setInput" id="setWinW" type="number" min="400" max="2400" value="' + defW + '" />'
        + '</div>'
        + '<div class="setFormRow">'
          + '<label class="setLabel">' + t("set.height", "高度") + ' (px)</label>'
          + '<input class="setInput" id="setWinH" type="number" min="300" max="1600" value="' + defH + '" />'
        + '</div>'
        + '<button class="setBtn" id="setWinSave">' + t("btn.save", "儲存") + '</button>'
      + '</div>'
    + '</div>';
    return html;
  }

  function applyScale(v) {
    v = Math.max(70, Math.min(120, parseInt(v, 10) || 100));
    localStorage.setItem("theone_ui_scale", String(v));
    document.documentElement.style.zoom = v / 100;
    if (window.UserSettings) window.UserSettings.save({ uiScale: v });
  }

  function bindDisplay(body) {
    // ── Scale slider ──
    var slider = body.querySelector("#setScaleSlider");
    var valueSpan = body.querySelector("#setScaleValue");
    var presets = body.querySelectorAll(".setScalePreset");

    function syncPresets(v) {
      presets.forEach(function(b) {
        b.classList.toggle("active", parseInt(b.dataset.scale, 10) === v);
      });
    }

    if (slider) {
      slider.addEventListener("input", function () {
        var v = parseInt(slider.value, 10) || 100;
        if (valueSpan) valueSpan.textContent = v + "%";
        syncPresets(v);
        applyScale(v);
      });
    }

    presets.forEach(function(btn) {
      btn.addEventListener("click", function () {
        var v = parseInt(btn.dataset.scale, 10) || 100;
        if (slider) slider.value = v;
        if (valueSpan) valueSpan.textContent = v + "%";
        syncPresets(v);
        applyScale(v);
      });
    });

    // ── Window size save ──
    var saveBtn = body.querySelector("#setWinSave");
    saveBtn && saveBtn.addEventListener("click", function () {
      var w = parseInt(body.querySelector("#setWinW").value, 10) || 780;
      var h = parseInt(body.querySelector("#setWinH").value, 10) || 470;
      w = Math.max(400, Math.min(2400, w));
      h = Math.max(300, Math.min(1600, h));
      localStorage.setItem("theone_win_w", String(w));
      localStorage.setItem("theone_win_h", String(h));
      if (window.UserSettings) window.UserSettings.save({ defaultWinW: w, defaultWinH: h });
      if (window.StartMenu && window.StartMenu.showToast) {
        window.StartMenu.showToast(t("set.saved", "已儲存"));
      }
    });
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // LANGUAGE
  // ═══════════════════════════════════════════════════════════════════════════
  function renderLang() {
    var curLang = localStorage.getItem("lang") || "zh-Hant";
    var html = '<div class="setSection">'
      + '<h2 class="setTitle">' + t("set.lang", "語言") + '</h2>'
      + '<div class="setCard">'
        + '<div class="setCardHead">' + t("set.chooseLang", "選擇顯示語言") + '</div>';

    LANGS.forEach(function (l) {
      var isCur = l.code === curLang;
      html += '<button class="setLangRow' + (isCur ? ' active' : '') + '" data-lang="' + l.code + '">'
           + '<span class="setLangName">' + l.name + '</span>'
           + (isCur ? '<span class="setLangCheck">' + ICONS.check + '</span>' : '')
           + '</button>';
    });

    html += '</div></div>';
    return html;
  }

  function bindLang(body) {
    body.querySelectorAll(".setLangRow").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var code = btn.dataset.lang;
        if (window.UserSettings) window.UserSettings.save({ locale: code });
        // Use the global applyLang from index.html shell glue
        if (typeof window.applyLang === "function") {
          window.applyLang(code);
        } else if (typeof applyLang === "function") {
          applyLang(code);
        } else {
          // fallback: just set localStorage and reload
          localStorage.setItem("lang", code);
          location.reload();
        }
      });
    });
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // ABOUT
  // ═══════════════════════════════════════════════════════════════════════════
  var VERSION = "LIMS 2.0 OS — V0.7.0";
  var BUILD_DATE = "2026-04-07";
  var RELEASE_STATUS_STYLE = {
    completed:  'background:#dcfce7;color:#166534',
    inprogress: 'background:#fef3c7;color:#92400e',
    planned:    'background:#dbeafe;color:#1d4ed8',
  };
  var RELEASE_STATUS_LABEL = {
    completed:  '已完成',
    inprogress: '進行中',
    planned:    '規劃中',
  };
  var RELEASE_NOTES = [
    { ver: "V0.8.0", date: "", status: 'planned', phase: 'File Server & Personalisation', items: [
      "File server integration (MinIO / S3) for user-uploaded media",
      "Custom avatar upload: users can set their own profile picture (stored on file server, URL persisted in UserOsPreference)",
      "Custom wallpaper upload: users can upload personal desktop wallpapers beyond built-in presets",
      "Avatar displayed in Settings > Account, Start Menu, and topbar user badge"
    ]},
    { ver: "V0.7.0", date: "2026-04-07", status: 'completed', phase: 'User Preferences', items: [
      "Per-user display settings persisted to tenant DB (locale, theme, UI scale, wallpaper, default window size)",
      "New API: GET/PATCH /api/os/user-prefs/settings with JWT auth",
      "UserSettings module: server-first load with localStorage fallback for instant boot",
      "Settings changes (theme, wallpaper, language, scale, window size) auto-sync to DB on every update",
      "Wallpaper fog/veil overlay removed for clearer desktop background display",
      "Session idle timeout modal with i18n support and confirmation lock",
      "CRA Reporting: fixed PSIRT/PLM role routing, TDZ crash, and missing service registration",
      "Service Installation: fixed 503 error (OS_REGISTRY_ENVIRONMENT env var)",
      "UI Scale: CSS zoom with drag/resize coordinate compensation"
    ]},
    { ver: "V0.6.1-dev", date: "2026-04-02", status: 'completed', phase: 'Platform Alignment', items: [
      "Platform alignment phase: central/tenant DB boundary consolidated",
      "JWT payload now includes tenantCode, personalId, permissions for RBAC",
      "Local-first tenant routing support for local multi-DB simulation",
      "Security module wiring stabilized for tenant guards",
      "User operation smoke flow validated: login → project → PRF → test case → document → event log"
    ]},
    { ver: "V0.6.0", date: "2026-04-02", status: 'completed', phase: 'Platform Lockdown', items: [
      "Tenant module lockdown: Project / PRF / Test / Document modules registered",
      "Global exception filter with standardized error contract",
      "RBAC permission enforcement via PermissionGuard + RequirePermission decorator",
      "Event logging persisted to tenant DB with multi-tenant isolation",
      "Settings Events tab supports manual sync and auto-flush"
    ]},
    { ver: "V0.5", date: "2026-04-01", status: 'completed', phase: 'Desktop UX', items: [
      "Spotlight-style global search with live results dropdown",
      "Grid-based desktop icons with snap-to-grid drag & drop (phone-style)",
      "Windows 11-style Settings app (Account, Personalise, Display, Language, About)",
      "CRA Reporting: reclassify case type with auto report-artifact generation",
      "System Monitor / Admin Users / Service Installation: fixed JWT auth (401)",
      "Removed Next.js dev indicator overlay",
      "Fixed Start Menu horizontal scrollbar on English labels",
      "Removed redundant role chip from topbar",
      "Removed Settings icon from desktop (accessible via Start Menu ⚙)"
    ]},
    { ver: "V0.4", date: "2026-03-25", status: 'completed', phase: 'Theme & Start', items: [
      "Wallpaper system with login-page default and multiple presets",
      "Start Menu redesign with recent apps, app grid, and right-side list",
      "i18n support for 5 languages (繁體中文, English, 日本語, Tiếng Việt, हिन्दी)",
      "Dark / Light theme toggle with system persistence",
      "Default window size configuration"
    ]},
    { ver: "V0.3", date: "2026-03-18", status: 'completed', phase: 'OS Shell Foundation', items: [
      "Initial OS desktop shell with draggable windows",
      "Service launcher with iframe-based app loading",
      "SSO session-ticket authentication for microservices",
      "Desktop icon drag & drop"
    ]}
  ];

  function renderAbout() {
    var html = '<div class="setSection">';
    html += '<h2 class="setTitle">' + t("set.about", "關於") + '</h2>';

    // Version card
    html += '<div class="setCard" style="text-align:center; padding:24px 16px;">';
    html += '<div style="font-size:32px; font-weight:1000; color:var(--brandNavy); letter-spacing:-0.5px;">' + VERSION + '</div>';
    html += '<div style="font-size:12px; color:var(--muted); margin-top:6px;">' + t("set.buildDate", "建置日期") + ': ' + BUILD_DATE + '</div>';
    html += '</div>';

    // Release notes
    html += '<div class="setCard">';
    html += '<div class="setCardHead">' + t("set.releaseNotes", "版本紀錄") + '</div>';

    RELEASE_NOTES.forEach(function (release) {
      html += '<div style="margin-bottom:16px;">';
      var statusKey = release.status || 'planned';
      var statusStyle = RELEASE_STATUS_STYLE[statusKey] || RELEASE_STATUS_STYLE.planned;
      var statusLabel = RELEASE_STATUS_LABEL[statusKey] || RELEASE_STATUS_LABEL.planned;
      html += '<div style="font-size:13px; font-weight:1000; color:var(--brandNavy); margin-bottom:4px; display:flex; align-items:center; gap:6px; flex-wrap:wrap;">'
        + '<span>' + release.ver + ' <span style="font-weight:800; color:var(--muted); font-size:11px;">(' + release.date + ')</span></span>'
        + '<span style="border-radius:999px; padding:1px 8px; font-size:10px; font-weight:900; ' + statusStyle + '">' + statusLabel + '</span>'
        + '<span style="border-radius:999px; padding:1px 8px; font-size:10px; font-weight:900; background:var(--surface2,#f0f2f5); color:var(--brandNavy,#1e3a8a);">' + (release.phase || 'General') + '</span>'
        + '</div>';
      html += '<ul style="margin:0; padding-left:18px; font-size:12px; color:var(--text); line-height:1.7;">';
      release.items.forEach(function (item) {
        html += '<li>' + item + '</li>';
      });
      html += '</ul></div>';
    });

    html += '</div></div>';
    return html;
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // EVENTS LOG
  // ═══════════════════════════════════════════════════════════════════════════
  var EVT_LEVEL_STYLE = {
    info:  'background:#dbeafe;color:#1d4ed8',
    warn:  'background:#fef9c3;color:#854d0e',
    error: 'background:#fee2e2;color:#b91c1c',
    debug: 'background:#dcfce7;color:#15803d',
  };

  function renderEventRow(entry) {
    var ls    = EVT_LEVEL_STYLE[entry.level] || EVT_LEVEL_STYLE.info;
    var tip   = entry.detail ? ' title="' + JSON.stringify(entry.detail).replace(/"/g, "'").slice(0, 220) + '"' : '';
    var cat   = String(entry.category).slice(0, 12);
    var msg   = entry.message.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    return '<div class="evtRow" data-level="' + entry.level + '" style="display:flex;align-items:baseline;gap:6px;padding:5px 12px;border-bottom:1px solid var(--borderLight,#eee);line-height:1.5;"' + tip + '>'
      + '<span style="color:var(--muted);min-width:90px;flex-shrink:0;font-family:monospace;font-size:11px;">' + entry.ts + '</span>'
      + '<span style="' + ls + ';border-radius:3px;padding:0 5px;min-width:42px;text-align:center;font-size:10px;font-weight:700;flex-shrink:0;">' + entry.level.toUpperCase() + '</span>'
      + '<span style="color:var(--brandNavy,#1e3a8a);min-width:60px;flex-shrink:0;opacity:.7;font-size:10.5px;font-family:monospace;">' + cat + '</span>'
      + '<span style="color:var(--text);flex:1;word-break:break-word;font-size:11.5px;font-family:monospace;">' + msg + '</span>'
      + '</div>';
  }

  function renderEvents() {
    var log     = window.OsEventLog;
    var entries = log ? log.getAll().slice().reverse() : [];
    var total   = log ? log.getCount() : 0;

    var html = '<div class="setSection">';
    html += '<h2 class="setTitle" style="display:flex;align-items:center;gap:8px;">'
          + t('set.events', '事件記錄')
          + '<span id="evtBadge" style="font-size:11px;font-weight:700;background:var(--brandNavy,#1e3a8a);color:#fff;padding:2px 8px;border-radius:999px;">'
          + total + '</span></h2>';

    // ── action + filter bar ───────────────────────────────────────────────
    html += '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:10px;">';
    html += '<button class="setBtn" id="evtRefresh" style="padding:5px 12px;font-size:12px;">↺ ' + t('btn.refresh', '重新整理') + '</button>';
    html += '<button class="setBtn" id="evtCopy"    style="padding:5px 12px;font-size:12px;">⎘ ' + t('btn.copyAll', '複製全部') + '</button>';
    html += '<button class="setBtn" id="evtClear"   style="padding:5px 12px;font-size:12px;background:#b91c1c;border-color:#b91c1c;color:#fff;">✕ ' + t('btn.clear', '清除') + '</button>';
    html += '<div style="flex:1;"></div>';
    var filters = [
      { key: 'all',   label: t('evt.all',   '全部') },
      { key: 'info',  label: 'Info'  },
      { key: 'warn',  label: 'Warn'  },
      { key: 'error', label: 'Error' },
    ];
    filters.forEach(function (f) {
      var active = f.key === 'all';
      html += '<button class="evtFBtn" data-filter="' + f.key + '" style="font-size:11px;padding:4px 11px;border-radius:999px;cursor:pointer;border:none;'
           + (active ? 'background:var(--brandNavy,#1e3a8a);color:#fff;' : 'background:var(--surface2,#f0f2f5);color:var(--text);')
           + '">' + f.label + '</button>';
    });
    html += '</div>';

    // ── log card ──────────────────────────────────────────────────────────
    html += '<div class="setCard" style="padding:0;overflow:hidden;">';
    if (entries.length === 0) {
      html += '<div style="padding:32px;text-align:center;color:var(--muted);font-size:13px;">暫無事件記錄</div>';
    } else {
      html += '<div id="evtList" style="max-height:420px;overflow-y:auto;">';
      html += entries.map(renderEventRow).join('');
      html += '</div>';
    }
    html += '</div>';
    html += '</div>';
    return html;
  }

  function bindEvents(body) {
    var currentFilter = 'all';

    function applyFilter(key) {
      currentFilter = key;
      body.querySelectorAll('.evtFBtn').forEach(function (btn) {
        var active = btn.dataset.filter === key;
        btn.style.background = active ? 'var(--brandNavy,#1e3a8a)' : 'var(--surface2,#f0f2f5)';
        btn.style.color      = active ? '#fff' : 'var(--text)';
      });
      body.querySelectorAll('.evtRow').forEach(function (row) {
        row.style.display = (key === 'all' || row.dataset.level === key) ? 'flex' : 'none';
      });
    }

    function refreshList() {
      var log     = window.OsEventLog;
      var entries = log ? log.getAll().slice().reverse() : [];
      var badge   = body.querySelector('#evtBadge');
      var listEl  = body.querySelector('#evtList');
      var card    = body.querySelector('.setCard');

      if (badge) badge.textContent = log ? log.getCount() : 0;

      if (listEl) {
        listEl.innerHTML = entries.map(renderEventRow).join('');
        applyFilter(currentFilter);
      } else if (card) {
        if (entries.length === 0) return;
        card.innerHTML = '<div id="evtList" style="max-height:420px;overflow-y:auto;">'
          + entries.map(renderEventRow).join('') + '</div>';
        applyFilter(currentFilter);
      }
    }

    body.querySelectorAll('.evtFBtn').forEach(function (btn) {
      btn.addEventListener('click', function () { applyFilter(btn.dataset.filter); });
    });

    var refreshBtn = body.querySelector('#evtRefresh');
    refreshBtn && refreshBtn.addEventListener('click', refreshList);

    var clearBtn = body.querySelector('#evtClear');
    clearBtn && clearBtn.addEventListener('click', function () {
      window.OsEventLog && window.OsEventLog.clear();
      refreshList();
    });

    var copyBtn = body.querySelector('#evtCopy');
    copyBtn && copyBtn.addEventListener('click', function () {
      if (!navigator.clipboard) return;
      var log     = window.OsEventLog;
      var entries = log ? log.getAll() : [];
      var text    = entries.map(function (e) {
        return [e.ts, e.level.toUpperCase(), e.category, e.message].join('\t');
      }).join('\n');
      navigator.clipboard.writeText(text).then(function () {
        if (window.StartMenu && window.StartMenu.showToast) {
          window.StartMenu.showToast('已複製 ' + entries.length + ' 條記錄');
        }
      }).catch(function () {});
    });

    // Live badge update (unsubscribed when user leaves this tab)
    var unsub = null;
    if (window.OsEventLog && window.OsEventLog.onChange) {
      unsub = window.OsEventLog.onChange(function () {
        var badge = body.querySelector('#evtBadge');
        if (badge && window.OsEventLog) badge.textContent = window.OsEventLog.getCount();
      });
    }

      // Flush pending events when leaving this tab (to ensure backend persistence)
      // and setup auto-flush button
      var flushBtn = document.createElement('button');
      flushBtn.className = 'setBtn';
      flushBtn.textContent = 'β Sync to DB';
      flushBtn.style.padding = '5px 12px';
      flushBtn.style.fontSize = '12px';
      var actionBar = body.querySelector('div[style*="display:flex"][style*="gap:6px"]');
      if (actionBar && !body.querySelector('#evtSync')) {
        flushBtn.id = 'evtSync';
        flushBtn.style.marginLeft = '4px';
        actionBar.insertBefore(flushBtn, actionBar.querySelector('.setBtn').nextSibling);
        flushBtn.addEventListener('click', function () {
          flushBtn.disabled = true;
          flushBtn.textContent = '⏳ Syncing...';
          if (window.OsEventLog && window.OsEventLog.flushAsync) {
            window.OsEventLog.flushAsync().then(function (res) {
              flushBtn.disabled = false;
              flushBtn.textContent = 'β Sync to DB';
              if (window.StartMenu && window.StartMenu.showToast) {
                window.StartMenu.showToast('已同步 ' + res.created + ' 筆事件到 DB');
              }
            }).catch(function (err) {
              flushBtn.disabled = false;
              flushBtn.textContent = 'β Sync to DB [失敗]';
              console.error('[Settings.Events] Flush failed:', err);
            });
          }
        });
      }

    return unsub || function () {};
  }

  return { render: render };
})();
