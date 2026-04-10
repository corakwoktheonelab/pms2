window.Clock = (function(){
  const { $ } = window.UI;

  function tick(){
    const d = new Date();
    const pad = n => String(n).padStart(2,"0");
    const hh = pad(d.getHours());
    const mm = pad(d.getMinutes());
    const date = `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
    $("#clock").innerHTML = `${hh}:${mm}<br><span style="font-weight:900">${date}</span>`;
  }

  function init(){
    tick();
    setInterval(tick, 1000);
  }

  return { init };
})();
