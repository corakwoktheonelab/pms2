(function () {
  'use strict';

  function isHomePage() {
    var path = (window.location.pathname || '').toLowerCase();
    return path.endsWith('/index.html') || path === '/' || path.endsWith('/frontend/');
  }

  if (isHomePage()) {
    return;
  }

  function init() {
    var style = document.createElement('style');
    style.textContent = [
      '.home-fab{',
      '  position:fixed;',
      '  left:20px;',
      '  bottom:20px;',
      '  width:56px;',
      '  height:56px;',
      '  border:none;',
      '  border-radius:9999px;',
      '  background:linear-gradient(145deg,#14366f 0%, #0f2b5b 55%, #0b2248 100%);',
      '  color:#fff;',
      '  font-size:24px;',
      '  line-height:1;',
      '  display:flex;',
      '  align-items:center;',
      '  justify-content:center;',
      '  cursor:pointer;',
      '  box-shadow:0 8px 20px rgba(8,22,50,.35), inset 0 1px 0 rgba(255,255,255,.2);',
      '  z-index:110;',
      '  transition:transform .12s ease, box-shadow .12s ease, background .12s ease;',
      '}',
      '.home-fab svg{',
      '  width:22px;',
      '  height:22px;',
      '  stroke:#ffffff;',
      '  stroke-width:2.1;',
      '  fill:none;',
      '  stroke-linecap:round;',
      '  stroke-linejoin:round;',
      '  filter:drop-shadow(0 1px 1px rgba(0,0,0,.25));',
      '}',
      '.home-fab:hover{',
      '  background:linear-gradient(145deg,#1f4f9e 0%, #1a4590 55%, #12346f 100%);',
      '  transform:translateY(-1px);',
      '  box-shadow:0 10px 24px rgba(8,22,50,.4), inset 0 1px 0 rgba(255,255,255,.24);',
      '}',
      '.home-fab:active{',
      '  transform:translateY(0);',
      '}',
      '.home-fab:focus-visible{',
      '  outline:2px solid #93c5fd;',
      '  outline-offset:2px;',
      '}',
      '@media print{',
      '  .home-fab{display:none !important;}',
      '}',
    ].join('');

    document.head.appendChild(style);

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'home-fab';
    btn.setAttribute('aria-label', 'Back to Home');
    btn.title = 'Back to Home';
    btn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11.5L12 4l9 7.5"></path><path d="M6.5 10.5V20h11V10.5"></path><path d="M10 20v-5h4v5"></path></svg>';
    btn.addEventListener('click', function () {
      window.location.href = 'index.html';
    });

    document.body.appendChild(btn);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
