/* Oferta: o preço cai de 197 para 47 quando a seção aparece */
(function () {
  "use strict";
  var caixa = document.querySelector(".ef-of"), alvo = document.querySelector("#ef-preco-grande b");
  if (!caixa || !alvo) return;
  if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var DE = 197, PARA = 47, MS = 2200, rod = 0;
  var cai = function () {
    var id = ++rod, t0 = performance.now();
    alvo.textContent = DE;
    setTimeout(function () {
      (function q(agora) {
        if (id !== rod) return;
        var p = Math.min(1, (agora - t0 - 400) / MS), e = 1 - Math.pow(1 - Math.max(0, p), 3);
        alvo.textContent = Math.round(DE + (PARA - DE) * e);
        if (p < 1) requestAnimationFrame(q);
      })(performance.now());
    }, 400);
  };
  if (!("IntersectionObserver" in window)) return;
  var visto = false;
  new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (e.isIntersecting && !visto) { visto = true; cai(); }
      else if (!e.isIntersecting && visto) { visto = false; rod++; alvo.textContent = PARA; }
    });
  }, { threshold: 0.55 }).observe(document.querySelector(".ef-of__preco2") || caixa);
})();
