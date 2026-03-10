(function(){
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
  const searchMap = [
    { k:["客戶","customer","clients"], id:"clients" },
    { k:["服務","service","services"], id:"services" },
    { k:["使用者","用户","user","users","account"], id:"users" },
    { k:["中央","系統管理","admin","central"], id:"central-admin" },
    { k:["監控","健康","monitor","health","topology"], id:"system-monitor" },
    { k:["系統","設定","settings","security","display"], id:"settings" },
  ];
  document.getElementById("globalSearch").addEventListener("keydown", (e)=>{
    if (e.key !== "Enter") return;
    const q = e.target.value.trim().toLowerCase();
    if (!q) return;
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
