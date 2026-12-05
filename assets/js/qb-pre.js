/* No modo de teste (/q.html?previa=...) nada vai para o Pixel, Analytics ou painel. Roda antes do main.js. */
(function () {
  "use strict";
  var C = window.SITE_CONFIG || {};
  if (!/[?&]previa=/.test(location.search)) return;
  C.painel = { ativo: false };
  if (C.tracking) { C.tracking.metaPixelId = ""; C.tracking.gaId = ""; }
})();
