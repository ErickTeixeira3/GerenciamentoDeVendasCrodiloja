// Script anti-flash do tema (F8-T05: externo ao index.html para permitir CSP sem 'unsafe-inline' em script-src).
(function () {
  var theme = localStorage.getItem('crodiloja_theme') === 'dark' ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', theme);
  var meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute('content', theme === 'dark' ? '#0b0f19' : '#f8fafc');
  }
})();
