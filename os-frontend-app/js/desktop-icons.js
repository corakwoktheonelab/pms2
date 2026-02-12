// js/desktop-icons.js
window.DesktopIcons = (function () {
  const { $, clamp, snap } = window.UI;

  const iconLayer = $("#iconLayer");

  const state = {
    dragIcon: null,
    offset: { x: 0, y: 0 },
    iconPos: window.StorageX.getJSON(window.StorageX.LS.ICONS_POS, {}),
  };

  function defaultPosForIndex(i) {
    const col = i % 5;
    const row = Math.floor(i / 5);
    return { x: 8 + col * 112, y: 8 + row * 104 };
  }

  function validatePositions(apps, defaultOrder) {
    // Check if positions are reasonable and non-overlapping
    const positions = Object.values(state.iconPos);
    if (positions.length === 0) return true;

    // Check for overlapping positions (any two at same spot)
    const posStrs = positions.map(p => `${p.x},${p.y}`);
    const unique = new Set(posStrs);
    if (unique.size !== positions.length) {
      console.warn("Icons have overlapping positions, resetting...");
      state.iconPos = {};
      window.StorageX.setJSON(window.StorageX.LS.ICONS_POS, {});
      return false;
    }

    // Check for zero/minimal positions (sign of corruption)
    const allZero = positions.every(p => p.x === 0 && p.y === 0);
    if (allZero) {
      console.warn("Icons at origin, resetting positions...");
      state.iconPos = {};
      window.StorageX.setJSON(window.StorageX.LS.ICONS_POS, {});
      return false;
    }

    return true;
  }

  function savePos() {
    window.StorageX.setJSON(window.StorageX.LS.ICONS_POS, state.iconPos);
  }

  function getRegistry() {
    const reg = window.AppRegistry;
    return reg && reg.apps && reg.defaultOrder ? reg : null;
  }

  function iconMarkup(appId, app) {
    const iconUrl = (app && (app.iconUrl || app.icon_url)) ? String(app.iconUrl || app.icon_url).trim() : "";
    if (iconUrl) {
      const altText = (window.AppRegistry?.getTitle?.(appId) || appId || "app").replace(/"/g, "");
      return `<img class="appIconImg" src="${iconUrl}" alt="${altText}" draggable="false">`;
    }
    return app?.svg || "";
  }

  function render() {
    if (!iconLayer) return;

    const reg = getRegistry();
    if (!reg) {
      iconLayer.innerHTML = "";
      setTimeout(() => { try { render(); } catch (_) {} }, 50);
      return;
    }

    const { apps, defaultOrder } = reg;

    // Validate stored positions and reset if corrupted
    validatePositions(apps, defaultOrder);

    iconLayer.innerHTML = "";

    (defaultOrder || []).forEach((appId, i) => {
      const app = apps[appId];
      if (!app) return;

      const pos = state.iconPos[appId] || defaultPosForIndex(i);

      const el = document.createElement("button");
      el.className = `icon service-${appId}`;
      el.dataset.app = appId;
      el.style.left = pos.x + "px";
      el.style.top = pos.y + "px";

      const title = window.AppRegistry?.getTitle?.(appId) || app.title || appId;
      const sub = window.AppRegistry?.getBadge?.(appId) || app.badge || "";

      el.innerHTML = `
        <div class="iconPic">${iconMarkup(appId, app)}</div>
        <div class="iconLabel">${title}</div>
        <div class="iconSub">${sub}</div>
      `;

      el.addEventListener("dblclick", () => window.Windows?.open?.(appId));
      el.addEventListener("keydown", (e) => {
        if (e.key === "Enter") window.Windows?.open?.(appId);
      });

      // drag
      el.addEventListener("mousedown", (e) => {
        if (e.button === 2) return;
        state.dragIcon = el;
        const r = el.getBoundingClientRect();
        state.offset.x = e.clientX - r.left;
        state.offset.y = e.clientY - r.top;
        el.focus();
      });

      const img = el.querySelector("img.appIconImg");
      if (img) img.addEventListener("dragstart", (e) => e.preventDefault());

      iconLayer.appendChild(el);
    });
  }

  function onMove(e) {
    if (!state.dragIcon) return;
    const layerRect = iconLayer.getBoundingClientRect();
    const x = e.clientX - layerRect.left - state.offset.x;
    const y = e.clientY - layerRect.top - state.offset.y;

    const clampedX = clamp(x, 0, layerRect.width - 96);
    const clampedY = clamp(y, 0, layerRect.height - 96);

    state.dragIcon.style.left = clampedX + "px";
    state.dragIcon.style.top = clampedY + "px";
  }

  function onUp() {
    if (!state.dragIcon) return;
    const x = parseFloat(state.dragIcon.style.left) || 0;
    const y = parseFloat(state.dragIcon.style.top) || 0;

    const nx = snap(x, 8);
    const ny = snap(y, 8);

    state.dragIcon.style.left = nx + "px";
    state.dragIcon.style.top = ny + "px";

    const id = state.dragIcon.dataset.app;
    state.iconPos[id] = { x: nx, y: ny };
    savePos();

    state.dragIcon = null;
  }

  window.addEventListener("mousemove", onMove);
  window.addEventListener("mouseup", onUp);

  // ✅ re-render on language change
  window.addEventListener("theone:lang", () => render());

  // initial
  setTimeout(() => { try { render(); } catch (_) {} }, 0);

  return { render };
})();
