/* Fábrica de Reels (/editflow): animações das 3 situações de "Para quem é".
   1) galeria enchendo de vídeos sem editar  2) horas passando na edição  3) editor freela cobrando mais e mais */
(function () {
  "use strict";
  var itens = document.querySelectorAll(".ef-pq__item");
  if (itens.length < 3) return;
  if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return; // fica o estado final

  var pad = function (n) { return (n < 10 ? "0" : "") + n; };
  var brl = function (n) { return "R$ " + n.toLocaleString("pt-BR"); };

  // roda fn(0..1) durante ms; cancela se o token mudou
  var anima = function (ms, tok, fn) {
    return new Promise(function (ok, nao) {
      var t0 = performance.now();
      (function q(agora) {
        if (tok.v !== tok.id) { nao(); return; }
        var p = Math.min(1, (agora - t0) / ms);
        fn(p);
        if (p < 1) requestAnimationFrame(q); else ok();
      })(performance.now());
    });
  };
  var espera = function (ms, tok) {
    return new Promise(function (ok, nao) { setTimeout(function () { tok.v === tok.id ? ok() : nao(); }, ms); });
  };

  /* 1 · galeria enchendo */
  var g = itens[0], gThumbs = g.querySelectorAll(".ef-pq__grade div"), gCont = g.querySelector(".ef-pq__top b"),
      gSem = g.querySelector(".ef-pq__linha span b"), gPct = g.querySelector(".ef-pq__linha > b"), gBar = g.querySelector(".ef-pq__barra i");
  var cicloGaleria = function (tok) {
    var estado = function (p) {
      var n = Math.round(p * gThumbs.length);
      gThumbs.forEach(function (d, i) { d.classList.toggle("ef-v", i < n); });
      gCont.textContent = Math.round(p * 12) + " sem editar";
      gSem.textContent = p < .34 ? "1 semana" : p < .67 ? "2 semanas" : "3 semanas";
      gPct.textContent = Math.round(p * 92) + "% cheio";
      gBar.style.width = (p * 92) + "%";
    };
    estado(0);
    return espera(500, tok).then(function () { return anima(4200, tok, estado); }).then(function () { return espera(2600, tok); });
  };

  /* 2 · tempo subindo */
  var t = itens[1], tHora = t.querySelector(".ef-pq__hora b"), tMin = t.querySelector(".ef-pq__relogio i:last-child"),
      tHor = t.querySelector(".ef-pq__relogio i:first-child"), tPct = t.querySelector(".ef-pq__linha > b"),
      tBar = t.querySelector(".ef-pq__barra i"), tCara = t.querySelector(".ef-pq__top span:last-child");
  var cicloTempo = function (tok) {
    var estado = function (p) {
      var mins = 14 * 60 + p * 240, h = Math.floor(mins / 60) % 24, m = Math.floor(mins % 60);
      tHora.textContent = pad(h) + ":" + pad(m);
      tMin.style.transform = "rotate(" + (m * 6) + "deg)";
      tHor.style.transform = "rotate(" + (((h % 12) + m / 60) * 30) + "deg)";
      tPct.textContent = Math.round(p * 99) + "%";
      tBar.style.width = (p * 99) + "%";
      tCara.textContent = p < .35 ? "🙂" : p < .7 ? "😐" : "😩";
    };
    estado(0);
    return espera(500, tok).then(function () { return anima(4800, tok, estado); }).then(function () { return espera(2400, tok); });
  };

  /* 3 · freela cobrando mais e mais */
  var f = itens[2], fChips = f.querySelectorAll(".ef-pq__precos span"), fTot = f.querySelector(".ef-pq__linha > b");
  var cicloFreela = function (tok) {
    var estado = function (n) {
      fChips.forEach(function (c, i) { c.classList.toggle("ef-v", i < n); });
      fTot.textContent = brl(n * 150);
      fTot.classList.remove("ef-sobe"); void fTot.offsetWidth; if (n) fTot.classList.add("ef-sobe");
    };
    estado(0);
    var p = espera(600, tok);
    for (var k = 1; k <= fChips.length; k++) (function (k) {
      p = p.then(function () { estado(k); return espera(k < 4 ? 650 : 480, tok); });
    })(k);
    return p.then(function () { return espera(2400, tok); });
  };

  var liga = function (el, ciclo, antes) {
    el.classList.add("ef-anim");
    var tok = { v: 0, id: 0 };
    var roda = function () {
      var id = ++tok.v; tok.id = id;
      ciclo(tok).then(function () { if (tok.v === id) roda(); }, function () {});
    };
    if (!("IntersectionObserver" in window)) { roda(); return; }
    new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) { if (!el._rodando) { el._rodando = true; roda(); } }
        else if (el._rodando) { el._rodando = false; tok.v++; }
      });
    }, { threshold: 0.5 }).observe(el);
  };
  liga(g, cicloGaleria); liga(t, cicloTempo); liga(f, cicloFreela);
})();
