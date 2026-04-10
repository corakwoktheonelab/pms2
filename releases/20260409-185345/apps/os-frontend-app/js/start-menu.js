// js/start-menu.js
window.StartMenu = (function () {
  const { $, $$ } = window.UI;

  const menu = $("#startMenu");
  const startBtn = $("#startBtn");
  const pinned = $("#smPinned");
  const recentProjects = $("#recentProjects");
  const recentFiles = $("#recentFiles");

  let initialized = false;

  function t(key, fallback) {
    const i18n = window.TheOneI18N;
    if (!i18n || typeof i18n.t !== "function") return fallback || "";
    const out = i18n.t(key);
    if (!out || out === key) return fallback || "";
    return out;
  }

  function show(on) {
    if (!menu) return;
    const next = (on === undefined) ? !menu.classList.contains("show") : !!on;
    menu.classList.toggle("show", next);
    if (next) renderRightLists();
  }

  function renderPinned() {
    if (!pinned) return;

    const reg = window.AppRegistry;
    const ids = reg?.defaultOrder || [];

    pinned.innerHTML = "";

    ids.forEach(id => {
      const title = reg?.getTitle?.(id) || id;
      const badge = reg?.getBadge?.(id) || "";

      const item = document.createElement("button");
      item.className = "smPinnedItem";
      item.innerHTML = `
        <div class="smPinnedText">
          <div class="smPinnedTitle">${title}</div>
          <div class="smPinnedSub">${badge || t("start.pinned.defaultSub", "Recently opened")}</div>
        </div>
        <div class="smPinnedTag">App</div>
      `;

      item.addEventListener("click", () => {
        window.Windows?.open?.(id);
        show(false);
      });

      pinned.appendChild(item);
    });

    syncSettingsShortcut();
  }

  function renderRightLists() {
    if (!recentProjects || !recentFiles) return;

    // demo data
    recentProjects.innerHTML = "";
    recentFiles.innerHTML = "";

    const demo = [
      { titleKey: "start.demo.project1", fallback: "P-2026-CRA-001 · CRA Ready Package – EU", meta: "Today 16:20" },
      { titleKey: "start.demo.project2", fallback: "P-2026-OPS-002 · Operation Pulse Setup", meta: "Yesterday" }
    ];

    demo.forEach(x => {
      const card = document.createElement("div");
      card.className = "smCard";
      card.innerHTML = `
        <div class="smCardTitle">${t(x.titleKey, x.fallback)}</div>
        <div class="smCardMeta">${x.meta}</div>
      `;
      recentProjects.appendChild(card);
    });

    const demoFiles = [
      { titleKey: "start.demo.file1", fallback: "CRA Article 14 – Briefing Notes.pdf" },
      { titleKey: "start.demo.file2", fallback: "EN 18031 – Test Plan.docx" }
    ];

    demoFiles.forEach(x => {
      const card = document.createElement("div");
      card.className = "smCard";
      card.innerHTML = `<div class="smCardTitle">${t(x.titleKey, x.fallback)}</div>`;
      recentFiles.appendChild(card);
    });
  }

  function bindTabs() {
    $$(".smTab").forEach(tab => {
      tab.addEventListener("click", () => {
        $$(".smTab").forEach(x => x.classList.remove("active"));
        tab.classList.add("active");

        const which = tab.dataset.tab;
        recentProjects?.classList.toggle("hidden", which !== "projects");
        recentFiles?.classList.toggle("hidden", which !== "files");
      });
    });
  }

  function bindButtons() {
    $("#smSettingsBtn")?.addEventListener("click", () => {
      window.Windows?.open?.("settings");
      show(false);
    });

    $("#smLogoutBtn")?.addEventListener("click", () => {
      showToast(t("start.demoLogout", "logout successfully"));
      show(false);
    });

    $("#quickCreateProject")?.addEventListener("click", () => {
      alert(t("start.demoQuickCreate", "Demo: Quick create wizard"));
      show(false);
    });
  }

  function syncSettingsShortcut() {
    const btn = $("#smSettingsBtn");
    if (!btn) return;

    const hasSettingsApp = Boolean(window.AppRegistry?.apps?.settings);
    btn.style.display = hasSettingsApp ? "" : "none";
  }

  // Simple transient toast helper (non-blocking)
  function showToast(message, timeout = 3000) {
    try {
      let container = document.getElementById('theone-toast-container');
      if (!container) {
        container = document.createElement('div');
        container.id = 'theone-toast-container';
        container.style.position = 'fixed';
        container.style.right = '12px';
        container.style.top = '12px';
        container.style.zIndex = 10000;
        container.style.display = 'flex';
        container.style.flexDirection = 'column';
        container.style.gap = '8px';
        document.body.appendChild(container);
      }

      const toast = document.createElement('div');
      toast.className = 'theone-toast';
      toast.innerText = message;
      toast.style.background = '#333';
      toast.style.color = '#fff';
      toast.style.padding = '10px 14px';
      toast.style.borderRadius = '8px';
      toast.style.boxShadow = '0 4px 12px rgba(0,0,0,0.12)';
      toast.style.fontFamily = 'Inter, Arial, Helvetica, sans-serif';
      toast.style.fontSize = '14px';
      toast.style.opacity = '0';
      toast.style.transition = 'opacity 180ms ease, transform 180ms ease';
      toast.style.transform = 'translateY(-6px)';

      container.appendChild(toast);

      // fade in
      requestAnimationFrame(() => {
        toast.style.opacity = '1';
        toast.style.transform = 'translateY(0)';
      });

      // remove after timeout
      setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateY(-6px)';
        setTimeout(() => { try { container.removeChild(toast); } catch(e){} }, 220);
      }, timeout);
    } catch (e) {
      // fallback to alert if anything goes wrong
      try { alert(message); } catch (_) {}
    }
  }

  function init() {
    if (initialized) return;
    initialized = true;

    renderPinned();
    bindTabs();
    bindButtons();

    startBtn?.addEventListener("click", (e) => {
      e.stopPropagation();
      show();
    });

    window.addEventListener("mousedown", (e) => {
      if (!e.target.closest("#startMenu") && !e.target.closest("#startBtn")) show(false);
    });

    // ✅ re-render on language change
    window.addEventListener("theone:lang", () => {
      renderPinned();
      if (menu?.classList.contains("show")) renderRightLists();
    });

    window.addEventListener("theone:apps-rebuilt", () => {
      renderPinned();
      if (menu?.classList.contains("show")) renderRightLists();
      syncSettingsShortcut();
    });
  }

  setTimeout(() => {
    try {
      if ($("#startBtn") && $("#startMenu")) init();
    } catch (_) {}
  }, 0);

  return { init, show, renderPinned, renderRightLists };
})();
