/* Fábrica de Reels (/fabrica): animação "Veja como funciona na prática".
   Dois modos que a pessoa alterna no seletor:
   - "Com o meu rosto": um vídeo real (12 s) é editado na linha do tempo: acha as pausas, cola as falas e escreve a legenda.
   - "Sem aparecer": só animação: a IA escreve o roteiro, cria a animação cena por cena e põe legenda e som. */
(function () {
  "use strict";
  var raiz = document.getElementById("ef-ed2");
  if (!raiz) return;

  var P = "assets/img/editflow/";
  var ONDA = [60,36,58,9,13,68,14,1,2,1,0,5,87,43,100,61,24,52,27,38,58,89,41,24,33,65,40,28,13,42,17,23,56,14,47,17,69,19,51,17,3,5,1,0,29,62,85,15,48,41,51,23,79,7,57,81,47,78,16,64,47,61,24,5,79,22,34,31,57,23,31,43,34,29,64,22,29,18,11,39,63,3,47,3,23,45,33,31,7,58,12,57,23,40,17,47];

  var MODOS = {
    rosto: {
      anim: false, DUR: 12,
      // trechos do vídeo bruto: p = pausa que a IA tira
      SEGS: [{ a: 0, b: 1.0 }, { a: 1.0, b: 1.49, p: 1 }, { a: 1.49, b: 5.13 }, { a: 5.13, b: 5.56, p: 1 }, { a: 5.56, b: 12 }],
      // legendas (tempo no vídeo bruto): grupos curtos de palavras
      LEGS: [
        [0.42, 1.0, "prontos."], [1.42, 2.12, "E o interessante"], [2.12, 3.0, "é que ela vai"], [3.0, 3.76, "muito além"],
        [3.76, 4.82, "conversar com você."], [5.46, 6.66, "Uma das funcionalidades"], [6.66, 7.44, "que eu mais gostei"],
        [7.44, 8.06, "são as skills."], [8.28, 8.96, "Você pode utilizar"], [8.96, 9.68, "competências"], [9.68, 10.32, "que já estão"],
        [10.32, 10.88, "disponíveis"], [10.88, 11.72, "ou criar suas"]
      ],
      PEDIDO: "Corte as pausas e tire os silêncios.",
      BRUTO: P + "editor-bruto.mp4", PRON: P + "editor-pronto.mp4", POSTER: P + "editor-poster.webp",
      PASSOS: [["Acha as pausas", "Cada silêncio sai do vídeo"], ["Cola as falas", "Uma emenda na outra, sem vazio"], ["Escreve a legenda", "Cada palavra na hora que você fala"]]
    },
    anim: {
      anim: true, DUR: 12,
      // cenas da animação (a legenda já vem escrita no próprio vídeo)
      SEGS: [{ a: 0, b: 2.3 }, { a: 2.3, b: 5.1 }, { a: 5.1, b: 7.7 }, { a: 7.7, b: 12 }],
      LEGS: [
        [0, 1.2, "Como fazer"], [1.2, 2.3, "postar um vídeo por"], [2.3, 4.0, "dia enquanto você dorme"], [4.0, 5.1, "tudo"],
        [5.1, 6.3, "a configuração"], [6.3, 7.7, "cinco minutos"], [7.7, 9.0, "Passo um"], [9.0, 10.1, "instale"], [10.1, 12, "Fábrica de Reels"]
      ],
      PEDIDO: "Faça um vídeo sobre postar todo dia, sem eu aparecer.",
      VIDEO: P + "editor-anim.mp4", POSTER: P + "editor-anim-poster.webp",
      PASSOS: [["Escreve o roteiro", "A história e as falas, já prontas"], ["Cria a animação", "Cena por cena, sem você na câmera"], ["Põe legenda e som", "Palavra por palavra, com efeitos"]]
    }
  };

  var $ = function (s) { return raiz.querySelector(s); };
  var trkV = $('[data-f="video"] .ef-ed2__trk'), trkL = $('[data-f="leg"] .ef-ed2__trk'), trkA = $('[data-f="audio"] .ef-ed2__trk');
  var cabeca = $(".ef-ed2__cabeca"), txt = $(".ef-ed2__txt"), env = $(".ef-ed2__env"), dur = $(".ef-ed2__dur b"),
      video = $(".ef-ed2__tela video"), legTela = $(".ef-ed2__leg"), passos = raiz.querySelectorAll(".ef-ed2__passos li");
  var botoes = document.querySelectorAll(".ef-ed2__modo");
  // legenda no estilo dos títulos da página: texto em negrito e a última palavra em itálico dentro da caixa roxa
  var legHtml = function (s) {
    var m = s.match(/^(.*?)(\S+)$/);
    return m ? m[1] + "<i>" + m[2] + "</i>" : s;
  };
  var fmt = function (x) { return x.toFixed(1).replace(".", ",") + " s"; };

  var M = MODOS.rosto, nomeModo = "rosto", DUR = 12, SEGS = [], LEGS = [], PRONTO = 0;
  var segsV = [], segsA = [], chips = [];

  var tp = function (t) { // tempo do bruto -> tempo do vídeo pronto
    var c = 0;
    SEGS.forEach(function (s) { if (s.p) c += Math.max(0, Math.min(t, s.b) - s.a); });
    return t - c;
  };

  // ── monta as faixas do modo escolhido ──
  var monta = function (nome) {
    nomeModo = nome; M = MODOS[nome]; DUR = M.DUR; SEGS = M.SEGS; LEGS = M.LEGS;
    PRONTO = 0; SEGS.forEach(function (s) { if (!s.p) PRONTO += s.b - s.a; });
    raiz.classList.toggle("ef-anim", M.anim);
    trkV.innerHTML = ""; trkL.innerHTML = ""; trkA.innerHTML = "";
    segsV = []; segsA = [];
    SEGS.forEach(function (s) {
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
    chips = LEGS.map(function (l) {
      var c = document.createElement("span");
      var a = tp(l[0]), b = tp(l[1]);
      c.style.cssText = "left:" + (a / PRONTO * 100) + "%;width:calc(" + ((b - a) / PRONTO * 100) + "% - 2px)";
      c.textContent = l[2];
      trkL.appendChild(c);
      return { el: c, a: a, b: b, txt: l[2] };
    });
    // textos dos passos e poster do vídeo
    passos.forEach(function (li, i) {
      li.querySelector("b").textContent = M.PASSOS[i][0];
      li.querySelector("small").textContent = M.PASSOS[i][1];
    });
    video.poster = M.POSTER;
    botoes.forEach(function (b) { b.setAttribute("aria-selected", String(b.getAttribute("data-modo") === nome)); });
  };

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
  var tocar = function (src, parado) {
    if (video.getAttribute("data-src") !== src) { video.src = src; video.setAttribute("data-src", src); }
    video.currentTime = 0;
    if (parado) { video.pause(); return; }
    var p = video.play(); if (p && p.catch) p.catch(function () {});
  };
  var origem = function () { return M.anim ? M.VIDEO : M.BRUTO; };

  var zera = function () {
    segsV.concat(segsA).forEach(function (s) {
      s.classList.remove("ef-fora", "ef-achou", "ef-vivo");
      s.classList.toggle("ef-oculto", M.anim);
    });
    chips.forEach(function (c) { c.el.classList.remove("ef-on"); });
    passos.forEach(function (li) { li.className = ""; });
    txt.textContent = ""; env.classList.remove("ef-pronto", "ef-clica");
    legTela.innerHTML = ""; legTela.classList.remove("ef-on");
    dur.textContent = fmt(DUR); setCabeca(0);
    cabeca.classList.remove("ef-ativa"); raiz.classList.remove("ef-pronto");
    tocar(origem(), M.anim);
  };

  var digita = function (r) { // o pedido aparece digitado e é enviado
    var i = 0, PEDIDO = M.PEDIDO;
    env.classList.add("ef-pronto");
    return new Promise(function (ok, nao) {
      (function l() {
        if (!vivo(r)) { nao("parou"); return; }
        if (i >= PEDIDO.length) { ok(); return; }
        txt.textContent = PEDIDO.slice(0, ++i);
        setTimeout(l, 38);
      })();
    }).then(function () { env.classList.add("ef-clica"); return esp(350, r); })
      .then(function () { env.classList.remove("ef-clica"); env.classList.remove("ef-pronto"); return esp(350, r); });
  };

  // ── roteiro do modo "com o meu rosto" ──
  var roteiroRosto = function (r) {
    zera();
    return esp(500, r)
      .then(function () { return digita(r); })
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
        setPasso(3, "ef-ativo"); raiz.classList.add("ef-pronto"); tocar(M.PRON);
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

  // ── roteiro do modo "sem aparecer" (só animação) ──
  var revela = function (lista, ms, r, classe) { // mostra os itens um a um
    var n = lista.length, feitos = 0;
    return rodaTempo(ms, r, function (p) {
      var ate = Math.min(n, Math.ceil(p * n));
      while (feitos < ate) { lista[feitos].classList.add(classe); feitos++; }
    });
  };
  var roteiroAnim = function (r) {
    zera();
    return esp(500, r)
      .then(function () { return digita(r); })
      .then(function () { // 1. escreve o roteiro: as falas aparecem na faixa de legenda
        setPasso(1, "ef-ativo");
        return revela(chips.map(function (c) { return c.el; }), 1700, r, "ef-on");
      })
      .then(function () { setPasso(1, "ef-feito"); return esp(550, r); })
      .then(function () { // 2. cria a animação: as cenas aparecem uma a uma
        setPasso(2, "ef-ativo");
        return revela(segsV, 1400, r, "ef-vivo");
      })
      .then(function () { segsV.forEach(function (s) { s.classList.remove("ef-oculto"); }); return esp(500, r); })
      .then(function () { setPasso(2, "ef-feito"); return esp(550, r); })
      .then(function () { // 3. legenda e som: o vídeo toca, já com a legenda escrita nele
        setPasso(3, "ef-ativo"); raiz.classList.add("ef-pronto"); cabeca.classList.add("ef-ativa");
        segsA.forEach(function (s) { s.classList.remove("ef-oculto"); });
        tocar(M.VIDEO);
        return rodaTempo(DUR * 1000, r, function (p) { setCabeca(p); });
      })
      .then(function () { setPasso(3, "ef-feito"); cabeca.classList.remove("ef-ativa"); return esp(2600, r); });
  };

  var rodando = false, visivel = false;
  var roteiro = function (r) { return M.anim ? roteiroAnim(r) : roteiroRosto(r); };
  var iniciar = function () {
    var r = ++token; rodando = true;
    roteiro(r).then(function () { if (vivo(r)) iniciar(); }, function () {});
  };
  var parar = function () { token++; rodando = false; };

  // quem usa "reduzir movimento" vê direto o resultado final de cada modo
  var estatico = function () {
    zera();
    segsV.concat(segsA).forEach(function (s) {
      s.classList.remove("ef-oculto");
      if (s.classList.contains("ef-ed2__seg--p")) s.classList.add("ef-fora");
    });
    chips.forEach(function (c) { c.el.classList.add("ef-on"); });
    passos.forEach(function (li) { li.className = "ef-feito"; });
    txt.textContent = M.PEDIDO; dur.textContent = fmt(PRONTO); raiz.classList.add("ef-pronto");
    var fim = M.anim ? M.VIDEO : M.PRON;
    video.src = fim; video.setAttribute("data-src", fim); video.pause();
  };

  // ── seletor de modo ──
  botoes.forEach(function (b) {
    b.addEventListener("click", function () {
      var nome = b.getAttribute("data-modo");
      if (nome === nomeModo) return;
      parar(); monta(nome);
      if (semMov) estatico(); else { zera(); if (visivel) iniciar(); }
    });
  });

  monta("rosto");
  if (semMov) { estatico(); return; }
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        visivel = e.isIntersecting;
        if (e.isIntersecting) { if (!rodando) iniciar(); } else if (rodando) { parar(); }
      });
    }, { threshold: 0.35 }).observe(raiz);
  } else { visivel = true; iniciar(); }
})();
