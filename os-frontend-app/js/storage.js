window.StorageX = (function(){
  const LS = {
    ICONS_POS: "theone_lims_icon_pos_v7",
    ICONS_LAYOUT_SIG: "theone_lims_icon_layout_sig_v2",
    RECENT: "theone_lims_recent_v2",
    THEME: "theone_lims_theme_v2"
  };

  function getJSON(key, fallback){
    try{ return JSON.parse(localStorage.getItem(key) || JSON.stringify(fallback)); }
    catch{ return fallback; }
  }

  function setJSON(key, value){
    localStorage.setItem(key, JSON.stringify(value));
  }

  function getTheme(){
    const t = localStorage.getItem(LS.THEME);
    return (t === "theone-dark" || t === "theone-light") ? t : "theone-light";
  }

  function setTheme(t){
    localStorage.setItem(LS.THEME, t);
  }

  return { LS, getJSON, setJSON, getTheme, setTheme };
})();
