// desktop-icons.js
// Desktop Icons: data-driven from AppRegistry, supports iconUrl(img) + svg fallback

window.DesktopIcons = (function () {
  const { apps, defaultOrder } = window.AppRegistry;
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

  function savePos() {
    window.StorageX.setJSON(window.StorageX.LS.ICONS_POS, state.iconPos);
  }

  // ✅ Render icon HTML (img if iconUrl exists, else svg/html fallback in app.svg)
  function iconMarkup(appId, app) {
    // iconUrl may come from services-list.js -> app-registry.js mapping
    const iconUrl = (app && (app.iconUrl || app.icon_url))
      ? String(app.iconUrl || app.icon_url).trim().replace(/\{hostname\}/g, window.location.hostname)
      : "";

    if (iconUrl) {
      const alt = (app.iconSub || app.title || appId || "app").replace(/"/g, "");
      return `<img class="appIconImg" src="${iconUrl}" alt="${alt}" draggable="false">`;
    }

    // fallback: app.svg is actually "icon html" (svg string)
    return app.svg || "";
  }

  function render() {
    iconLayer.innerHTML = "";

    defaultOrder.forEach((appId, i) => {
      const app = apps[appId];
      if (!app) return;

      const pos = state.iconPos[appId] || defaultPosForIndex(i);

      const el = document.createElement("button");

      // ✅ add service-specific class for easy theming:
      //    .icon.service-users / .icon.service-customers etc.
      el.className = `icon service-${appId}`;
      el.dataset.app = appId;
      el.style.left = pos.x + "px";
      el.style.top = pos.y + "px";

      el.innerHTML = `
        <div class="iconPic">${iconMarkup(appId, app)}</div>
        <div class="iconLabel">${app.title || appId}</div>
        <div class="iconSub">${app.iconSub || ""}</div>
      `;

      // Open app
      el.addEventListener("dblclick", () => window.Windows.open(appId));
      el.addEventListener("keydown", (e) => {
        if (e.key === "Enter") window.Windows.open(appId);
      });

      // Drag
      el.addEventListener("mousedown", (e) => {
        if (e.button === 2) return; // ignore right-click
        state.dragIcon = el;
        const r = el.getBoundingClientRect();
        state.offset.x = e.clientX - r.left;
        state.offset.y = e.clientY - r.top;
        el.focus();
      });

      // Prevent browser dragging the <img>
      const img = el.querySelector("img.appIconImg");
      if (img) {
        img.addEventListener("dragstart", (e) => e.preventDefault());
      }

      iconLayer.appendChild(el);
    });
  }

  function onMove(e) {
    if (!state.dragIcon) return;
    const layerRect = iconLayer.getBoundingClientRect();

    let x = e.clientX - layerRect.left - state.offset.x;
    let y = e.clientY - layerRect.top - state.offset.y;

    x = clamp(x, 0, layerRect.width - 104);
    y = clamp(y, 0, layerRect.height - 92);

    state.dragIcon.style.left = x + "px";
    state.dragIcon.style.top = y + "px";
  }

  function onUp() {
    if (!state.dragIcon) return;

    const appId = state.dragIcon.dataset.app;
    const x = parseInt(state.dragIcon.style.left || "0", 10);
    const y = parseInt(state.dragIcon.style.top || "0", 10);

    const s = snap(x, y);
    state.dragIcon.style.left = s.x + "px";
    state.dragIcon.style.top = s.y + "px";

    state.iconPos[appId] = { x: s.x, y: s.y };
    savePos();
    state.dragIcon = null;
  }

  window.addEventListener("mousemove", onMove);
  window.addEventListener("mouseup", onUp);

  return { render, state };
})();
