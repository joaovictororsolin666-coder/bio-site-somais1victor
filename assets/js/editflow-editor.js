/* Fábrica de Reels (/editflow): animação "Veja como funciona na prática".
   Um vídeo real (12 s) é editado na linha do tempo: acha as pausas, cola as falas e escreve a legenda. */
(function () {
  "use strict";
  var raiz = document.getElementById("ef-ed2");
  if (!raiz) return;

  var DUR = 12;
  var SEGS = [
    { a: 0, b: 1.0 }, { a: 1.0, b: 1.49, p: 1 }, { a: 1.49, b: 5.13 }, { a: 5.13, b: 5.56, p: 1 }, { a: 5.56, b: 12 }
  ];
  var PRONTO = 0;
  SEGS.forEach(function (s) { if (!s.p) PRONTO += s.b - s.a; });
  // legendas (tempo no vídeo bruto): grupos curtos de palavras
  var LEGS = [
    [0.42, 1.0, "prontos."], [1.42, 2.12, "E o interessante"], [2.12, 3.0, "é que ela vai"], [3.0, 3.76, "muito além"],
    [3.76, 4.82, "conversar com você."], [5.46, 6.66, "Uma das funcionalidades"], [6.66, 7.44, "que eu mais gostei"],
    [7.44, 8.06, "são as skills."], [8.28, 8.96, "Você pode utilizar"], [8.96, 9.68, "competências"], [9.68, 10.32, "que já estão"],
    [10.32, 10.88, "disponíveis"], [10.88, 11.72, "ou criar suas"]
  ];
  var ONDA = [60,36,58,9,13,68,14,1,2,1,0,5,87,43,100,61,24,52,27,38,58,89,41,24,33,65,40,28,13,42,17,23,56,14,47,17,69,19,51,17,3,5,1,0,29,62,85,15,48,41,51,23,79,7,57,81,47,78,16,64,47,61,24,5,79,22,34,31,57,23,31,43,34,29,64,22,29,18,11,39,63,3,47,3,23,45,33,31,7,58,12,57,23,40,17,47];
  var PEDIDO = "Corte as pausas e tire os silêncios.";
  var BRUTO = "assets/img/editflow/editor-bruto.mp4", PRON = "assets/img/editflow/editor-pronto.mp4";

  var $ = function (s) { return raiz.querySelector(s); };
  var trkV = $('[data-f="video"] .ef-ed2__trk'), trkL = $('[data-f="leg"] .ef-ed2__trk'), trkA = $('[data-f="audio"] .ef-ed2__trk');
  var cabeca = $(".ef-ed2__cabeca"), txt = $(".ef-ed2__txt"), env = $(".ef-ed2__env"), dur = $(".ef-ed2__dur b"),
      video = $(".ef-ed2__tela video"), legTela = $(".ef-ed2__leg"), passos = raiz.querySelectorAll(".ef-ed2__passos li");
  // legenda no estilo dos títulos da página: texto em negrito e a última palavra em itálico dentro da caixa roxa
  var legHtml = function (s) {
    var m = s.match(/^(.*?)(\S+)$/);
    return m ? m[1] + "<i>" + m[2] + "</i>" : s;
  };
  var fmt = function (x) { return x.toFixed(1).replace(".", ",") + " s"; };

  // ── monta as faixas ──
  var segsV = [], segsA = [];
  SEGS.forEach(function (s, i) {
    var d = s.b - s.a;
    var v = document.createElement("div");
    v.className = "ef-ed2__seg" + (s.p ? " ef-ed2__seg--p" : "");
    v.style.cssText = "flex-grow:" + d + ";--w:" + (DUR / d * 100) + "%;--x:" + (s.a / (DUR - d) * 100) + "%";
    if (s.p) v.innerHTML = "<em>🔇 " + fmt(d) + "</em>";
    trkV.appendChild(v); segsV.push(v);
    var a = document.createElement("div");
    a.className = "ef-ed2__seg" + (s.p ? " ef-ed2__seg--p" : "");
    a.style.cssText = "flex-grow:" + d;
    segsA.push(a); trkA.appendChild(a);
  });
  ONDA.forEach(function (h, i) {
    var t = (i + .5) * DUR / ONDA.length, k = 0;
    for (var j = 0; j < SEGS.length; j++) if (t >= SEGS[j].a && t < SEGS[j].b) { k = j; break; }
    var b = document.createElement("span");
    b.style.height = Math.max(6, h) + "%";
    segsA[k].appendChild(b);
  });
  var tp = function (t) { // tempo do bruto -> tempo do vídeo pronto
    var c = 0;
    SEGS.forEach(function (s) { if (s.p) c += Math.max(0, Math.min(t, s.b) - s.a); });
    return t - c;
  };
  var chips = LEGS.map(function (l) {
    var c = document.createElement("span");
    var a = tp(l[0]), b = tp(l[1]);
    c.style.cssText = "left:" + (a / PRONTO * 100) + "%;width:calc(" + ((b - a) / PRONTO * 100) + "% - 2px)";
    c.textContent = l[2];
    trkL.appendChild(c);
    return { el: c, a: a, b: b, txt: l[2] };
  });

  // ── controle ──
  var token = 0, semMov = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var vivo = function (r) { return r === token; };
  var esp = function (ms, r) {
    return new Promise(function (ok, nao) { setTimeout(function () { vivo(r) ? ok() : nao("parou"); }, ms); });
  };
  var rodaTempo = function (ms, r, fn) { // chama fn(0..1) a cada quadro
    return new Promise(function (ok, nao) {
      var t0 = performance.now();
      (function q(agora) {
        if (!vivo(r)) { nao("parou"); return; }
        var p = Math.min(1, (agora - t0) / ms);
        fn(p);
        if (p < 1) requestAnimationFrame(q); else ok();
      })(performance.now());
    });
  };
  var setCabeca = function (f) { cabeca.style.left = (f * 100) + "%"; };
  var setPasso = function (n, est) { passos[n - 1].className = est || ""; };
  var tocar = function (src) {
    if (video.getAttribute("data-src") !== src) { video.src = src; video.setAttribute("data-src", src); }
    video.currentTime = 0;
    var p = video.play(); if (p && p.catch) p.catch(function () {});
  };

  var zera = function () {
    segsV.concat(segsA).forEach(function (s) { s.classList.remove("ef-fora", "ef-achou"); });
    chips.forEach(function (c) { c.el.classList.remove("ef-on"); });
    passos.forEach(function (li) { li.className = ""; });
    txt.textContent = ""; env.classList.remove("ef-pronto", "ef-clica");
    legTela.textContent = ""; legTela.classList.remove("ef-on");
    dur.textContent = fmt(DUR); setCabeca(0);
    cabeca.classList.remove("ef-ativa"); raiz.classList.remove("ef-pronto");
    tocar(BRUTO);
  };

  var roteiro = function (r) {
    zera();
    return esp(500, r)
      .then(function () { // 1. pedido
        var i = 0;
        env.classList.add("ef-pronto");
        return new Promise(function (ok, nao) {
          (function l() {
            if (!vivo(r)) { nao("parou"); return; }
            if (i >= PEDIDO.length) { ok(); return; }
            txt.textContent = PEDIDO.slice(0, ++i);
            setTimeout(l, 38);
          })();
        });
      })
      .then(function () { env.classList.add("ef-clica"); return esp(350, r); })
      .then(function () { env.classList.remove("ef-clica"); env.classList.remove("ef-pronto"); return esp(350, r); })
      .then(function () { // 2. acha as pausas
        setPasso(1, "ef-ativo"); cabeca.classList.add("ef-ativa");
        return rodaTempo(3200, r, function (p) {
          var t = p * DUR; setCabeca(p);
          SEGS.forEach(function (s, i) { if (s.p && t >= s.a + (s.b - s.a) * .5) { segsV[i].classList.add("ef-achou"); segsA[i].classList.add("ef-achou"); } });
        });
      })
      .then(function () { setPasso(1, "ef-feito"); return esp(650, r); })
      .then(function () { // 3. cola as falas
        setPasso(2, "ef-ativo");
        segsV.concat(segsA).forEach(function (s) { if (s.classList.contains("ef-ed2__seg--p")) s.classList.add("ef-fora"); });
        setCabeca(0);
        return rodaTempo(900, r, function (p) { dur.textContent = fmt(DUR - (DUR - PRONTO) * p); });
      })
      .then(function () { return esp(450, r); })
      .then(function () { setPasso(2, "ef-feito"); return esp(500, r); })
      .then(function () { // 4. escreve a legenda
        setPasso(3, "ef-ativo"); raiz.classList.add("ef-pronto"); tocar(PRON);
        var ult = -1;
        return rodaTempo(PRONTO * 1000, r, function (p) {
          var t = p * PRONTO; setCabeca(p);
          var atual = -1;
          chips.forEach(function (c, i) { if (t >= c.a) { c.el.classList.add("ef-on"); if (t < c.b) atual = i; } });
          if (atual !== ult) {
            ult = atual;
            legTela.innerHTML = atual >= 0 ? legHtml(chips[atual].txt) : "";
            legTela.classList.toggle("ef-on", atual >= 0);
          }
        });
      })
      .then(function () { setPasso(3, "ef-feito"); cabeca.classList.remove("ef-ativa"); return esp(2600, r); });
  };

  var rodando = false;
  var iniciar = function () {
    var r = ++token; rodando = true;
    roteiro(r).then(function () { if (vivo(r)) iniciar(); }, function () {});
  };
  var parar = function () { token++; rodando = false; };

  if (semMov) { // sem animação: mostra o resultado final
    zera();
    segsV.concat(segsA).forEach(function (s) { if (s.classList.contains("ef-ed2__seg--p")) s.classList.add("ef-fora"); });
    chips.forEach(function (c) { c.el.classList.add("ef-on"); });
    passos.forEach(function (li) { li.className = "ef-feito"; });
    txt.textContent = PEDIDO; dur.textContent = fmt(PRONTO); raiz.classList.add("ef-pronto");
    video.src = PRON; video.setAttribute("data-src", PRON);
    return;
  }
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { if (!rodando) iniciar(); } else if (rodando) { parar(); } });
    }, { threshold: 0.35 }).observe(raiz);
  } else iniciar();
})();
