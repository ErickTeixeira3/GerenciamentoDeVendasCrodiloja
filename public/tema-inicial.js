// Script anti-flash do tema (F8-T05: externo ao index.html para permitir CSP sem 'unsafe-inline' em script-src).
(function () {
  var theme = localStorage.getItem('crodiloja_theme') || 'light';
  document.documentElement.setAttribute('data-theme', theme);
})();
