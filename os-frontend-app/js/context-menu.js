window.ContextMenu = (function(){
  const { $ } = window.UI;
  const ctx = $("#ctxMenu");

  function open(x,y){
    ctx.style.left = x + "px";
    ctx.style.top  = y + "px";
    ctx.classList.add("show");
  }
  function close(){
    ctx.classList.remove("show");
  }

  function init(){
    // desktop right click
    $("#desktop").addEventListener("contextmenu", (e)=>{
      e.preventDefault();
      if (e.target.closest(".window") || e.target.closest(".taskbar") || e.target.closest(".icon")) return;
      window.StartMenu.show(false);
      open(e.clientX, e.clientY);
    });

    $("#ctxAdd").addEventListener("click", ()=>{
      close();
      alert("Demo：新增捷徑（可做 icon picker）");
    });

    $("#ctxRefresh").addEventListener("click", ()=>{
      close();
      if (window.DesktopIcons && typeof window.DesktopIcons.autoArrange === "function") {
        window.DesktopIcons.autoArrange();
      } else {
        window.DesktopIcons.render();
      }
    });

    $("#ctxDisplay").addEventListener("click", ()=>{
      close();
      window.Windows.open("settings");
    });

    // close on click elsewhere
    window.addEventListener("mousedown", (e)=>{
      if (!e.target.closest("#ctxMenu")) close();
    });
  }

  return { init };
})();
