// js/desktop-icons.js
window.DesktopIcons = (function () {
  const { $, clamp } = window.UI;

  const iconLayer = $("#iconLayer");

  const state = {
    dragIcon: null,
    offset: { x: 0, y: 0 },
    iconPos: window.StorageX.getJSON(window.StorageX.LS.ICONS_POS, {}),
    pointerDown: null,
    dragMoved: false,
    justDragged: false,
  };

  function getGridStep() {
    const rootStyle = getComputedStyle(document.documentElement);
    const gridX = parseFloat(rootStyle.getPropertyValue("--gridX")) || 112;
    const gridY = parseFloat(rootStyle.getPropertyValue("--gridY")) || 104;
    return { x: gridX, y: gridY };
  }

  function getGridColumns() {
    const width = window.innerWidth || document.documentElement.clientWidth;
    if (width >= 1700) return 6;
    if (width >= 1400) return 5;
    if (width >= 1100) return 4;
    return 3;
  }

  function defaultPosForIndex(i) {
    const grid = getGridStep();
    const columns = getGridColumns();
    const col = i % columns;
    const row = Math.floor(i / columns);
    return { x: 8 + col * grid.x, y: 8 + row * grid.y };
  }

  function snapToGrid(value, step, offset = 8) {
    const n = Number(value);
    if (!Number.isFinite(n)) return offset;
    const idx = Math.max(0, Math.round((n - offset) / step));
    return offset + idx * step;
  }

  function normalizePos(rawPos, fallbackPos) {
    const grid = getGridStep();
    const fallbackX = Number(fallbackPos?.x);
    const fallbackY = Number(fallbackPos?.y);
    const safeFallbackX = Number.isFinite(fallbackX) ? fallbackX : 8;
    const safeFallbackY = Number.isFinite(fallbackY) ? fallbackY : 8;
    const x = snapToGrid(rawPos?.x ?? safeFallbackX, grid.x);
    const y = snapToGrid(rawPos?.y ?? safeFallbackY, grid.y);
    return { x, y };
  }

  function findNextFreePos(startIndex, occupied) {
    for (let n = 0; n < 200; n++) {
      const cand = defaultPosForIndex(startIndex + n);
      const key = `${cand.x},${cand.y}`;
      if (!occupied.has(key)) return cand;
    }
    return defaultPosForIndex(startIndex);
  }

  function validatePositions(apps, defaultOrder) {
    // Check if positions are reasonable and non-overlapping
    const positions = Object.values(state.iconPos);
    if (positions.length === 0) return true;

    const hasInvalidType = positions.some((p) => {
      const x = Number(p?.x);
      const y = Number(p?.y);
      return !Number.isFinite(x) || !Number.isFinite(y);
    });
    if (hasInvalidType) {
      console.warn("Icons contain invalid saved coordinates, resetting...");
      state.iconPos = {};
      window.StorageX.setJSON(window.StorageX.LS.ICONS_POS, {});
      return false;
    }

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

  function resetPositionsIfLayoutChanged() {
    const ls = window.StorageX?.LS || {};
    const sigKey = ls.ICONS_LAYOUT_SIG;
    if (!sigKey) return;

    const grid = getGridStep();
    const signature = `${grid.x}x${grid.y}`;
    const saved = localStorage.getItem(sigKey);
    if (saved === signature) return;

    state.iconPos = {};
    window.StorageX.setJSON(ls.ICONS_POS, {});
    localStorage.setItem(sigKey, signature);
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

    // Reset saved coordinates when grid layout changes to avoid row overlap.
    resetPositionsIfLayoutChanged();

    // Validate stored positions and reset if corrupted
    validatePositions(apps, defaultOrder);

    iconLayer.innerHTML = "";

    let shouldPersistPos = false;
    const occupied = new Set();

    (defaultOrder || []).forEach((appId, i) => {
      const app = apps[appId];
      if (!app) return;

      let pos = state.iconPos[appId] || defaultPosForIndex(i);
      pos = normalizePos(pos, defaultPosForIndex(i));
      let posKey = `${pos.x},${pos.y}`;
      const saved = state.iconPos[appId];
      if (!saved || Number(saved.x) !== pos.x || Number(saved.y) !== pos.y) {
        state.iconPos[appId] = { x: pos.x, y: pos.y };
        shouldPersistPos = true;
      }

      // Prevent new services from being hidden under previously saved icon coordinates.
      if (occupied.has(posKey)) {
        pos = findNextFreePos(i, occupied);
        posKey = `${pos.x},${pos.y}`;
        state.iconPos[appId] = { x: pos.x, y: pos.y };
        shouldPersistPos = true;
      }
      occupied.add(posKey);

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

      el.addEventListener("click", () => {
        if (state.justDragged) return;
        window.Windows?.open?.(appId);
      });
      el.addEventListener("keydown", (e) => {
        if (e.key === "Enter") window.Windows?.open?.(appId);
      });

      // drag
      el.addEventListener("mousedown", (e) => {
        if (e.button === 2) return;
        state.dragIcon = el;
        state.pointerDown = { x: e.clientX, y: e.clientY };
        state.dragMoved = false;
        const r = el.getBoundingClientRect();
        state.offset.x = e.clientX - r.left;
        state.offset.y = e.clientY - r.top;
        el.focus();
      });

      const img = el.querySelector("img.appIconImg");
      if (img) img.addEventListener("dragstart", (e) => e.preventDefault());

      iconLayer.appendChild(el);
    });

    if (shouldPersistPos) savePos();
  }

  function onMove(e) {
    if (!state.dragIcon) return;
    if (state.pointerDown && !state.dragMoved) {
      const dx = Math.abs(e.clientX - state.pointerDown.x);
      const dy = Math.abs(e.clientY - state.pointerDown.y);
      if (dx > 4 || dy > 4) state.dragMoved = true;
    }
    const layerRect = iconLayer.getBoundingClientRect();
    const x = e.clientX - layerRect.left - state.offset.x;
    const y = e.clientY - layerRect.top - state.offset.y;

    const iconWidth = state.dragIcon.offsetWidth || 96;
    const iconHeight = state.dragIcon.offsetHeight || 96;

    const clampedX = clamp(x, 0, layerRect.width - iconWidth);
    const clampedY = clamp(y, 0, layerRect.height - iconHeight);

    state.dragIcon.style.left = clampedX + "px";
    state.dragIcon.style.top = clampedY + "px";
  }

  function onUp() {
    if (!state.dragIcon) return;
    const x = parseFloat(state.dragIcon.style.left) || 0;
    const y = parseFloat(state.dragIcon.style.top) || 0;
    const grid = getGridStep();
    const layerRect = iconLayer.getBoundingClientRect();
    const iconWidth = state.dragIcon.offsetWidth || Math.max(96, grid.x - 10);
    const iconHeight = state.dragIcon.offsetHeight || Math.max(120, grid.y - 10);

    const snappedX = snapToGrid(x, grid.x);
    const snappedY = snapToGrid(y, grid.y);
    const nx = clamp(snappedX, 0, Math.max(0, layerRect.width - iconWidth));
    const ny = clamp(snappedY, 0, Math.max(0, layerRect.height - iconHeight));

    state.dragIcon.style.left = nx + "px";
    state.dragIcon.style.top = ny + "px";

    const id = state.dragIcon.dataset.app;
    state.iconPos[id] = { x: nx, y: ny };
    savePos();

    state.justDragged = state.dragMoved;
    state.pointerDown = null;
    state.dragMoved = false;
    setTimeout(() => {
      state.justDragged = false;
    }, 0);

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
