window.UI = (function(){
  const $ = (s, r=document) => r.querySelector(s);
  const $$ = (s, r=document) => Array.from(r.querySelectorAll(s));

  function clamp(n, min, max){ return Math.max(min, Math.min(max, n)); }
  function cssVar(name){ return getComputedStyle(document.documentElement).getPropertyValue(name).trim(); }

  function snap(x,y){
    const gx = parseInt(cssVar("--gridX") || "112", 10);
    const gy = parseInt(cssVar("--gridY") || "104", 10);
    return { x: Math.round(x/gx)*gx, y: Math.round(y/gy)*gy };
  }

  return { $, $$, clamp, cssVar, snap };
})();
