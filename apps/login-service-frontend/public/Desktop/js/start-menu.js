window.StartMenu = (function(){
  const { apps, defaultOrder } = window.AppRegistry;
  const { $ , $$ } = window.UI;

  const startBtn = $("#startBtn");
  const menu = $("#startMenu");

  const pinned = $("#smPinned");
  const recentProjects = $("#recentProjects");
  const recentFiles = $("#recentFiles");

  function show(force){
    const on = (typeof force === "boolean") ? force : !menu.classList.contains("show");
    menu.classList.toggle("show", on);
    if (on) renderRightLists();
  }

  function renderPinned(){
    pinned.innerHTML = "";
    defaultOrder.forEach(appId=>{
      const app = apps[appId];
      const el = document.createElement("div");
      el.className = "pinnedItem";
      el.dataset.open = appId;
      el.innerHTML = `<span class="pinnedDot"></span> ${app.title}`;
      el.addEventListener("click", ()=>{
        window.Windows.open(appId);
        show(false);
      });
      pinned.appendChild(el);
    });
  }

  function renderRightLists(){
    // Demo data (你之後可用真 API feed)
    const recent = window.Windows.state.recent || [];
    const projectSeed = [
      { id:"P-2026-CRA-001", name:"CRA Ready Package – EU", owner:"Norton", time:"Today 16:20" },
      { id:"P-IEC62443-A12", name:"IEC 62443-4-2 – Component", owner:"Jeans", time:"Yesterday" },
      { id:"P-EN18031-IOT",  name:"EN 18031 – IoT Device", owner:"Kim", time:"2 days ago" }
    ];

    const fileSeed = [
      { name:"TestPlan_EN18031_v1.docx", meta:"Updated · 10:40" },
      { name:"CRA_Article14_Procedure.pdf", meta:"Viewed · 09:12" },
      { name:"Customer_Garmin_Contract.xlsx", meta:"Opened · Yesterday" }
    ];

    // projects: show app history first then demo projects
    recentProjects.innerHTML = "";
    const historyCards = recent.slice(0,4).map(appId=>{
      const app = apps[appId];
      return {
        title: app ? app.title : appId,
        meta: "Recently opened",
        right: "App"
      };
    });

    [...historyCards, ...projectSeed.map(p=>({
      title: `${p.id} · ${p.name}`,
      meta: `Owner: ${p.owner}`,
      right: p.time
    }))].forEach(item=>{
      const card = document.createElement("div");
      card.className = "smCard";
      card.innerHTML = `
        <div class="smMeta">
          <b>${item.title}</b>
          <small>${item.meta}</small>
        </div>
        <small>${item.right}</small>
      `;
      card.addEventListener("click", ()=>{
        alert("Demo：打開案件/檔案（可接你的 PMS/LIMS 路由）");
        show(false);
      });
      recentProjects.appendChild(card);
    });

    // files
    recentFiles.innerHTML = "";
    fileSeed.forEach(f=>{
      const card = document.createElement("div");
      card.className = "smCard";
      card.innerHTML = `
        <div class="smMeta">
          <b>${f.name}</b>
          <small>${f.meta}</small>
        </div>
        <small>File</small>
      `;
      card.addEventListener("click", ()=>{
        alert("Demo：打開檔案（可接你的文件中心）");
        show(false);
      });
      recentFiles.appendChild(card);
    });
  }

  function bindTabs(){
    $$(".smTab").forEach(tab=>{
      tab.addEventListener("click", ()=>{
        $$(".smTab").forEach(t=>t.classList.remove("active"));
        tab.classList.add("active");
        const which = tab.dataset.tab;
        recentProjects.classList.toggle("hidden", which !== "projects");
        recentFiles.classList.toggle("hidden", which !== "files");
      });
    });
  }

  function bindButtons(){
    $("#smSettingsBtn").addEventListener("click", ()=>{
      window.Windows.open("settings");
      show(false);
    });
    $("#smLogoutBtn").addEventListener("click", ()=>{
      alert("Demo：登出（接 auth/logout）");
      show(false);
    });
    $("#quickCreateProject").addEventListener("click", ()=>{
      alert("Demo：快捷建立案件 Wizard");
      show(false);
    });
  }

  function init(){
    renderPinned();
    bindTabs();
    bindButtons();

    startBtn.addEventListener("click", (e)=>{
      e.stopPropagation();
      show();
    });

    // close when click outside
    window.addEventListener("mousedown", (e)=>{
      if (!e.target.closest("#startMenu") && !e.target.closest("#startBtn")){
        show(false);
      }
    });
  }

  return { init, show, renderRightLists };
})();
