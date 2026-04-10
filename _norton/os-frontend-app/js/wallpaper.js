// js/wallpaper.js — Wallpaper preset manager (core logic only; UI is in settings.js)
window.Wallpaper = (function () {
  var LS_KEY = "theone_wall";

  var PRESETS = [
    { id: "login", labelKey: "wall.login", label: "清雅格線" },
    { id: "bg2",   labelKey: "wall.bg2",   label: "藍調流彩", url: "assets/background2.png" },
    { id: "bg3",   labelKey: "wall.bg3",   label: "暖金流彩", url: "assets/background3.png" },
    { id: "bg0",   labelKey: "wall.bg0",   label: "科技背景", url: "assets/background.png"  }
  ];

  var ALL_WALL_CLASSES = PRESETS.map(function(p) { return "wall-" + p.id; })
    .concat(["wall-soft", "wall-clear", "wall-custom"]);

  function current() {
    var saved = localStorage.getItem(LS_KEY);
    if (!saved) return "login";
    if (saved.indexOf("custom:") === 0) return saved;
    return PRESETS.some(function(p) { return p.id === saved; }) ? saved : "login";
  }

  function apply(id) {
    // For custom wallpapers, use applyCustom instead
    if (id && id.indexOf("custom:") === 0) {
      var key = id.slice(7);
      var cachedUrl = localStorage.getItem("theone_custom_wall_url") || "";
      if (cachedUrl) {
        applyCustom(key, cachedUrl);
      }
      return;
    }
    var safe = PRESETS.some(function(p) { return p.id === id; }) ? id : "login";
    var body = document.body;
    ALL_WALL_CLASSES.forEach(function(cls) { body.classList.remove(cls); });
    // Clear custom wallpaper inline style
    body.style.removeProperty("--customWallpaper");
    body.classList.add("wall-" + safe);
    localStorage.setItem(LS_KEY, safe);
    window.dispatchEvent(new CustomEvent("theone:wall", { detail: { wall: safe } }));
  }

  function applyCustom(key, url) {
    var body = document.body;
    ALL_WALL_CLASSES.forEach(function(cls) { body.classList.remove(cls); });
    body.classList.add("wall-custom");
    body.style.setProperty("--customWallpaper", 'url(' + url + ')');
    localStorage.setItem(LS_KEY, "custom:" + key);
    localStorage.setItem("theone_custom_wall_url", url);
    localStorage.setItem("theone_custom_wall_key", key);
    window.dispatchEvent(new CustomEvent("theone:wall", { detail: { wall: "custom:" + key } }));
  }

  // Boot: apply immediately (no flash)
  (function bootApply() {
    var saved = localStorage.getItem(LS_KEY);
    if (!saved) saved = "login";
    ALL_WALL_CLASSES.forEach(function(cls) { document.body.classList.remove(cls); });
    if (saved.indexOf("custom:") === 0) {
      var cachedUrl = localStorage.getItem("theone_custom_wall_url") || "";
      if (cachedUrl) {
        document.body.classList.add("wall-custom");
        document.body.style.setProperty("--customWallpaper", 'url(' + cachedUrl + ')');
      } else {
        document.body.classList.add("wall-login");
      }
    } else {
      var safe = PRESETS.some(function(p) { return p.id === saved; }) ? saved : "login";
      document.body.classList.add("wall-" + safe);
    }
  })();

  function init() {
    // No-op — kept for backwards compatibility with main.js calling Wallpaper.init()
  }

  return { init: init, apply: apply, applyCustom: applyCustom, current: current, PRESETS: PRESETS };
})();
