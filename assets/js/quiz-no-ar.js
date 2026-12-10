/* ==========================================================================
   /quiz: antes de abrir, aplica a versão publicada pelo /painel-quiz (se houver).
   Sem versão publicada, ou se a consulta falhar, vale o quiz-data.js do site.
   Métricas, Pixel e progresso continuam os mesmos do /quiz.
   ========================================================================== */
(function () {
  "use strict";

  // Espera máxima pela versão publicada na primeira visita; passou disso, abre com o quiz-data.js do site
  var GUARDADO = "vg_quiz_no_ar", ESPERA = 800;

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

  // O que entrou no site depois da publicação (um bloco novo, por exemplo) é acrescentado; listas ficam como publicadas
  function completar(novo, base) {
    Object.keys(base).forEach(function (k) {
      if (!(k in novo)) novo[k] = base[k];
      else if (base[k] && novo[k] && typeof base[k] === "object" && !Array.isArray(base[k])) completar(novo[k], base[k]);
    });
    return novo;
  }

  function aplicar(quiz) {
    var base = window.QUIZ_DATA, C = window.SITE_CONFIG || {};
    if (!quiz || !quiz.dados || !Array.isArray(quiz.dados.questions) || !quiz.dados.questions.length || !quiz.dados.intro || !quiz.dados.offer) return;
    var D = completar(limpar(quiz.dados), base);
    // Blocos que o SITE controla (o que foi publicado no painel não os substitui): presente com raspadinha, popup dos bônus,
    // barra "a 1 passo de começar" (sem contagem de vagas), bônus extras da oferta e a faixa do tour sem os cartões repetidos.
    D.gift = base.gift;
    D.bonus = base.bonus;
    if (D.offer && base.offer) {
      D.offer.barra = base.offer.barra; // (removida: fica indefinida)
      D.offer.valueStack = base.offer.valueStack;
      D.offer.cta = base.offer.cta;
      D.offer.bonusSection = base.offer.bonusSection;
      if (D.offer.tour && base.offer.tour) D.offer.tour.chips = base.offer.tour.chips;
    }
    D.id = base.id;
    D.painel = base.painel;

    var preco = quiz.preco || {}, links = quiz.links || {};
    [C.oferta, C.ofertaNeon].forEach(function (p) {
      if (!p) return;
      ["precoDe", "precoVista", "parcelas"].forEach(function (k) { if (preco[k]) p[k] = limpar(preco[k]); });
    });
    // Cakto: acompanha o preço do painel, mas o parcelamento é o da própria Cakto (config.js)
    if (C.ofertaCakto) ["precoDe", "precoVista"].forEach(function (k) { if (preco[k]) C.ofertaCakto[k] = limpar(preco[k]); });
    var https = /^https:\/\//i;
    C.links = C.links || {};
    if (https.test(links.brasil || "") && C.links.testeCheckout) C.links.testeCheckout.link = links.brasil;
    if (https.test(links.fora || "")) C.links.checkoutMPR = links.fora;
    window.QUIZ_DATA = D;
  }

  var aberto = false;
  function abrir(quiz) {
    if (aberto) return;
    aberto = true;
    try { aplicar(quiz); } catch (e) { /* segue com a original */ }
    var s = document.createElement("script");
    s.src = "/assets/js/quiz.js?v=29";
    document.body.appendChild(s);
  }

  function ultima() {
    try { return JSON.parse(localStorage.getItem(GUARDADO)); } catch (e) { return null; }
  }

  if (!window.fetch) return abrir(null);
  // Quem já veio antes abre na hora com a versão guardada; a consulta abaixo atualiza para a próxima visita
  var salvo = ultima();
  var relogio = salvo ? 0 : setTimeout(function () { abrir(null); }, ESPERA);
  if (salvo) abrir(salvo);
  (window.QUIZ_NO_AR || fetch("/api/quiz-publicado").then(function (r) { if (!r.ok) throw new Error(); return r.json(); }))
    .then(function (r) {
      try { if (r.quiz) localStorage.setItem(GUARDADO, JSON.stringify(r.quiz)); else localStorage.removeItem(GUARDADO); } catch (e) { /* sem espaço */ }
      clearTimeout(relogio); abrir(r.quiz);
    })
    .catch(function () { clearTimeout(relogio); abrir(ultima()); });
})();
