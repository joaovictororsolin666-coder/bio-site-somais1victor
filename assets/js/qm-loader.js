/* ==========================================================================
   Cópia editável do quiz do MPV (/quiz-copia). Usa o MESMO motor e visual do /quiz
   (quiz.js + quiz.css); só os textos, imagens, preço e links vêm do /painel-quiz.
     #editor        prévia dentro do editor (lê os dados da janela de cima)
     ?previa=id     rascunho guardado neste navegador
     ?s=endereco    versão publicada
   A cópia não envia nada para o /painel.
   ========================================================================== */
(function () {
  "use strict";

  var C = window.SITE_CONFIG || {};
  var params = new URLSearchParams(location.search);
  var noEditor = location.hash === "#editor" && window.parent !== window;
  var previa = params.get("previa"), slug = params.get("s");
  var app = document.getElementById("app");

  function aviso(t) { app.innerHTML = '<p class="qz-text" style="padding:40px 16px;text-align:center"></p>'; app.firstChild.textContent = t; }

  // Os textos podem ter só estas marcas (as mesmas que o quiz usa); todo o resto vira texto comum
  function limpar(v, chave) {
    if (Array.isArray(v)) return v.map(function (x) { return limpar(x, chave); });
    if (v && typeof v === "object") {
      var o = {};
      Object.keys(v).forEach(function (k) { o[k] = limpar(v[k], k); });
      return o;
    }
    if (typeof v !== "string") return v;
    if (/^(src|image|avatar|logo)$|covers/.test(chave || "") && /^\s*(javascript|vbscript):/i.test(v)) return "";
    return v.replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")
      .replace(/&lt;span class=&quot;hl&quot;&gt;/g, '<span class="hl">')
      .replace(/&lt;(\/?(?:span|strong|b|em|s|mark)|br\s?\/?)&gt;/g, "<$1>");
  }

  function link(u) { return /^https:\/\//i.test(u || "") ? u : ""; }

  function script(src, depois) {
    var s = document.createElement("script");
    s.src = src;
    s.onload = depois || null;
    document.body.appendChild(s);
  }

  function abrir(quiz, teste) {
    if (!quiz || quiz.motor !== "original" || !quiz.dados) return aviso("Esse quiz não usa o modelo do MPV.");
    var D = limpar(quiz.dados);
    var chave = "vg_qb_" + (teste ? "teste_" : "") + String(quiz.id).replace(/[^a-z0-9-]/g, "");
    D.id = chave;
    D.painel = false;
    document.title = quiz.nome;

    var preco = quiz.preco || {}, links = quiz.links || {};
    [C.oferta, C.ofertaNeon].forEach(function (p) {
      if (!p) return;
      ["precoDe", "precoVista", "parcelas"].forEach(function (k) { if (preco[k]) p[k] = limpar(preco[k]); });
    });
    if (C.ofertaCakto) ["precoDe", "precoVista"].forEach(function (k) { if (preco[k]) C.ofertaCakto[k] = limpar(preco[k]); });
    C.links = C.links || {};
    if (link(links.brasil) && C.links.testeCheckout) C.links.testeCheckout.link = links.brasil;
    if (link(links.fora)) C.links.checkoutMPR = links.fora;

    if (teste) {
      C.painel = { ativo: false };
      if (C.tracking) { C.tracking.metaPixelId = ""; C.tracking.gaId = ""; }
    }

    if (noEditor) {
      var ed = window.parent.QB_PREVIA;
      // respostas de exemplo, para resultado e oferta aparecerem preenchidos
      var respostas = { idade: 1, experiencia: 0, tempo: 1, situacao: 0, objecao: 0, meta: 2, mudanca: 0, video: 0, crenca: 0, disposicao: 0 };
      Object.assign(respostas, ed.respostas);
      sessionStorage.setItem(chave + "4", JSON.stringify({ step: ed.passo, answers: respostas }));
      // a prévia não mexe no histórico do navegador (o "voltar" continua sendo o do editor)
      history.pushState = function () {};
      window.QUIZ_PREVIA = {
        parado: ed.passo,
        aoMudar: function (passo) {
          if (passo !== ed.passo) this.parado = -1;
          try { ed.respostas = JSON.parse(sessionStorage.getItem(chave + "4")).answers; } catch (e) { /* ignore */ }
          ed.aoMudar(passo);
        }
      };
      // no editor o link do checkout não abre
      document.addEventListener("click", function (e) {
        var a = e.target.closest("a[href]");
        if (a) { e.preventDefault(); e.stopPropagation(); ed.aoLink(a.href); }
      }, true);
    }

    window.QUIZ_DATA = D;
    script("/assets/js/main.js", function () {
      script("/assets/js/quiz.js?v=15", function () {
        if (!noEditor) return;
        var ed = window.parent.QB_PREVIA;
        if (ed.rolagem) setTimeout(function () { window.scrollTo(0, ed.rolagem); }, 60);
      });
    });
  }

  if (noEditor) return abrir(window.parent.QB_PREVIA.quiz, true);

  if (previa) {
    var lista = [];
    try { lista = JSON.parse(localStorage.getItem("vg_qb_quizzes")) || []; } catch (e) { /* ignore */ }
    var q = lista.filter(function (x) { return x.id === previa; })[0];
    return q ? abrir(q, true) : aviso("Rascunho não encontrado neste navegador.");
  }

  if (!slug || !/^[a-z0-9-]{1,40}$/.test(slug)) return aviso("Quiz não encontrado.");
  fetch(((C.form || {}).endpoint), { method: "POST", body: new URLSearchParams({ action: "qb_public", id: slug }) })
    .then(function (r) { return r.json(); })
    .then(function (r) {
      if (!r.ok || !r.qb) throw new Error();
      abrir(JSON.parse(r.quiz), false);
    })
    .catch(function () { aviso("Quiz não encontrado ou ainda não publicado."); });
})();
