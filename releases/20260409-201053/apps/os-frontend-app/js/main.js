(function(){
  function buildSearchMap() {
    const reg = window.AppRegistry;
    const ids = Array.isArray(reg?.defaultOrder) ? reg.defaultOrder : [];
    const aliases = {
      clients: ["客戶", "customer", "customers", "clients"],
      services: ["服務", "service", "services", "tenant management"],
      "tenant-personal": ["個人", "個人資料", "profile", "my profile", "personal", "tenant personal"],
      "login-history": ["登入紀錄", "login history", "history", "audit"],
      "tenant-registration-form": ["註冊", "registration", "tenant registration", "register"],
      "tenant-registry": ["租戶", "tenant", "registry"],
      "tenant-user-approvals": ["審批", "approval", "approvals"],
      "tenant-licenses": ["授權", "license", "licenses"],
      "central-admin": ["中央", "系統管理", "admin", "central"],
      "system-monitor": ["監控", "健康", "monitor", "health", "topology"],
      "cra-reporting": ["cra", "reporting", "cra reporting", "通報", "通報中心"],
      settings: ["系統", "設定", "settings", "security", "display"],
      LIMS: ["lims", "項目管理", "project"],
      DailyReport: ["日報", "daily report", "report"],
      PMSOperationPulse: ["案件圖表", "operation pulse", "pulse", "analytics"],
      "ui-playground": ["ui", "playground", "design"],
    };

    return ids.map((id) => {
      const title = String(reg?.getTitle?.(id) || reg?.apps?.[id]?.title || id).toLowerCase();
      const badge = String(reg?.getBadge?.(id) || reg?.apps?.[id]?.badge || "").toLowerCase();
      const extra = Array.isArray(aliases[id]) ? aliases[id] : [];
      return {
        id,
        k: [title, badge, ...extra].map((value) => String(value || "").toLowerCase()).filter(Boolean),
      };
    });
  }

  // init theme
  document.body.dataset.theme = window.StorageX.getTheme();

  // render desktop icons
  window.DesktopIcons.render();

  // init start menu
  window.StartMenu.init();

  // init context menu
  window.ContextMenu.init();

  // init clock
  window.Clock.init();

  // theme toggle (tray)
  const trayTheme = document.getElementById("trayTheme");
  function syncThemeBtn(){
    trayTheme.textContent = (document.body.dataset.theme === "theone-dark") ? "☀" : "☾";
  }
  syncThemeBtn();

  trayTheme.addEventListener("click", ()=>{
    const next = (document.body.dataset.theme === "theone-light") ? "theone-dark" : "theone-light";
    document.body.dataset.theme = next;
    window.StorageX.setTheme(next);
    syncThemeBtn();
    window.dispatchEvent(new CustomEvent("theone:theme", { detail: { theme: next } }));
  });

  // global search
  document.getElementById("globalSearch").addEventListener("keydown", (e)=>{
    if (e.key !== "Enter") return;
    const q = e.target.value.trim().toLowerCase();
    if (!q) return;
    const searchMap = buildSearchMap();
    const hit = searchMap.find(x => x.k.some(k => q.includes(k)));
    if (hit){
      window.Windows.open(hit.id);
      e.target.value = "";
    } else {
      alert("找不到相符功能（Demo）");
    }
  });
})();


  // Wallpaper preset toggle (Alt+W): soft <-> clear
  const body = document.body;
  if (!body.classList.contains("wall-soft") && !body.classList.contains("wall-clear")){
    body.classList.add("wall-soft"); // default
  }

  window.addEventListener("keydown", (e)=>{
    if (e.altKey && (e.key.toLowerCase() === "w")){
      if (body.classList.contains("wall-soft")){
        body.classList.remove("wall-soft");
        body.classList.add("wall-clear");
      } else {
        body.classList.remove("wall-clear");
        body.classList.add("wall-soft");
      }
    }
  });
