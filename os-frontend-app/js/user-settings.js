// js/user-settings.js — Sync user display preferences to tenant DB via API
window.UserSettings = (function () {
  "use strict";

  var loginPort = (window.__getServicePort__ && window.__getServicePort__("login-frontend")) || 49999;
  var API_BASE  = window.location.protocol + "//" + window.location.hostname + ":" + loginPort + "/api/os/user-prefs/settings";

  var _cache = null;
  var _saving = false;
  var _pendingSave = null;

  // ── Load from server, fall back to localStorage ──
  function load() {
    return fetch(API_BASE, { method: "GET", credentials: "include" })
      .then(function (res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.json();
      })
      .then(function (json) {
        if (json && json.success && json.data) {
          _cache = json.data;
          syncToLocal(json.data);
          return json.data;
        }
        throw new Error("bad payload");
      })
      .catch(function () {
        return readLocal();
      });
  }

  // ── Save partial settings to server + localStorage ──
  function save(partial) {
    if (!partial || typeof partial !== "object") return Promise.resolve(_cache || readLocal());

    // Merge into cache immediately
    var merged = Object.assign({}, _cache || readLocal(), partial);
    _cache = merged;
    syncToLocal(merged);

    // Debounce: if a save is in flight, queue the latest
    if (_saving) {
      _pendingSave = merged;
      return Promise.resolve(merged);
    }

    return doSave(partial);
  }

  function doSave(data) {
    _saving = true;
    return fetch(API_BASE, {
      method: "PATCH",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    })
      .then(function (res) { return res.json(); })
      .then(function (json) {
        if (json && json.success && json.data) {
          _cache = json.data;
          syncToLocal(json.data);
        }
      })
      .catch(function (err) {
        console.warn("[UserSettings] save failed:", err.message);
      })
      .then(function () {
        _saving = false;
        if (_pendingSave) {
          var next = _pendingSave;
          _pendingSave = null;
          return doSave(next);
        }
      })
      .then(function () {
        return _cache || readLocal();
      });
  }

  // ── Apply settings to the live UI ──
  function apply(s) {
    if (!s) return;

    // Theme
    if (s.theme) {
      var mapped = s.theme === "dark" ? "theone-dark" : "theone-light";
      document.body.dataset.theme = mapped;
      document.documentElement.dataset.theme = mapped;
      localStorage.setItem("theme", s.theme);
      if (window.StorageX && window.StorageX.setTheme) window.StorageX.setTheme(mapped);
    }

    // Language
    if (s.locale) {
      var curLang = document.documentElement.lang || "zh-Hant";
      if (s.locale !== curLang) {
        localStorage.setItem("lang", s.locale);
        document.documentElement.lang = s.locale;
        if (typeof window.applyLang === "function") {
          window.applyLang(s.locale);
        }
      }
    }

    // UI Scale
    if (s.uiScale) {
      var v = Math.max(70, Math.min(120, parseInt(s.uiScale, 10) || 100));
      localStorage.setItem("theone_ui_scale", String(v));
      document.documentElement.style.zoom = v / 100;
    }

    // Wallpaper
    if (s.wallpaper && s.wallpaper !== "default") {
      if (s.wallpaper.indexOf("custom:") === 0) {
        // Custom wallpaper — resolve presigned URL if needed
        var cachedUrl = localStorage.getItem("theone_custom_wall_url");
        if (cachedUrl && window.Wallpaper && window.Wallpaper.applyCustom) {
          window.Wallpaper.applyCustom(s.wallpaper.slice(7), cachedUrl);
        } else {
          resolveFileUrl(s.wallpaper.slice(7), function (url) {
            if (url && window.Wallpaper && window.Wallpaper.applyCustom) {
              window.Wallpaper.applyCustom(s.wallpaper.slice(7), url);
            }
          });
        }
      } else if (window.Wallpaper && window.Wallpaper.apply) {
        window.Wallpaper.apply(s.wallpaper);
      }
    }

    // Avatar — resolve presigned URL if key exists
    if (s.avatarKey) {
      var oldKey = localStorage.getItem("theone_avatar_key") || "";
      var cachedAvatarUrl = localStorage.getItem("theone_avatar_url");
      if (!cachedAvatarUrl || s.avatarKey !== oldKey) {
        resolveFileUrl(s.avatarKey, function (url) {
          if (url) {
            localStorage.setItem("theone_avatar_url", url);
            window.dispatchEvent(new CustomEvent("theone:avatar", { detail: { url: url } }));
          }
        });
      }
    } else {
      localStorage.removeItem("theone_avatar_url");
      window.dispatchEvent(new CustomEvent("theone:avatar"));
    }

    // Default window size
    if (s.defaultWinW) localStorage.setItem("theone_win_w", String(s.defaultWinW));
    if (s.defaultWinH) localStorage.setItem("theone_win_h", String(s.defaultWinH));
  }

  // ── Resolve presigned URL from file key ──
  function resolveFileUrl(key, cb) {
    if (!key) return;
    var loginPort = (window.__getServicePort__ && window.__getServicePort__("login-frontend")) || 49999;
    var base = window.location.protocol + "//" + window.location.hostname + ":" + loginPort;
    fetch(base + "/api/os/files/url?key=" + encodeURIComponent(key), { method: "GET", credentials: "include" })
      .then(function (res) { return res.json(); })
      .then(function (json) {
        if (json && json.success && json.data && json.data.url) {
          cb(json.data.url);
        }
      })
      .catch(function (err) { console.warn("[UserSettings] resolveFileUrl failed:", err.message); });
  }

  // ── localStorage helpers ──
  function readLocal() {
    return {
      locale:      localStorage.getItem("lang") || "zh-Hant",
      theme:       localStorage.getItem("theme") || "light",
      uiScale:     parseInt(localStorage.getItem("theone_ui_scale") || "100", 10) || 100,
      wallpaper:   localStorage.getItem("theone_wallpaper") || "default",
      defaultWinW: parseInt(localStorage.getItem("theone_win_w") || "780", 10) || 780,
      defaultWinH: parseInt(localStorage.getItem("theone_win_h") || "470", 10) || 470,
      avatarKey:   localStorage.getItem("theone_avatar_key") || null,
    };
  }

  function syncToLocal(s) {
    if (s.locale)      localStorage.setItem("lang", s.locale);
    if (s.theme)       localStorage.setItem("theme", s.theme);
    if (s.uiScale)     localStorage.setItem("theone_ui_scale", String(s.uiScale));
    if (s.wallpaper)   localStorage.setItem("theone_wallpaper", s.wallpaper);
    if (s.defaultWinW) localStorage.setItem("theone_win_w", String(s.defaultWinW));
    if (s.defaultWinH) localStorage.setItem("theone_win_h", String(s.defaultWinH));
    if (s.avatarKey !== undefined) {
      if (s.avatarKey) {
        localStorage.setItem("theone_avatar_key", s.avatarKey);
      } else {
        localStorage.removeItem("theone_avatar_key");
        localStorage.removeItem("theone_avatar_url");
      }
    }
  }

  function getCache() {
    return _cache || readLocal();
  }

  return {
    load:     load,
    save:     save,
    apply:    apply,
    getCache: getCache,
  };
})();
