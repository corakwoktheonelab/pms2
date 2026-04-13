// js/desktop-icons.js
window.DesktopIcons = (function () {
  const { $, clamp } = window.UI;

  const iconLayer = $("#iconLayer");

  // Grid constants — read from CSS vars at layout time
  function gridParams() {
    const style = getComputedStyle(document.documentElement);
    const gx = parseInt(style.getPropertyValue("--gridX") || "112", 10);
    const gy = parseInt(style.getPropertyValue("--gridY") || "120", 10);
    const rect = iconLayer ? iconLayer.getBoundingClientRect() : { width: 800, height: 600 };
    const cols = Math.max(1, Math.floor(rect.width / gx));
    const rows = Math.max(1, Math.floor(rect.height / gy));
    return { gx, gy, cols, rows, total: cols * rows };
  }

  // Convert grid cell (col, row) → pixel {x, y}
  function cellToPos(col, row, gx, gy) {
    return { x: col * gx, y: row * gy };
  }

  // Convert pixel → nearest grid cell
  function posToCell(x, y, gx, gy, cols, rows) {
    const col = clamp(Math.round(x / gx), 0, cols - 1);
    const row = clamp(Math.round(y / gy), 0, rows - 1);
    return { col, row };
  }

  // Cell key for lookup
  function cellKey(col, row) { return col + "," + row; }

  const state = {
    dragIcon: null,
    offset: { x: 0, y: 0 },
    dragStartCell: null,
    pointerDown: null,
    dragMoved: false,
    justDraggedAppId: null,
    // Stored as { appId: { col, row } }
    iconCells: window.StorageX.getJSON(window.StorageX.LS.ICONS_POS, {}),
  };

  function saveCells() {
    window.StorageX.setJSON(window.StorageX.LS.ICONS_POS, state.iconCells);
  }

  // Arrange icons in deterministic order: top→bottom first, then left→right.
  function arrangeByOrder(orderedIds) {
    const { cols, rows } = gridParams();
    const maxCells = Math.max(1, cols * rows);
    const nextCells = {};

    orderedIds.forEach((id, idx) => {
      const safeIdx = idx % maxCells;
      const col = Math.floor(safeIdx / rows);
      const row = safeIdx % rows;
      nextCells[id] = { col, row };
    });

    state.iconCells = nextCells;
    saveCells();
  }

  // Build occupied-cell set from current assignments (excluding a specific appId)
  function occupiedSet(excludeId) {
    const set = new Set();
    for (const [id, cell] of Object.entries(state.iconCells)) {
      if (id !== excludeId && cell && typeof cell.col === "number") {
        set.add(cellKey(cell.col, cell.row));
      }
    }
    return set;
  }

  // Find next free cell scanning columns top→bottom, left→right
  function nextFreeCell(occupied, cols, rows) {
    for (let col = 0; col < cols; col++) {
      for (let row = 0; row < rows; row++) {
        if (!occupied.has(cellKey(col, row))) return { col, row };
      }
    }
    // Fallback if grid is full — extend downward
    return { col: 0, row: rows };
  }

  // Migrate old pixel-based positions → cell-based (one-time)
  function migrateIfNeeded(visibleIds) {
    const vals = Object.values(state.iconCells);
    // If any stored value uses { x, y } instead of { col, row }, migrate all
    const needsMigrate = vals.length > 0 && vals.some(v => v && typeof v.x === "number" && typeof v.col !== "number");
    if (needsMigrate) {
      state.iconCells = {};
    }
    // Assign any icon without a valid cell
    const { cols, rows, gx, gy } = gridParams();
    const occupied = occupiedSet(null);
    visibleIds.forEach((id) => {
      const c = state.iconCells[id];
      if (c && typeof c.col === "number" && typeof c.row === "number") {
        // Ensure within bounds
        if (c.col < cols && c.row < rows && !occupied.has(cellKey(c.col, c.row))) {
          occupied.add(cellKey(c.col, c.row));
          return;
        }
      }
      // Assign a free cell
      const free = nextFreeCell(occupied, cols, rows);
      state.iconCells[id] = free;
      occupied.add(cellKey(free.col, free.row));
    });
    // Remove stale entries
    for (const id of Object.keys(state.iconCells)) {
      if (!visibleIds.includes(id)) delete state.iconCells[id];
    }
    saveCells();
  }

  function getRegistry() {
    const reg = window.AppRegistry;
    return reg && reg.apps && reg.defaultOrder ? reg : null;
  }

  function iconMarkup(appId, app) {
    const iconUrl = (app && (app.iconUrl || app.icon_url))
      ? String(app.iconUrl || app.icon_url).trim().replace(/\{hostname\}/g, window.location.hostname)
      : "";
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
    const { gx, gy, cols, rows } = gridParams();

    // Collect visible app IDs (filtered)
    const visibleIds = (defaultOrder || []).filter(id => {
      const app = apps[id];
      return app && app.kind !== "builtin";
    });

    // Always keep a stable Windows-like auto-arranged desktop order.
    // This avoids stale/random placements after page refresh.
    arrangeByOrder(visibleIds);

    iconLayer.innerHTML = "";

    visibleIds.forEach((appId) => {
      const app = apps[appId];
      const cell = state.iconCells[appId] || { col: 0, row: 0 };
      const pos = cellToPos(cell.col, cell.row, gx, gy);

      const el = document.createElement("button");
      el.className = `icon service-${appId}`;
      el.dataset.app = appId;
      el.style.left = pos.x + "px";
      el.style.top = pos.y + "px";

      const title = window.AppRegistry?.getTitle?.(appId) || app.title || appId;

      el.innerHTML = `
        <div class="iconPic">${iconMarkup(appId, app)}</div>
        <div class="iconLabel">${title}</div>
      `;

      // Single click opens service on both desktop and mobile.
      // Skip immediate click after drag-drop to avoid accidental launches.
      el.addEventListener("click", (e) => {
        if (state.justDraggedAppId === appId) {
          e.preventDefault();
          return;
        }
        e.preventDefault();
        window.Windows?.open?.(appId);
      });
      el.addEventListener("keydown", (e) => {
        if (e.key === "Enter") window.Windows?.open?.(appId);
      });

      // drag start — skip on mobile
      el.addEventListener("mousedown", (e) => {
        if (window.innerWidth <= 600) return;
        if (e.button === 2) return;
        state.dragIcon = el;
        state.dragMoved = false;
        state.pointerDown = { x: e.clientX, y: e.clientY };
        const r = el.getBoundingClientRect();
        state.offset.x = e.clientX - r.left;
        state.offset.y = e.clientY - r.top;
        state.dragStartCell = state.iconCells[appId] ? { ...state.iconCells[appId] } : null;
        el.style.zIndex = "10";
        el.style.transition = "none";
        el.focus();
      });

      const img = el.querySelector("img.appIconImg");
      if (img) img.addEventListener("dragstart", (e) => e.preventDefault());

      iconLayer.appendChild(el);
    });
  }

  function onMove(e) {
    if (!state.dragIcon) return;
    if (state.pointerDown && !state.dragMoved) {
      const dx = e.clientX - state.pointerDown.x;
      const dy = e.clientY - state.pointerDown.y;
      if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
        state.dragMoved = true;
      }
    }
    if (!state.dragMoved) return;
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
    const el = state.dragIcon;
    const appId = el.dataset.app;

    if (!state.dragMoved) {
      el.style.zIndex = "";
      el.style.transition = "";
      state.dragIcon = null;
      state.dragStartCell = null;
      state.pointerDown = null;
      state.dragMoved = false;
      return;
    }

    const { gx, gy, cols, rows } = gridParams();

    const x = parseFloat(el.style.left) || 0;
    const y = parseFloat(el.style.top) || 0;

    // Find nearest cell
    let target = posToCell(x, y, gx, gy, cols, rows);
    const occupied = occupiedSet(appId);

    // If target cell is taken, find the nearest free cell
    if (occupied.has(cellKey(target.col, target.row))) {
      // Spiral search outward from target
      let best = null;
      let bestDist = Infinity;
      for (let c = 0; c < cols; c++) {
        for (let r = 0; r < rows; r++) {
          if (!occupied.has(cellKey(c, r))) {
            const dist = Math.abs(c - target.col) + Math.abs(r - target.row);
            if (dist < bestDist) { bestDist = dist; best = { col: c, row: r }; }
          }
        }
      }
      target = best || state.dragStartCell || target;
    }

    // Snap to cell
    const pos = cellToPos(target.col, target.row, gx, gy);
    el.style.transition = "left .15s ease, top .15s ease";
    el.style.left = pos.x + "px";
    el.style.top = pos.y + "px";
    el.style.zIndex = "";

    state.iconCells[appId] = { col: target.col, row: target.row };
    saveCells();

    state.justDraggedAppId = appId;
    setTimeout(() => {
      if (state.justDraggedAppId === appId) state.justDraggedAppId = null;
    }, 120);

    state.dragIcon = null;
    state.dragStartCell = null;
    state.pointerDown = null;
    state.dragMoved = false;
  }

  window.addEventListener("mousemove", onMove);
  window.addEventListener("mouseup", onUp);

  // Re-render on language change
  window.addEventListener("theone:lang", () => render());

  // Re-layout on resize
  window.addEventListener("resize", () => {
    if (!iconLayer) return;
    const reg = getRegistry();
    if (!reg) return;
    const { apps, defaultOrder } = reg;
    const visibleIds = (defaultOrder || []).filter(id => {
      const app = apps[id];
      return app && app.kind !== "builtin";
    });

    arrangeByOrder(visibleIds);
    render();
  });

  // Initial
  setTimeout(() => { try { render(); } catch (_) {} }, 0);

  function autoArrange() {
    const reg = getRegistry();
    if (!reg) return;
    const { apps, defaultOrder } = reg;
    const visibleIds = (defaultOrder || []).filter(id => {
      const app = apps[id];
      return app && app.kind !== "builtin";
    });
    arrangeByOrder(visibleIds);
    render();
  }

  return { render, autoArrange };
})();
