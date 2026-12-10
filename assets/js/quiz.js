/* ==========================================================================
   Motor dos quizzes (Método Primeira Venda e Clube Dark Viral)
   Telas renderizadas a partir de quiz-data.js ou clube-data.js. Sem dependências.
   ========================================================================== */
(function () {
  "use strict";

  var D = window.QUIZ_DATA;
  var CFG = window.SITE_CONFIG || {};
  var VG = window.VG || { track: function () {}, withUtms: function (u) { return u; }, toast: function () {} };
  if (!D) return;

  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };

  var app = $("#app");
  var bar = $(".qz-progress__bar");
  var progress = $(".qz-progress");
  var backBtn = $("[data-back]");
  var header = $(".qz-header");
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var Q = D.questions;
  // Perguntas com "insight" ganham uma tela de virada logo depois ("ins" + índice);
  // com "proof", uma tela de prova social ("prf" + índice)
  var FLOW = ["intro"];
  Q.forEach(function (q, i) {
    FLOW.push("q" + i);
    if (q.insight) FLOW.push("ins" + i);
    if (q.proof) FLOW.push("prf" + i);
    if (q.reveal) FLOW.push("rvl" + i);
  });
  FLOW = FLOW.concat(["about", "loading", "result", "gift", "bonus", "offer"]);
  var FLOW_VERSION = 4; // painel usa para ler etapas antigas e novas
  var TRANSIENT = { loading: true };
  // bonus e offer: depois de abrir o presente não dá para voltar (senão a pessoa vê que as 3 caixas têm os mesmos bônus)
  var NO_BACK = { intro: true, loading: true, bonus: true, offer: true };
  var TRAVA_VOLTA = "bonus";
  // Funil que libera o voltar no fim (ex.: Clube, com um bônus só): travaVolta: false no QUIZ_DATA
  if (D.travaVolta === false) { NO_BACK = { intro: true, loading: true }; TRAVA_VOLTA = null; }

  /* ───────────── Estado (sobrevive a recarregar a página) ───────────── */

  var STORE = (D.id || "vg_quiz") + FLOW_VERSION; // cada funil guarda o próprio progresso
  var state = { step: 0, answers: {} };
  try {
    var saved = JSON.parse(sessionStorage.getItem(STORE));
    if (saved && typeof saved.step === "number" && saved.step < FLOW.length) state = saved;
  } catch (e) { /* sem storage: começa do zero */ }
  // Prévia do /painel-quiz (qm-loader.js); no /quiz normal fica indefinido
  var PREVIA = window.QUIZ_PREVIA;
  if (TRANSIENT[FLOW[state.step]] && !PREVIA) state.step = FLOW.indexOf("result");

  function save() {
    try { sessionStorage.setItem(STORE, JSON.stringify(state)); } catch (e) { /* ignore */ }
  }

  /* ───────────── Jornada do visitante (alimenta o painel /painel) ─────────────
     Anônima: um código aleatório, etapas alcançadas, respostas, botão de checkout e origem.
     Enviada em pacote (sendBeacon) ao sair da página, ao chegar na oferta e ao clicar no checkout. */

  var Journey = (function () {
    var endpoint = (CFG.form || {}).endpoint;
    var enabled = !!endpoint && !!navigator.sendBeacon && (CFG.painel || {}).ativo !== false && D.painel !== false;
    var dirty = true;

    function rid() {
      var c = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789", s = "";
      for (var i = 0; i < 10; i++) s += c.charAt(Math.floor(Math.random() * c.length));
      return s;
    }
    function device() {
      var ua = navigator.userAgent;
      if (/iPad|Tablet/i.test(ua)) return "Tablet";
      return /Mobi|Android|iPhone|iPod/i.test(ua) ? "Celular" : "Computador";
    }

    if (!state.j) state.j = { id: rid(), t0: Date.now(), steps: {}, max: 0, answers: {}, checkout: "" };
    var j = state.j;

    function mark() { dirty = true; save(); }

    return {
      step: function (i) {
        if (j.steps[i] == null) { j.steps[i] = Math.round((Date.now() - j.t0) / 1000); dirty = true; }
        if (i > j.max) { j.max = i; dirty = true; }
        save();
      },
      answer: function (key, label) { j.answers[key] = label; mark(); },
      checkout: function (term) { j.checkout = term || "sim"; mark(); this.flush(); },
      flush: function () {
        if (!enabled || !dirty) return;
        var a = VG.attribution ? VG.attribution() : {};
        var p = new URLSearchParams();
        p.append("action", "quiz");
        p.append("id", j.id);
        p.append("inicio", new Date(j.t0).toISOString());
        p.append("dispositivo", device());
        p.append("etapa_max", j.max);
        p.append("etapa_nome", FLOW[j.max]);
        p.append("concluiu", j.max >= FLOW.indexOf("offer") ? "sim" : "nao");
        p.append("checkout", j.checkout);
        p.append("duracao_s", Math.min(1800, Math.round((Date.now() - j.t0) / 1000)));
        ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "referrer"].forEach(function (k) {
          p.append(k, a[k] || "");
        });
        p.append("respostas", JSON.stringify(j.answers));
        // "f" separa os funis na planilha (ex.: "clube"); o MPV não manda e continua como sempre
        p.append("etapas", JSON.stringify(Object.assign({ v: FLOW_VERSION }, D.funil ? { f: D.funil } : {}, j.steps)));
        if (navigator.sendBeacon(endpoint, p)) dirty = false;
      }
    };
  })();

  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "hidden") Journey.flush(); });
  window.addEventListener("pagehide", function () { Journey.flush(); });

  /* ───────────── Helpers de HTML ───────────── */

  function img(o, cls, eager) {
    if (!o) return "";
    return '<img class="' + (cls || "") + '" src="' + o.src + '" width="' + o.w + '" height="' + o.h + '" alt="' + (o.alt || "") + '"' +
      (eager ? ' fetchpriority="high"' : ' loading="lazy"') + ' decoding="async">';
  }

  var ARROW = '<svg class="btn__arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

  // Animações leves dos blocos da oferta (SVG + CSS, sem imagem nem biblioteca)
  var ANIM = {
    // Clube: um destaque passa pelos nichos e para em um
    nichos:
      '<span class="cb-nichos">' +
        '<span class="cb-chip">🎮 Games</span><span class="cb-chip">🧠 Curiosidades</span>' +
        '<span class="cb-chip">🕵️ Mistérios</span><span class="cb-chip">🍳 Receitas</span>' +
        '<span class="cb-chip">🔥 Motivação</span><span class="cb-chip">🤖 IA</span>' +
      "</span>",
    // Clube: celular tocando um vídeo curto, com corações subindo e views contando
    video:
      '<span class="cb-phone"><span class="cb-phone__screen">' +
        '<span class="cb-phone__cap">PARTE 1</span><span class="cb-phone__play"></span>' +
        '<span class="cb-phone__bar"><i></i></span>' +
        '<span class="cb-heart">❤</span><span class="cb-heart cb-heart--2">❤</span><span class="cb-heart cb-heart--3">❤</span>' +
        '<span class="cb-phone__views">▶ 128 mil</span>' +
      "</span></span>",
    // Clube: 1 vídeo vira vários cortes, cada um com um modelo diferente (linhas tracejadas saindo do logo)
    cortes:
      '<span class="cb-split">' +
        '<span class="cb-src"><span class="cb-src__img"></span><span class="cb-src__tag">Vídeo original</span><span class="cb-src__bar"><i></i></span></span>' +
        '<span class="cb-node"><img src="assets/img/clube/logo-cdv-v2.webp" alt=""></span>' +
        '<svg class="cb-lines" viewBox="0 0 300 44" preserveAspectRatio="none"><path d="M150 0C150 24 50 20 50 44"/><path d="M150 0V44"/><path d="M150 0C150 24 250 20 250 44"/></svg>' +
        '<span class="cb-cuts">' +
          '<span class="cb-cut cb-cut--cap"><b>PARTE 1</b></span>' +
          '<span class="cb-cut cb-cut--tw"><span class="cb-cut__card"><em>@sua.pagina</em><b>Ninguém viu esse detalhe 👀</b></span><span class="cb-cut__pic"></span></span>' +
          '<span class="cb-cut cb-cut--meme"><b>QUANDO O GTA 6 LANÇAR</b></span>' +
        "</span>" +
        '<span class="cb-split__label">1 vídeo → 3 cortes prontos para postar</span>' +
      "</span>",
    // Clube: formas de monetizar entrando uma a uma
    monetizar:
      '<span class="cb-money">' +
        '<span class="cb-money__row"><i>🪙</i>Monetização das plataformas</span>' +
        '<span class="cb-money__row"><i>🤝</i>Publis e parcerias</span>' +
        '<span class="cb-money__row"><i>🔗</i>Links de afiliado</span>' +
        '<span class="cb-money__row"><i>🛒</i>Venda de produtos digitais</span>' +
      "</span>",
    celular:
      '<svg viewBox="0 0 120 120">' +
        '<g class="a-float">' +
          '<rect class="a-body" x="34" y="6" width="52" height="108" rx="11"/>' +
          '<rect class="a-screen" x="39" y="16" width="42" height="90" rx="5"/>' +
          '<rect class="a-notch" x="53" y="10" width="14" height="3" rx="1.5"/>' +
          '<g class="a-notif"><rect x="42" y="22" width="36" height="15" rx="4"/><circle cx="49" cy="29.5" r="3.2"/><rect class="a-txt" x="55" y="26" width="19" height="3" rx="1.5"/><rect class="a-txt" x="55" y="31" width="12" height="3" rx="1.5"/></g>' +
          '<g class="a-notif a-notif--2"><rect x="42" y="41" width="36" height="15" rx="4"/><circle cx="49" cy="48.5" r="3.2"/><rect class="a-txt" x="55" y="45" width="19" height="3" rx="1.5"/><rect class="a-txt" x="55" y="50" width="12" height="3" rx="1.5"/></g>' +
          '<polyline class="a-line" points="44,96 52,88 59,91 67,80 76,72"/>' +
        "</g>" +
      "</svg>",
    estrategia:
      '<svg viewBox="0 0 120 120">' +
        '<g class="a-float">' +
          '<rect class="a-body" x="26" y="10" width="68" height="100" rx="9"/>' +
          '<rect class="a-tab" x="46" y="5" width="28" height="10" rx="4"/>' +
          '<g class="a-row"><rect class="a-box" x="36" y="30" width="13" height="13" rx="3"/><path class="a-check" d="M39 36.5l3 3 5-6"/><rect class="a-txt" x="55" y="32" width="28" height="4" rx="2"/><rect class="a-txt a-txt--dim" x="55" y="39" width="18" height="3" rx="1.5"/></g>' +
          '<g class="a-row a-row--2"><rect class="a-box" x="36" y="56" width="13" height="13" rx="3"/><path class="a-check" d="M39 62.5l3 3 5-6"/><rect class="a-txt" x="55" y="58" width="28" height="4" rx="2"/><rect class="a-txt a-txt--dim" x="55" y="65" width="18" height="3" rx="1.5"/></g>' +
          '<g class="a-row a-row--3"><rect class="a-box" x="36" y="82" width="13" height="13" rx="3"/><path class="a-check" d="M39 88.5l3 3 5-6"/><rect class="a-txt" x="55" y="84" width="28" height="4" rx="2"/><rect class="a-txt a-txt--dim" x="55" y="91" width="18" height="3" rx="1.5"/></g>' +
        "</g>" +
      "</svg>",
    vendas:
      '<svg viewBox="0 0 120 120">' +
        '<path class="a-axis" d="M18 102h86"/>' +
        '<rect class="a-bar" x="24" y="72" width="16" height="30" rx="3"/>' +
        '<rect class="a-bar a-bar--2" x="46" y="58" width="16" height="44" rx="3"/>' +
        '<rect class="a-bar a-bar--3" x="68" y="40" width="16" height="62" rx="3"/>' +
        '<polyline class="a-trend" points="22,66 46,50 64,54 94,24"/>' +
        '<path class="a-arrow" d="M84 22l11 1-2 11"/>' +
        '<g class="a-coin"><circle cx="98" cy="62" r="11"/><text x="98" y="66.5">$</text></g>' +
      "</svg>"
  };

  // Conteúdo dos bônus: serve para a tela "bonus" e para o popup que abre ao raspar o presente
  function bonusBody(s, ctaAttrs) {
    return '<h1 class="qz-title">' + s.title + "</h1>" +
      (s.text ? '<p class="qz-sub">' + s.text + "</p>" : "") +
      '<div class="qz-bonus-grid">' +
      s.items.map(function (b) {
        return '<article class="qz-bonus">' + img(b.image, "qz-bonus__img") +
          '<div class="qz-bonus__body"><span class="qz-pill">' + b.tag + "</span>" +
          '<h2 class="qz-h2">' + b.title + "</h2><p>" + b.text + "</p>" +
          '<span class="qz-included">✓ INCLUSO</span></div></article>';
      }).join("") +
      "</div>" +
      (s.warning ? '<p class="qz-warning">' + s.warning + "</p>" : "") +
      cta(s.cta, ctaAttrs);
  }

  function cta(label, attrs, extraCls) {
    return '<button class="btn btn--primary btn--pulse qz-cta ' + (extraCls || "") + '" type="button" ' + (attrs || "data-next") + '>' +
      '<span class="btn__label">' + label + "</span>" + ARROW + "</button>";
  }

  // Fusos horários do Brasil: quem está em um deles paga na NeonPay; o resto do mundo, na Kiwify
  var FUSOS_BR = /^America\/(Sao_Paulo|Rio_Branco|Manaus|Cuiaba|Campo_Grande|Porto_Velho|Boa_Vista|Belem|Fortaleza|Recife|Maceio|Bahia|Araguaina|Santarem|Noronha|Eirunepe)$/;
  // Vai para a Neon se o fuso OU o idioma do aparelho for do Brasil.
  // A Kiwify fica só para quem tem os dois de fora (alguns navegadores, como o do Instagram, informam um fuso genérico).
  var sinalPais = { fuso: "", idioma: "" };
  function estaNoBrasil() {
    try { sinalPais.fuso = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (e) { /* sem fuso */ }
    var idiomas = [];
    try { idiomas = (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || ""]).slice(0, 3); } catch (e) { /* sem idioma */ }
    sinalPais.idioma = idiomas.join(",");
    var fusoBR = FUSOS_BR.test(sinalPais.fuso) || /^Brazil\//.test(sinalPais.fuso);
    var idiomaBR = idiomas.some(function (l) { return /^pt-BR$/i.test(l); });
    if (!sinalPais.fuso && !sinalPais.idioma) return true; // sem nenhum sinal: a maioria do público é do Brasil
    return fusoBR || idiomaBR;
  }

  // Checkout do quiz (desde 07/12): cada visitante é sorteado uma vez e fica sempre no mesmo lado
  // ("cakto" ou "neon"). Quem está fora do Brasil vai sempre para a Cakto (cobra em dólar).
  // A Kiwify deixou de receber cliques do quiz; no modo "pais" o Brasil vai todo para a Neon.
  var ladoSorteado = null;
  function ladoCheckout() {
    var t = (CFG.links || {}).testeCheckout;
    if (D.checkoutKey || !t || !t.ativo) return "";
    if (ladoSorteado) return ladoSorteado;
    var forcado = /[?&]ck=(kiwify|neon|cakto)\b/.exec(location.search); // só para conferir cada lado
    if (forcado) return (ladoSorteado = forcado[1]);
    if (!estaNoBrasil()) return (ladoSorteado = "cakto");
    if (t.modo === "pais") return (ladoSorteado = "neon");
    var guardado = "";
    try { guardado = localStorage.getItem("vg_ck") || ""; } catch (e) { /* sem storage: sorteia nesta visita */ }
    // quem tinha ficado com "kiwify" no teste antigo é sorteado de novo
    ladoSorteado = guardado === "cakto" || guardado === "neon" ? guardado : (Math.random() < (t.cakto == null ? 0.6 : t.cakto) ? "cakto" : "neon");
    try { localStorage.setItem("vg_ck", ladoSorteado); } catch (e) { /* ignore */ }
    return ladoSorteado;
  }

  // Link do checkout: UTMs do visitante + UTMs fixas do funil (só onde faltar) + botão clicado em utm_term
  function checkoutUrl(term) {
    var links = CFG.links || {};
    var lado = ladoCheckout();
    var neon = lado === "neon", cakto = lado === "cakto";
    var checkout = neon ? links.testeCheckout.link : cakto ? links.testeCheckout.caktoLink : links[D.checkoutKey || "checkoutMPR"];
    if (!checkout) return "#";
    try {
      var u = new URL(VG.withUtms(checkout));
      var fixed = (neon ? links.testeCheckout.utms : cakto ? links.testeCheckout.caktoUtms : links[D.checkoutUtmsKey || "checkoutUtms"]) || {};
      Object.keys(fixed).forEach(function (k) {
        if (!u.searchParams.has(k)) u.searchParams.set(k, fixed[k]);
      });
      if (term && !u.searchParams.has("utm_term")) u.searchParams.set("utm_term", term);
      return u.toString();
    } catch (e) {
      return checkout;
    }
  }

  function checkoutCta(label, term, extraCls) {
    return '<a class="btn btn--primary btn--pulse qz-cta ' + (extraCls || "") + '" href="' + checkoutUrl(term) + '" data-checkout="' + term + '">' +
      '<span class="btn__label">' + label + "</span>" + ARROW + "</a>";
  }

  // Carrossel de arrastar dos módulos: capa + tópicos em cada card, e um card final com os demais
  function modulesHtml(m) {
    if (!m || !m.items || !m.items.length) return "";
    var cards = m.items.map(function (it) {
      return '<article class="qz-module">' +
        '<img src="' + it.src + '" width="320" height="400" alt="Módulo ' + it.n + ": " + it.title + '" loading="lazy" decoding="async">' +
        '<span class="qz-module__n">MÓDULO ' + it.n + "</span>" +
        '<h3 class="qz-module__title">' + it.title + "</h3>" +
        '<ul class="qz-module__list">' + it.topics.map(function (t) { return "<li>" + t + "</li>"; }).join("") + "</ul>" +
        "</article>";
    });
    if (m.more) {
      cards.push('<article class="qz-module qz-module--more">' +
        '<h3 class="qz-module__title">' + m.more.title + "</h3>" +
        '<ul class="qz-module__list">' + m.more.items.map(function (t) { return "<li>" + t + "</li>"; }).join("") + "</ul>" +
        "</article>");
    }
    var dots = cards.map(function (_, i) { return '<i' + (i ? "" : ' class="is-on"') + "></i>"; }).join("");
    // Loop: a lista vai três vezes (cópias escondidas do leitor de tela) e a rolagem fica sempre na do meio
    var clone = function (h) { return h.replace("<article ", '<article aria-hidden="true" '); };
    return '<div class="qz-modules" data-modules>' +
      '<p class="qz-modules__title">' + m.title + "</p>" +
      (m.subtitle ? '<p class="qz-modules__sub">' + m.subtitle + "</p>" : "") +
      '<div class="qz-mods">' +
      '<button type="button" class="qz-mods__nav qz-mods__nav--prev" data-dir="-1" aria-label="Módulo anterior">‹</button>' +
      '<div class="qz-mods__track">' + cards.map(clone).join("") + cards.join("") + cards.map(clone).join("") + "</div>" +
      '<button type="button" class="qz-mods__nav qz-mods__nav--next" data-dir="1" aria-label="Próximo módulo">›</button>' +
      "</div>" +
      '<div class="qz-mods__dots" aria-hidden="true">' + dots + "</div></div>";
  }

  function bindModules(root) {
    var box = $("[data-modules]", root);
    if (!box) return;
    var track = $(".qz-mods__track", box), cards = $$(".qz-module", track), dots = $$(".qz-mods__dots i", box);
    var n = dots.length;
    var current = function () {
      var mid = track.scrollLeft + track.clientWidth / 2, best = 0;
      cards.forEach(function (c, i) {
        if (Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid) < Math.abs(cards[best].offsetLeft + cards[best].offsetWidth / 2 - mid)) best = i;
      });
      return best;
    };
    var leftOf = function (c) { return c.offsetLeft - (track.clientWidth - c.offsetWidth) / 2; };
    var go = function (i) {
      track.scrollTo({ left: leftOf(cards[Math.max(0, Math.min(cards.length - 1, i))]), behavior: "smooth" });
    };
    // Quando a rolagem para numa cópia, pula sem animação para o mesmo card na lista do meio
    var recenter = function () {
      var i = current(), shift = cards[n].offsetLeft - cards[0].offsetLeft;
      if (i < n) track.scrollLeft += shift;
      else if (i >= 2 * n) track.scrollLeft -= shift;
    };
    $$(".qz-mods__nav", box).forEach(function (b) {
      b.addEventListener("click", function () { go(current() + Number(b.getAttribute("data-dir"))); });
    });
    // Perspectiva contínua: cada card gira, encolhe e apaga conforme a distância do centro,
    // calculado a cada quadro da rolagem (sem transição CSS, então acompanha o dedo sem saltos)
    var paint = function () {
      var mid = track.scrollLeft + track.clientWidth / 2, step = cards.length > 1 ? cards[1].offsetLeft - cards[0].offsetLeft : 1;
      cards.forEach(function (c) {
        var p = (c.offsetLeft + c.offsetWidth / 2 - mid) / step, a = Math.min(Math.abs(p), 1);
        var dir = p < 0 ? -1 : 1;
        c.style.transform = "perspective(900px) rotateY(" + (-22 * a * dir).toFixed(2) + "deg) scale(" + (1 - .14 * a).toFixed(3) + ")";
        c.style.opacity = (1 - .45 * a).toFixed(3);
        c.style.zIndex = String(10 - Math.round(Math.min(Math.abs(p), 4) * 2));
      });
      var i = current();
      dots.forEach(function (d, k) { d.classList.toggle("is-on", k === i % n); });
      cards.forEach(function (c, k) { c.classList.toggle("is-on", k === i); });
    };
    var raf, idle;
    track.addEventListener("scroll", function () {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(paint);
      clearTimeout(idle);
      idle = setTimeout(recenter, 160);
    }, { passive: true });
    // Abre com o primeiro módulo (Comece aqui) no meio, já com vizinhos dos dois lados
    track.scrollLeft = leftOf(cards[n]);
    paint();
  }

  // Linhas abaixo do preço conforme as respostas (objeção; aviso para menor de idade)
  function priceNotes(s) {
    var notes = [];
    var ob = optId("objecao");
    if (ob && s.objectionNotes && s.objectionNotes[ob]) notes.push('<p class="qz-price__note">' + s.objectionNotes[ob] + "</p>");
    return notes.join("");
  }

  // Oferta: bônus exclusivos (cards grandes) + bônus extras ("De R$ X por R$ 0"), antes do resumo e do preço
  function bonusSectionHtml(b) {
    if (!b) return "";
    // Linha compacta: miniatura + etiqueta + título (+ "De R$ X por R$ 0" nos extras)
    var row = function (it) {
      return '<li class="qz-xb-extra' + (it.text ? " qz-xb-extra--desc" : "") + '">' +
        (it.image ? '<img src="' + it.image + '" alt="" width="56" height="56" loading="lazy" decoding="async">' : "") +
        '<div class="qz-xb-extra__body"><span class="qz-xb-card__tag">' + it.tag + "</span><strong>" + it.title + "</strong>" +
        (it.text ? '<p class="qz-xb-extra__text">' + it.text + "</p>" : "") +
        (it.de || it.por ? '<span class="qz-xb-extra__price">' + (it.de ? "De <s>" + it.de + "</s> por " : "") + "<b>" + (it.por || "R$ 0") + "</b></span>" : "") +
        "</div></li>";
    };
    var cards = (b.items || []).map(row).join("");
    var extras = (b.extras || []).map(row).join("");
    return '<div class="qz-xb">' +
      (b.eyebrow ? '<p class="qz-xb__eyebrow">' + b.eyebrow + "</p>" : "") +
      '<h2 class="qz-h2 qz-center">' + b.title + "</h2>" +
      (cards ? '<ul class="qz-xb__extras qz-xb__extras--main">' + cards + "</ul>" : "") +
      (extras ? (b.extrasTitle ? '<p class="qz-xb__eyebrow qz-xb__eyebrow--gap">' + b.extrasTitle + "</p>" : "") +
        '<ul class="qz-xb__extras">' + extras + "</ul>" : "") +
      "</div>";
  }

  // Print de resultado na faixa de provas; com "name", o primeiro nome do aluno aparece embaixo
  function proofCard(p, i, copia) {
    var im = '<img class="qz-proof-card" src="' + p.src + '" width="' + p.w + '" height="' + p.h + '" alt="' +
      (copia ? "" : "Resultado de " + (p.name || "aluno " + (i + 1))) + '"' + (copia ? ' aria-hidden="true"' : "") + ' decoding="async">';
    if (!p.name) return im;
    return '<figure class="qz-proofbox"' + (copia ? ' aria-hidden="true"' : "") + ">" + im + "<figcaption>" + p.name + "</figcaption></figure>";
  }

  // Black November: faixa fixa no topo da oferta, título do resumo e contagem até offer.black.ate (depois some sozinha)
  function blackAtiva() {
    var b = D.offer && D.offer.black;
    return !!(b && b.ate && Date.now() < Date.parse(b.ate));
  }
  // Preço mostrado na oferta: cada checkout tem o seu parcelamento (config.js)
  function ofertaChave() {
    var lado = ladoCheckout();
    return D.ofertaKey || (lado === "neon" ? "ofertaNeon" : lado === "cakto" ? "ofertaCakto" : "oferta");
  }
  function precoAtual() {
    return CFG[ofertaChave()] || {};
  }
  function blackBar(on) {
    if (!header) return;
    var el = $(".qz-blackbar", header);
    if (!on || !D.offer.black.bar) { if (el) el.remove(); return; }
    if (el) return;
    var p = precoAtual();
    el = document.createElement("div");
    el.className = "qz-blackbar";
    el.innerHTML = (D.offer.black.bar || "BLACK NOVEMBER") + ": " +
      (p.precoDe ? "DE <s>" + p.precoDe + "</s> " : "") + "POR <b>" + (p.precoVista || "") + "</b>";
    header.insertBefore(el, header.firstChild);
  }
  function countdownHtml() {
    if (!blackAtiva() || !D.offer.black.countdownLabel) return "";
    return '<p class="qz-countdown" data-countdown><span>' + (D.offer.black.countdownLabel || "A oferta termina em") + "</span>" +
      '<strong data-countdown-time aria-live="off">--</strong></p>';
  }
  function bindCountdown(root) {
    var box = $("[data-countdown]", root);
    if (!box) return;
    var out = $("[data-countdown-time]", box), fim = Date.parse(D.offer.black.ate);
    var dois = function (n) { return (n < 10 ? "0" : "") + n; };
    var tick = function () {
      var s = Math.floor((fim - Date.now()) / 1000);
      if (!box.isConnected) { clearInterval(t); return; }
      if (s <= 0) { clearInterval(t); box.hidden = true; blackBar(false); return; }
      var d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60);
      out.textContent = (d ? d + (d > 1 ? " dias " : " dia ") : "") + dois(h) + ":" + dois(m) + ":" + dois(s % 60);
    };
    var t = setInterval(tick, 1000);
    tick();
  }

  // Oferta: "tudo o que você vai receber" com um mini vídeo animado da área de membros (capas dos módulos)
  // e cards de destaque (não clicáveis), como na página de referência
  function tourHtml(t) {
    if (!t) return "";
    var covers = (t.covers || []).map(function (c, i) {
      return '<figure class="qz-tour__card"><img src="' + c + '" alt="" width="320" height="400" loading="lazy" decoding="async">' +
        "<figcaption>Módulo " + (i + 1) + "</figcaption></figure>";
    }).join("");
    return '<div class="qz-tour">' +
      (t.eyebrow ? '<p class="qz-xb__eyebrow">' + t.eyebrow + "</p>" : "") +
      '<h2 class="qz-h2 qz-center">' + t.title + "</h2>" +
      (t.subtitle ? '<p class="qz-tour__sub">' + t.subtitle + "</p>" : "") +
      '<div class="qz-tour__screen" role="img" aria-label="' + (t.alt || "Prévia da área de membros com os módulos") + '">' +
      '<div class="qz-tour__bar"><i></i><i></i><i></i><span>' + (t.bar || "Área de membros") + "</span></div>" +
      '<div class="qz-tour__row"><div class="qz-tour__track">' + covers + covers + "</div></div>" +
      '<div class="qz-tour__progress"><i></i></div>' +
      '<div class="qz-tour__intro">' + (t.logo ? '<img src="' + t.logo + '" alt="" width="160" height="160" loading="lazy" decoding="async">' : "") +
      "<p>" + (t.introText || "Tour pela área de membros") + "</p></div>" +
      "</div>" +
      (t.chips && t.chips.length ? '<ul class="qz-tour__chips">' + t.chips.map(function (c, i) {
        return '<li' + (i === 0 || i === t.chips.length - 1 ? ' class="is-on"' : "") + ">" + c + "</li>";
      }).join("") + "</ul>" : "") +
      "</div>";
  }

  // Selo de garantia de 7 dias (SVG: borda serrilhada dourada, anel de texto girando, "7" grande e escudo)
  function selo7Html() {
    var pts = [], i, a, r, n = 40;
    for (i = 0; i < n * 2; i++) { a = (Math.PI * i) / n; r = i % 2 ? 91 : 98; pts.push((100 + r * Math.sin(a)).toFixed(1) + "," + (100 - r * Math.cos(a)).toFixed(1)); }
    return '<div class="qz-selo7" role="img" aria-label="Garantia de 7 dias, satisfação ou reembolso">' +
      '<svg viewBox="0 0 200 200" width="200" height="200" aria-hidden="true">' +
      '<defs><linearGradient id="qs7-p" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e6e6e6"/><stop offset=".5" stop-color="#9a9a9a"/><stop offset="1" stop-color="#5c5c5c"/></linearGradient>' +
      '<radialGradient id="qs7-c" cx=".5" cy=".3" r=".8"><stop offset="0" stop-color="#5a5a5a"/><stop offset="1" stop-color="#2f2f2f"/></radialGradient>' +
      '<path id="qs7-arco" d="M100,100 m-69,0 a69,69 0 1,1 138,0 a69,69 0 1,1 -138,0"/></defs>' +
      '<polygon points="' + pts.join(" ") + '" fill="url(#qs7-p)"/>' +
      '<circle cx="100" cy="100" r="86" fill="#232323" stroke="#8a8a8a" stroke-width="1"/>' +
      '<g class="qz-selo7__gira"><text font-size="11" font-weight="700" letter-spacing="1.2" fill="#e8e8e8"><textPath href="#qs7-arco" textLength="432" lengthAdjust="spacing">SATISFAÇÃO OU REEMBOLSO ★ 7 DIAS DE GARANTIA ★</textPath></text></g>' +
      '<circle cx="100" cy="100" r="50" fill="url(#qs7-c)" stroke="url(#qs7-p)" stroke-width="3"/>' +
      '<circle cx="100" cy="100" r="44" fill="none" stroke="#bdbdbd" stroke-opacity=".7" stroke-width="1" stroke-dasharray="2 3"/>' +
      '<text x="100" y="114" text-anchor="middle" font-size="52" font-weight="800" fill="#fff">7</text>' +
      '<text x="100" y="131" text-anchor="middle" font-size="10.5" font-weight="700" letter-spacing="3" fill="#e0e0e0">DIAS</text>' +
      '</svg></div>';
  }

  // "Tudo o que você leva hoje": cartões de valor (miniatura, etiqueta, título, linha curta e o valor de cada item)
  function valueStackHtml(v) {
    var toN = function (x) { return parseFloat(String(x || "").replace(/[^\d,]/g, "").replace(",", ".")) || 0; };
    return '<div class="qz-vs">' +
      (v.eyebrow ? '<p class="qz-vs__eyebrow">' + v.eyebrow + "</p>" : "") +
      '<h2 class="qz-vs__title">' + v.title + "</h2>" +
      '<ul class="qz-vs__list">' + v.items.map(function (it, i) {
        var right = it.de ? '<div class="qz-vs__val"><small>valor</small><s>' + it.de + "</s></div>" :
          '<span class="qz-vs__inc">' + (it.inc || "Incluso") + "</span>";
        return '<li class="qz-vs__item' + (it.main ? " is-main" : "") + '" style="--i:' + i + '">' +
          (it.seal ? '<span class="qz-vs__thumb is-seal">' + selo7Html() + "</span>" :
            '<span class="qz-vs__thumb' + (it.contain ? " is-contain" : "") + '"><img src="' + it.image + '" alt="" width="56" height="56" loading="lazy" decoding="async"></span>') +
          '<div class="qz-vs__body"><span class="qz-vs__tag">' + it.tag + "</span><strong>" + it.title + "</strong><p>" + it.text + "</p></div>" +
          right + "</li>";
      }).join("") + "</ul>" +
      '</div>';
  }
  // Oferta de Natal (config.js → natal): só no quiz do MPV e só até a data
  function natal() {
    var n = CFG.natal;
    if (!n || D.checkoutKey || !(Date.now() < Date.parse(n.ate))) return null;
    return n;
  }
  // Faixa no alto do resumo da oferta; a barra mostra quanto do período (de "inicio" até "ate") já passou
  function natalHtml() {
    var n = natal();
    if (!n) return "";
    var fim = Date.parse(n.ate), ini = Date.parse(n.inicio);
    var dias = Math.floor((fim - Date.now()) / 86400000);
    var pct = Math.max(6, Math.min(96, Math.round((Date.now() - ini) / (fim - ini) * 100))) || 50;
    var falta = dias < 1 ? "Último dia!" : dias === 1 ? "Falta só 1 dia" : "Faltam " + dias + " dias";
    return '<div class="qz-natal"><p class="qz-natal__tit">🎄 Oferta especial de Natal</p>' +
      '<p class="qz-natal__ate">Até ' + n.dia + "</p>" +
      '<div class="qz-natal__trilho" role="img" aria-label="' + falta + '"><i style="width:' + pct + '%"></i></div>' +
      '<p class="qz-natal__falta">⏳ ' + falta + "</p></div>";
  }
  // Pop-up para quem viu o preço e não clicou: depois de um tempo, ao voltar para a aba ou ao levar o mouse para fechar.
  // Aparece uma vez por visita.
  function bindNatal(root) {
    var n = natal(), bloco = $(".qz-natal", root) && $(".qz-price", root);
    if (!n || !bloco || !("IntersectionObserver" in window)) return;
    var preco = (CFG[ofertaChave()] || {}).precoVista || "";
    var viu = false, clicou = false, caixa = null;
    $$("[data-checkout]", root).forEach(function (a) { a.addEventListener("click", function () { clicou = true; }); });

    function fechar() { if (caixa) caixa.remove(); }
    function parar() {
      document.removeEventListener("visibilitychange", voltou);
      document.removeEventListener("mouseout", saindo);
    }
    function mostrar() {
      if (!root.isConnected) return parar();
      if (caixa || clicou || !viu || document.hidden) return;
      try {
        if (sessionStorage.getItem("vg_natal_aviso")) return parar();
        sessionStorage.setItem("vg_natal_aviso", "1");
      } catch (e) { /* sem storage: vale o controle desta tela */ }
      parar();
      caixa = document.createElement("div");
      caixa.className = "qz-aviso";
      caixa.innerHTML = '<div class="qz-aviso__caixa" role="dialog" aria-modal="true" aria-labelledby="qz-aviso-tit">' +
        '<button class="qz-aviso__x" type="button" data-fechar aria-label="Fechar">×</button>' +
        '<p class="qz-aviso__selo">🎄 Preço de Natal</p>' +
        '<h2 id="qz-aviso-tit">Antes de sair: esse valor é só até ' + n.dia + "</h2>" +
        "<p>Hoje você leva tudo por <strong>" + preco + "</strong>. No dia " + n.diaDepois + " passa para <strong>" + n.precoDepois + "</strong>.</p>" +
        checkoutCta("GARANTIR POR " + preco, "aviso_natal") +
        '<button class="qz-aviso__nao" type="button" data-fechar>Agora não</button></div>';
      document.body.appendChild(caixa);
      $$("[data-fechar]", caixa).forEach(function (b) { b.addEventListener("click", fechar); });
      caixa.addEventListener("click", function (e) { if (e.target === caixa) fechar(); });
      var link = $("[data-checkout]", caixa);
      bindCheckout(link);
      link.addEventListener("click", fechar);
      window.addEventListener("popstate", fechar, { once: true });
    }
    function voltou() { if (!document.hidden) setTimeout(mostrar, 600); }
    function saindo(e) { if (!e.relatedTarget && e.clientY <= 0) mostrar(); }

    var io = new IntersectionObserver(function (es) {
      if (!es[0].isIntersecting) return;
      io.disconnect();
      viu = true;
      setTimeout(mostrar, 25000);
    }, { threshold: .6 });
    io.observe(bloco);
    document.addEventListener("visibilitychange", voltou);
    document.addEventListener("mouseout", saindo);
  }

  // Bônus especiais: ficam escondidos até a pessoa rolar até eles
  function bindBonusExtras(root) {
    var items = $$(".qz-xb__extras:not(.qz-xb__extras--main) .qz-xb-extra", root);
    if (!items.length || reduceMotion || !("IntersectionObserver" in window)) return;
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.remove("is-hide"); e.target.classList.add("is-in"); io.unobserve(e.target); } });
    }, { threshold: .35 });
    items.forEach(function (li) { li.classList.add("is-hide"); io.observe(li); });
  }

  function bindValueStack(root) {
    var items = $$(".qz-vs__item", root);
    if (!items.length) return;
    if (reduceMotion || !("IntersectionObserver" in window)) { items.forEach(function (li) { li.classList.add("is-in"); }); return; }
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); } });
    }, { threshold: .25 });
    items.forEach(function (li) { io.observe(li); });
  }

  // Barra do caminho até começar; enche (com o número subindo junto) quando a pessoa chega nela
  function barraHtml(b) {
    if (!b || !b.title) return "";
    var pct = Math.max(0, Math.min(100, +b.pct || 0));
    return '<div class="qz-barra" data-barra><p class="qz-barra__top"><strong>' + b.title + "</strong><span>" + pct + "%</span></p>" +
      '<div class="qz-barra__trilho" role="progressbar" aria-label="' + "Seu caminho até começar" + '" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '"><i style="width:' + pct + '%"></i></div>' +
      (b.sub ? '<p class="qz-barra__sub">' + b.sub + "</p>" : "") + "</div>";
  }
  function bindBarra(root) {
    var box = $("[data-barra]", root);
    if (!box || reduceMotion || !("IntersectionObserver" in window)) return;
    var trilho = $(".qz-barra__trilho", box), fio = $("i", trilho), num = $(".qz-barra__top span", box);
    var alvo = +trilho.getAttribute("aria-valuenow") || 0, duracao = 2200;
    function pintar(v) { fio.style.width = v + "%"; num.textContent = Math.round(v) + "%"; }
    pintar(0);
    function encher() {
      var inicio = null;
      box.classList.add("is-enchendo");
      requestAnimationFrame(function passo(agora) {
        if (inicio === null) inicio = agora;
        var t = Math.min(1, (agora - inicio) / duracao);
        pintar(alvo * (1 - Math.pow(1 - t, 3)));
        if (t < 1) return requestAnimationFrame(passo);
        box.classList.remove("is-enchendo");
        box.classList.add("is-cheia");
      });
    }
    var io = new IntersectionObserver(function (es) {
      if (!es[0].isIntersecting) return;
      io.disconnect();
      setTimeout(encher, 250);
    }, { threshold: 1, rootMargin: "0px 0px -12% 0px" });
    io.observe(box);
  }

  // Menor de 18: no lugar do botão de compra, um convite para enviar o link a um responsável
  function minorBlock(m) {
    var link = location.origin + location.pathname + "?utm_source=whatsapp&utm_medium=responsavel";
    return '<div class="qz-minor"><p class="qz-minor__title">' + m.title + "</p>" +
      '<p class="qz-minor__text">' + m.text + "</p>" +
      '<a class="btn btn--ghost qz-minor__btn" href="https://wa.me/?text=' + encodeURIComponent(m.message + link) + '" target="_blank" rel="noopener">' +
      '<span class="btn__label">' + m.cta + "</span>" + ARROW + "</a></div>";
  }

  // id da opção escolhida (ex.: objecao → "medo"; idade → "30+")
  function optId(key) {
    var q = Q.filter(function (x) { return x.key === key; })[0];
    var i = state.answers[key];
    return q && i != null && q.options[i] ? q.options[i].id || null : null;
  }

  function answerOf(key) {
    var q = Q.filter(function (x) { return x.key === key; })[0];
    var i = state.answers[key];
    if (!q || i == null) return null;
    var o = q.options[i];
    return o.short || o.label;
  }

  // Carrossel de fotos com as opções (o card é o próprio botão de resposta)
  function nichesHtml(q, chosen) {
    return '<div class="qz-niches" data-niches><div class="qz-niches__track">' +
      q.options.map(function (o, j) {
        return '<button class="qz-niche' + (chosen === j ? " is-selected" : "") + '" type="button" data-answer="' + j + '" aria-pressed="' + (chosen === j) + '" style="--a:' + o.colors[0] + ";--b:" + o.colors[1] + '">' +
          (o.image ? '<img src="' + o.image + '" alt="" loading="lazy" decoding="async">' : '<span class="qz-niche__emoji" aria-hidden="true">' + o.emoji + "</span>") +
          '<span class="qz-niche__text"><strong>' + o.label + "</strong><small>" + o.desc + "</small></span></button>";
      }).join("") +
      '</div><p class="qz-note">' + q.hint + "</p></div>";
  }

  // Passa as fotos sozinho até a pessoa tocar ou arrastar
  function bindNiches(root) {
    var track = $(".qz-niches__track", root);
    if (!track || reduceMotion) return;
    var timer = setInterval(function () {
      if (!track.isConnected) { clearInterval(timer); return; }
      var card = track.firstElementChild, step = card.offsetWidth + 12;
      var fim = track.scrollLeft + track.clientWidth >= track.scrollWidth - 4;
      track.scrollTo({ left: fim ? 0 : track.scrollLeft + step, behavior: "smooth" });
    }, 2200);
    var stop = function () { clearInterval(timer); };
    ["pointerdown", "touchstart", "wheel", "focusin"].forEach(function (ev) {
      track.addEventListener(ev, stop, { passive: true });
    });
  }

  // Abertura do Clube: um perfil sendo montado (nicho → nome → foto → vídeos), em loop pelos nichos com foto
  function builderNiches() {
    var q = Q.filter(function (x) { return x.layout === "carousel"; })[0];
    return q ? q.options.filter(function (o) { return o.image; }) : [];
  }
  function builderHtml() {
    var ns = builderNiches().slice(0, 4);
    return '<div class="qz-bld" data-bld aria-hidden="true">' +
      '<div class="qz-bld__steps"><span data-st="0">1 · Nicho</span><span data-st="1">2 · Nome e foto</span><span data-st="2">3 · Vídeos</span></div>' +
      '<div class="qz-bld__box">' +
        '<div class="qz-bld__panel qz-bld__panel--niches">' + ns.map(function (o, k) {
          return '<span class="qz-bld__chip" data-k="' + k + '">' + o.emoji + " " + (o.short || o.label) + "</span>";
        }).join("") + "</div>" +
        '<div class="qz-bld__panel qz-bld__panel--prof">' +
          '<div class="qz-bld__head"><span class="qz-bld__ava"><img alt="" data-bld-ava></span>' +
          '<div><p class="qz-bld__name">@<span data-bld-name></span><i class="qz-bld__caret"></i></p>' +
          '<p class="qz-bld__meta"><b data-bld-f>0</b> seguidores · sem mostrar o rosto</p></div></div>' +
          '<div class="qz-bld__grid"><span data-bld-post></span><span data-bld-post></span><span data-bld-post></span></div>' +
        "</div>" +
        '<span class="qz-bld__toast">🔥 Vídeo viralizando: <b>128 mil views</b></span>' +
      "</div></div>";
  }
  function bindBuilder(root) {
    var box = $("[data-bld]", root);
    var ns = builderNiches().slice(0, 4);
    if (!box || !ns.length) return;
    var name = $("[data-bld-name]", box), ava = $("[data-bld-ava]", box), fol = $("[data-bld-f]", box);
    var posts = $$("[data-bld-post]", box), chips = $$(".qz-bld__chip", box);
    var timers = [], k = 0;
    function later(fn, ms) { timers.push(setTimeout(function () { if (!box.isConnected) { timers.forEach(clearTimeout); return; } fn(); }, ms)); }
    function stage(n) {
      box.setAttribute("data-stage", n);
      $$("[data-st]", box).forEach(function (el) { el.classList.toggle("is-on", +el.getAttribute("data-st") <= n); });
    }
    function cycle() {
      var o = ns[k % ns.length], handle = o.names[0], t = 0;
      box.classList.remove("has-ava", "has-toast");
      posts.forEach(function (el) { el.classList.remove("is-in"); });
      chips.forEach(function (c) { c.classList.remove("is-on"); });
      name.textContent = ""; fol.textContent = "0";
      stage(0);
      later(function () { chips[k % ns.length].classList.add("is-on"); }, t += 700);
      later(function () { stage(1); }, t += 1100);
      t += 300;
      handle.split("").forEach(function (ch, i) { later(function () { name.textContent += ch; }, t + i * 65); });
      t += handle.length * 65 + 250;
      later(function () { ava.src = o.image; box.classList.add("has-ava"); }, t);
      later(function () {
        stage(2);
        posts.forEach(function (el, i) {
          el.style.backgroundImage = "url('" + o.image + "')";
          el.style.backgroundPosition = ["50% 30%", "25% 70%", "75% 50%"][i];
          later(function () { el.classList.add("is-in"); }, i * 220);
        });
        var t0 = null;
        (function step(ts) {
          if (!box.isConnected) return;
          if (t0 === null) t0 = ts;
          var pr = Math.max(0, Math.min(1, (ts - t0) / 1300)), e = 1 - Math.pow(1 - pr, 3);
          fol.textContent = fmtNum(12400 * e, "k");
          if (pr < 1) requestAnimationFrame(step);
        })(performance.now());
      }, t += 600);
      later(function () { box.classList.add("has-toast"); }, t += 1300);
      later(function () { k++; cycle(); }, t += 2300);
    }
    if (reduceMotion) {
      var o = ns[0];
      chips[0].classList.add("is-on"); name.textContent = o.names[0]; ava.src = o.image; fol.textContent = fmtNum(12400, "k");
      box.classList.add("has-ava", "has-toast"); stage(2);
      posts.forEach(function (el) { el.style.backgroundImage = "url('" + o.image + "')"; el.classList.add("is-in"); });
      return;
    }
    cycle();
  }

  // Preço que "cai": mostra o preço cheio e desce até o preço à vista quando aparece na tela
  function bindPriceAnim(root) {
    var el = $("[data-price-anim]", root);
    if (!el) return;
    var num = $("span", el), de = +el.getAttribute("data-de"), por = +el.getAttribute("data-por");
    var from = $(".qz-price__from", el.parentNode);
    if (reduceMotion || !("IntersectionObserver" in window)) return;
    num.textContent = de;
    el.classList.add("is-high");
    if (from) from.classList.add("is-wait");
    var io = new IntersectionObserver(function (es) {
      if (!es[0].isIntersecting) return;
      io.disconnect();
      setTimeout(function () {
        var t0 = null;
        el.classList.add("is-drop");
        (function step(ts) {
          if (t0 === null) t0 = ts;
          var pr = Math.max(0, Math.min(1, (ts - t0) / 1100)), e = 1 - Math.pow(1 - pr, 3);
          num.textContent = Math.round(de - (de - por) * e);
          if (pr < 1) return requestAnimationFrame(step);
          el.classList.remove("is-high", "is-drop");
          el.classList.add("is-done");
          if (from) from.classList.remove("is-wait");
        })(performance.now());
      }, 500);
    }, { threshold: 0.6 });
    io.observe(el);
  }

  // Prévia estilo perfil do Instagram (quando o nicho tem foto): números sobem e os vídeos entram um a um
  function igPreview(o) {
    var estilo = answerOf("estilo");
    var hooks = o.hooks || [o.short || o.label, "Parte 2", "Você não vai acreditar"];
    var views = [128000, 47300, 312000];
    var pos = ["50% 30%", "30% 70%", "70% 50%"];
    function n(v, label, fmt) { return '<span><b data-count="' + v + '"' + (fmt ? ' data-fmt="' + fmt + '"' : "") + ">0</b>" + label + "</span>"; }
    return '<div class="qz-ig">' +
      '<div class="qz-ig__top"><span class="qz-ig__ring"><img src="' + o.image + '" alt="" width="72" height="72" decoding="async"></span>' +
      '<div class="qz-ig__stats">' + n(30, "posts") + n(12400, "seguidores", "k") + n(1200000, "views", "k") + "</div></div>" +
      '<p class="qz-ig__handle">@' + o.names[0] + '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.5l2.4 1.8 3-.2.9 2.9 2.5 1.7-.9 2.9.9 2.9-2.5 1.7-.9 2.9-3-.2L12 20.5l-2.4-1.8-3 .2-.9-2.9-2.5-1.7.9-2.9-.9-2.9 2.5-1.7.9-2.9 3 .2z"/><path class="qz-ig__tick" d="M8 12.2l2.6 2.6L16 9.4"/></svg></p>' +
      '<p class="qz-ig__bio">' + (o.conteudo || o.short || o.label) + (estilo ? " · " + estilo : "") + "</p>" +
      '<div class="qz-ig__grid">' + hooks.slice(0, 3).map(function (h, k) {
        return '<div class="qz-ig__post" style="--d:' + (0.35 + k * 0.25) + "s;background-image:url('" + o.image + "');background-position:" + pos[k] + '">' +
          '<span class="qz-ig__hook">' + h + "</span>" +
          '<span class="qz-ig__views"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4l13 8-13 8z"/></svg><b data-count="' + views[k] + '" data-fmt="k">0</b></span></div>';
      }).join("") + "</div>" +
      '<p class="qz-page__label">Outro nome possível: <strong>@' + o.names[1] + "</strong></p>" +
      (o.formato ? '<p class="qz-page__label">Formato: <strong>' + o.formato + "</strong></p>" : "") +
      '<p class="qz-ig__note">Prévia ilustrativa de como a sua página pode ficar</p>' +
      "</div>";
  }

  function fmtNum(v, fmt) {
    if (fmt !== "k") return String(Math.round(v));
    if (v >= 1e6) return (v / 1e6).toFixed(1).replace(".", ",").replace(",0", "") + " mi";
    if (v >= 1e3) return (v / 1e3).toFixed(v >= 1e5 ? 0 : 1).replace(".", ",").replace(",0", "") + " mil";
    return String(Math.round(v));
  }

  // Faz os números [data-count] subirem de 0 até o valor
  function bindCounters(root) {
    var els = $$("[data-count]", root);
    if (!els.length) return;
    var dur = reduceMotion ? 0 : 1600, t0 = null;
    function frame(t) {
      if (t0 === null) t0 = t;
      var p = dur ? Math.min(1, (t - t0) / dur) : 1, e = 1 - Math.pow(1 - p, 3);
      els.forEach(function (el) { el.textContent = fmtNum(+el.getAttribute("data-count") * e, el.getAttribute("data-fmt")); });
      if (p < 1) requestAnimationFrame(frame);
    }
    setTimeout(function () { requestAnimationFrame(frame); }, reduceMotion ? 0 : 450);
  }

  // Prévia da página da pessoa, com o nome sugerido para o nicho escolhido
  function pageCard(o) {
    if (o.image) return igPreview(o);
    var estilo = answerOf("estilo");
    return '<div class="qz-page"><div class="qz-page__head"><span class="qz-page__avatar" aria-hidden="true" style="--a:' + o.colors[0] + ";--b:" + o.colors[1] + '">' + o.emoji + "</span>" +
      '<div><p class="qz-page__handle">@' + o.names[0] + "</p>" +
      '<p class="qz-page__bio">' + (o.short || o.label) + (estilo ? " · " + estilo : "") + "</p></div></div>" +
      '<p class="qz-page__label">Outro nome possível: <strong>@' + o.names[1] + "</strong></p>" +
      (o.conteudo ? '<p class="qz-page__label">Tipo de conteúdo: <strong>' + o.conteudo + "</strong></p>" : "") +
      (o.formato ? '<p class="qz-page__label">Formato: <strong>' + o.formato + "</strong></p>" : "") +
      "</div>";
  }

  /* ───────────── Telas ───────────── */

  var screens = {
    intro: function () {
      var s = D.intro;
      return '<section class="qz-screen qz-center">' +
        '<h1 class="qz-title qz-title--lg">' + s.title + "</h1>" +
        (s.sub ? '<p class="qz-sub qz-intro-sub">' + s.sub + "</p>" : "") +
        '<p class="qz-tagline"><span>' + s.tag + "</span></p>" +
        (s.builder ? builderHtml() : '<div class="qz-media">' + img(s.image, "", true) + "</div>") +
        (s.text ? '<p class="qz-text">' + s.text + "</p>" : "") +
        cta(s.cta, "data-next data-start") +
        '<p class="qz-note">⏱ ' + s.note + "</p>" +
        "</section>";
    },

    question: function (i) {
      var q = Q[i];
      var chosen = state.answers[q.key];
      return '<section class="qz-screen">' +
        '<p class="qz-step">' + (D.stepLabel || "Pergunta") + " " + (i + 1) + " de " + Q.length + "</p>" +
        (q.image ? '<div class="qz-media qz-media--topo">' + img(q.image, "", true) + "</div>" : "") +
        '<h1 class="qz-title">' + q.title + "</h1>" +
        (q.subtitle ? '<p class="qz-sub">' + q.subtitle + "</p>" : "") +
        (q.layout === "carousel" ? nichesHtml(q, chosen) : '<div class="qz-options">' +
        q.options.map(function (o, j) {
          return '<button class="qz-option' + (chosen === j ? " is-selected" : "") + '" type="button" data-answer="' + j + '" aria-pressed="' + (chosen === j) + '">' +
            (o.emoji ? '<span class="qz-option__emoji" aria-hidden="true">' + o.emoji + "</span>" : "") +
            '<span class="qz-option__label">' + o.label + "</span>" +
            '<span class="qz-option__check" aria-hidden="true"></span></button>';
        }).join("") +
        "</div>") + "</section>";
    },

    // Tela que mostra o que a pessoa ganhou com a opção escolhida (ex.: nome da página no nicho)
    reveal: function (i) {
      var q = Q[i], s = q.reveal, o = q.options[state.answers[q.key]] || q.options[0];
      return '<section class="qz-screen qz-center qz-insight">' +
        '<p class="qz-insight__badge">' + s.badge + "</p>" +
        '<h1 class="qz-title">' + s.title.replace("{opcao}", o.short || o.label) + "</h1>" +
        '<p class="qz-text">' + s.text + "</p>" +
        pageCard(o) +
        cta(s.cta) +
        "</section>";
    },

    about: function () {
      var s = D.about, a = s.author || {};
      var badge = a.verified
        ? '<svg class="qz-author__badge" viewBox="0 0 24 24" role="img" aria-label="Verificado"><path d="M12 1.5l2.4 1.8 3-.2.9 2.9 2.5 1.7-.9 2.9.9 2.9-2.5 1.7-.9 2.9-3-.2L12 20.5l-2.4-1.8-3 .2-.9-2.9-2.5-1.7.9-2.9-.9-2.9 2.5-1.7.9-2.9 3 .2z"/><path class="qz-author__tick" d="M8 12.2l2.6 2.6L16 9.4"/></svg>'
        : "";
      return '<section class="qz-screen qz-about">' +
        (a.name ? '<div class="qz-author"><span class="qz-author__ring"><img src="' + a.avatar + '" width="80" height="80" alt="' + a.name + '"></span>' +
          '<div><p class="qz-author__name">' + a.name + badge + '</p><p class="qz-author__handle">' + (a.handle || "") + "</p></div></div>" : "") +
        '<h1 class="qz-title qz-about__title">' + s.title + "</h1>" +
        s.paragraphs.map(function (p) { return '<p class="qz-text">' + p + "</p>"; }).join("") +
        cta(s.cta) +
        "</section>";
    },

    // Tela de virada depois de uma pergunta de crença
    insight: function (i) {
      var q = Q[i], s = q.insight, chosen = state.answers[q.key];
      var opt = chosen != null ? q.options[chosen] : null;
      var virada = opt && opt.virada;
      var picked = opt ? opt.label : "";
      // Quebra de objeção: cada resposta tem o próprio título, texto e lista (insight.byOption[id])
      var by = s.byOption && opt && s.byOption[opt.id];
      if (by) {
        return '<section class="qz-screen qz-center qz-insight qz-insight--by">' +
          '<p class="qz-insight__you">Você respondeu: <strong>' + picked + "</strong></p>" +
          '<span class="qz-insight__bulb" aria-hidden="true">💡</span>' +
          '<p class="qz-insight__badge">' + s.badge + "</p>" +
          '<h1 class="qz-title">' + by.title + "</h1>" +
          '<p class="qz-text">' + by.text + "</p>" +
          (by.points ? '<ul class="qz-insight__list">' + by.points.map(function (p) { return "<li>" + p + "</li>"; }).join("") + "</ul>" : "") +
          cta(by.cta || s.cta) +
          "</section>";
      }
      // Com "virada", a própria resposta vira o título e sai da lista (tela mais curta, botão sem rolar)
      var title = virada ? 'Para começar, você <span class="hl">não precisa ' + virada + "</span>." : s.title;
      var points = virada ? s.points.filter(function (p) { return p.toLowerCase().indexOf(virada.toLowerCase()) < 0; }) : s.points;
      if (virada && points.length === s.points.length) points = points.slice(1); // mantém a lista com no máximo 3 itens
      return '<section class="qz-screen qz-center qz-insight">' +
        (picked && !virada ? '<p class="qz-insight__you">Você respondeu: <strong>' + picked + "</strong></p>" : "") +
        '<p class="qz-insight__badge">' + s.badge + "</p>" +
        '<h1 class="qz-title">' + title + "</h1>" +
        '<p class="qz-text">' + s.text + "</p>" +
        '<ul class="qz-insight__list">' + points.map(function (p) { return "<li>" + p + "</li>"; }).join("") + "</ul>" +
        cta(s.cta) +
        "</section>";
    },

    loading: function () {
      var s = D.loading;
      return '<section class="qz-screen qz-center qz-loading">' +
        '<div class="qz-ring" aria-hidden="true"></div>' +
        '<h1 class="qz-title">' + s.title + "</h1>" +
        '<p class="qz-sub">' + s.text + "</p>" +
        '<div class="qz-checks">' +
        s.items.map(function (t) {
          return '<div class="qz-check"><div class="qz-check__row"><span>' + t + '</span><span class="qz-check__pct">0%</span></div>' +
            '<div class="qz-check__bar"><i></i></div></div>';
        }).join("") +
        "</div>" +
        '<p class="qz-done">' + s.done + "</p>" +
        "</section>";
    },

    result: function () {
      var s = D.result;
      // 1) Diagnóstico: as respostas da pessoa, em linhas
      var rows = (s.diagRows || []).map(function (r) { return [r.label, answerOf(r.key)]; })
        .filter(function (r) { return r[1]; });
      // 2) Por que combina: experiência + objeção + idade + base
      var fit = [];
      var ex = optId("experiencia");
      var vd = optId("video");
      if (vd && s.videoFit && s.videoFit[vd]) fit.push(s.videoFit[vd]);
      else if (ex && s.fit && s.fit[ex]) fit.push(s.fit[ex]);
      var ob = optId("objecao");
      if (ob && s.objection && s.objection[ob]) fit.push(s.objection[ob]);
      if (optId("idade") === "30+" && s.over30) fit.push(s.over30);
      if (s.fitBase) fit.push(s.fitBase);
      // Título: meta escolhida + final pela experiência
      var mq = Q.filter(function (x) { return x.key === "meta"; })[0], mi = state.answers.meta;
      var goal = mq && mi != null && mq.options[mi] ? mq.options[mi].goal : null;
      var title = goal
        ? s.title.replace("{meta}", goal).replace("{video}", (s.titleVideo || {})[vd] || "").replace("{fim}", (s.titleEnd || {})[ex] || s.titleEnd.zero)
        : s.titleFallback.replace("{nicho}", answerOf("nicho") || "");
      var nq = Q.filter(function (x) { return x.key === "nicho"; })[0];
      return '<section class="qz-screen qz-center qz-result' + (s.compact ? " qz-result--compact" : "") + '">' +
        '<p class="qz-badge"><span aria-hidden="true">✔</span> ' + s.badge + "</p>" +
        '<h1 class="qz-title">' + title + "</h1>" +
        (s.subtitle ? '<p class="qz-sub">' + s.subtitle + "</p>" : "") +
        (nq && nq.options[state.answers.nicho] ? pageCard(nq.options[state.answers.nicho]) : "") +
        (rows.length ? '<div class="qz-diag"><h2 class="qz-diag__title">' + s.diagTitle + "</h2>" + rows.map(function (r) {
          return '<div class="qz-diag__row"><span>' + r[0] + "</span><strong>" + r[1] + "</strong></div>";
        }).join("") + "</div>" : "") +
        (s.alertTitle ? '<div class="qz-alert"><p class="qz-alert__title">' + s.alertTitle + "</p>" + (s.alertText ? "<p>" + s.alertText + "</p>" : "") + "</div>" : "") +
        (fit.length ? '<div class="qz-fit">' + (s.fitTitle ? '<h2 class="qz-fit__title">' + s.fitTitle + "</h2>" : "") + "<ul>" +
          fit.map(function (t) { return "<li>" + t + "</li>"; }).join("") + "</ul></div>" : "") +
        cta(s.cta) +
        "</section>";
    },

    // Prova social logo depois de uma pergunta de dificuldade
    proof: function (i) {
      var q = Q[i], s = q.proof, chosen = state.answers[q.key];
      var picked = chosen != null && q.options[chosen] ? q.options[chosen].label : "";
      return '<section class="qz-screen qz-center qz-insight qz-proofscreen">' +
        (picked && !s.hideAnswer ? '<p class="qz-insight__you">Você respondeu: <strong>' + picked + "</strong></p>" : "") +
        '<p class="qz-insight__badge">' + s.badge + "</p>" +
        '<h1 class="qz-title">' + s.title + "</h1>" +
        '<div class="qz-case">' +
        '<p class="qz-text">' + s.caseText + "</p>" +
        '<div class="qz-audio">' +
        img(s.casePhoto, "qz-audio__avatar") +
        '<button class="qz-audio__btn" type="button" data-audio aria-label="Ouvir depoimento da Poliana">' +
        '<svg class="i-play" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg>' +
        '<svg class="i-pause" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/></svg></button>' +
        '<div class="qz-audio__meta"><span class="qz-audio__name">' + s.caseName + '</span><span class="qz-audio__track"><i></i></span></div>' +
        '<span class="qz-audio__time">' + s.audio.duration + "</span>" +
        '<audio preload="none" src="' + s.audio.src + '"></audio>' +
        "</div>" +
        '<p class="qz-audio__hint">' + s.audioHint + "</p>" +
        (s.casePrint ? '<div class="qz-media qz-media--print">' + img(s.casePrint) + "</div>" : "") +
        "</div>" +
        '<p class="qz-proof">' + s.proof + "</p>" +
        cta(s.cta) +
        "</section>";
    },

    gift: function () {
      var s = D.gift;
      if (s.raspar) {
        return '<section class="qz-screen qz-center">' +
          '<h1 class="qz-title">' + s.title + "</h1>" +
          '<p class="qz-sub">' + s.text + "</p>" +
          '<div class="qz-scratch" data-scratch>' +
          '<div class="qz-scratch__prize"><b>' + s.prize + "</b><ul>" +
          s.prizeItems.map(function (t) { return "<li>✓ " + t + "</li>"; }).join("") +
          "</ul></div>" +
          '<canvas class="qz-scratch__cv" aria-hidden="true" data-cover="' + s.cover + '"></canvas></div>' +
          '<p class="qz-note">👆 ' + s.hint + "</p>" +
          '<button class="qz-scratch__skip" type="button" data-reveal>' + s.skip + "</button>" +
          "</section>";
      }
      return '<section class="qz-screen qz-center">' +
        '<h1 class="qz-title">' + s.title + "</h1>" +
        '<p class="qz-sub">' + s.text + "</p>" +
        '<div class="qz-gifts">' +
        [1, 2, 3].map(function (n) {
          return '<button class="qz-gift" type="button" data-gift style="--d:' + (n * 0.25) + 's"><span>' + n + "</span>" +
            '<img src="' + s.image + '" width="200" height="200" alt="Caixa de presente ' + n + '"></button>';
        }).join("") +
        "</div>" +
        '<p class="qz-note">👆 ' + s.hint + "</p>" +
        '<div class="qz-gift-loading" hidden><p class="qz-gift-loading__title">' + s.loading + '</p>' +
        '<p class="qz-gift-loading__pct">0%</p><div class="qz-check__bar"><i></i></div></div>' +
        "</section>";
    },

    bonus: function () {
      return '<section class="qz-screen qz-center">' + bonusBody(D.bonus, "data-next") + "</section>";
    },

    offer: function () {
      var s = D.offer;
      var price = CFG[ofertaChave()] || {};
      var isMinor = optId("idade") === "menor" && !!s.minor;
      var ctaLabel = s.cta.replace("{preco}", price.precoVista || "").replace(/\s+POR\s*$/, "");
      // Preço à vista em destaque (verde, grande) e o parcelado embaixo
      var vista = (price.precoVista || "").replace(/^R\$\s*/, "");
      // Preço cheio riscado + % de desconto, quando configurado
      var toNum = function (v) { return parseFloat(String(v || "").replace(/[^\d,]/g, "").replace(",", ".")); };
      var off = price.precoDe ? Math.round((1 - toNum(price.precoVista) / toNum(price.precoDe)) * 100) : 0;
      var priceHtml = price.precoVista ?
        '<div class="qz-price">' +
        '<p class="qz-price__label">' + (s.priceLabel || "Acesso completo + todos os bônus") + "</p>" +
        (price.precoDe ? '<p class="qz-price__from">De <s>' + price.precoDe + "</s> por apenas" +
          (off > 0 ? ' <span class="qz-price__off">' + off + "% OFF</span>" : "") + "</p>" : "") +
        (s.priceAnim && price.precoDe ?
          '<p class="qz-price__main" data-price-anim data-de="' + toNum(price.precoDe) + '" data-por="' + toNum(price.precoVista) + '"><small>R$</small><span>' + vista + "</span></p>" :
          '<p class="qz-price__main' + (s.priceGlow ? " qz-price__main--glow" : "") + '"><small>R$</small>' + vista + "</p>") +
        (s.priceSuffix ? '<p class="qz-price__pix">' + (s.priceToday ? s.priceToday + " " : "") + (price.precoVista || "") + " " + s.priceSuffix + "</p>" : "") +
        (price.parcelas ? '<p class="qz-price__alt">ou <strong>' + price.parcelas + "</strong></p>" : "") +
        priceNotes(s) +
        "</div>" : "";

      // "Seu plano": as respostas do quiz em linhas (mesmo visual do diagnóstico)
      var planRows = s.plan ? s.plan.rows.map(function (r) { return [r.label, answerOf(r.key)]; })
        .filter(function (r) { return r[1]; }) : [];
      var planHtml = planRows.length ? '<div class="qz-diag qz-plan"><h2 class="qz-diag__title">' + s.plan.title + "</h2>" +
        planRows.map(function (r) { return '<div class="qz-diag__row"><span>' + r[0] + "</span><strong>" + r[1] + "</strong></div>"; }).join("") +
        "</div>" : "";
      return '<section class="qz-screen">' +
        '<div class="qz-media qz-media--flush">' + img(s.banner, "", true) + "</div>" +
        '<p class="qz-eyebrow">' + s.eyebrow + "</p>" +
        '<h1 class="qz-title">' + s.title + "</h1>" +
        '<p class="qz-sub">' + s.subtitle + "</p>" +
        planHtml +

        '<div class="qz-pillars">' + s.pillars.map(function (p) {
          if (p.anim && ANIM[p.anim]) {
            return '<div class="qz-pillar qz-pillar--anim"><span class="qz-anim qz-anim--' + p.anim + '" aria-hidden="true">' + ANIM[p.anim] + "</span>" +
              "<div><h2>" + p.title + "</h2><p>" + p.text + "</p></div></div>";
          }
          return '<div class="qz-pillar"><span class="qz-pillar__icon" aria-hidden="true">' + p.emoji + "</span>" +
            "<div><h2>" + p.title + "</h2><p>" + p.text + "</p></div></div>";
        }).join('<div class="qz-pillar-arrow" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 4v15M5 12l7 7 7-7"/></svg></div>') + "</div>" +

        (s.proofs && s.proofs.length ? '<h2 class="qz-h2 qz-center qz-gap">' + s.proofTitle + "</h2>" +
        // Provas em loop automático (a lista vai duas vezes; a segunda é só visual)
        '<div class="qz-marquee qz-marquee--proof" aria-label="Resultados de alunos"><div class="qz-marquee__track">' +
        s.proofs.map(function (p, i) { return proofCard(p, i, false); }).join("") +
        s.proofs.map(function (p, i) { return proofCard(p, i, true); }).join("") +
        "</div></div>" : "") +

        tourHtml(s.tour) +

        bonusSectionHtml(s.bonusSection) +

        '<div class="qz-stack" id="qz-price">' +
        (isMinor ? "" : natalHtml()) +
        (s.valueStack ? valueStackHtml(s.valueStack) :
          barraHtml(s.barra) +
          '<h2 class="qz-h2 qz-center">' + (blackAtiva() && s.black.stackTitle ? s.black.stackTitle : s.stackTitle) + "</h2>" +
          '<ul class="qz-stack__list">' + s.stack.map(function (it) {
            return "<li>" + (it.image ? '<img src="' + it.image + '" alt="" width="48" height="60" loading="lazy" decoding="async">' : '<span class="qz-stack__check" aria-hidden="true">✓</span>') +
              "<div><strong>" + it.title + "</strong>" + (it.text ? "<span>" + it.text + "</span>" : "") + "</div>" +
              (it.de ? '<s class="qz-stack__de">' + it.de + "</s>" : "") +
              (it.inc ? '<span class="qz-stack__de qz-stack__inc">' + it.inc + "</span>" : "") + "</li>";
          }).join("") + "</ul>") +
        priceHtml +
        countdownHtml() +
        (isMinor ? minorBlock(s.minor) :
          checkoutCta(ctaLabel, "oferta", "qz-cta--main") +
          (s.payNote ? '<p class="qz-paynote">' + s.payNote + "</p>" : "") +
          '<p class="qz-trust">' + s.trust + "</p>") +
        "</div>" +

        // Com o "tour" no alto da oferta, o carrossel antigo de módulos não aparece mais aqui embaixo
        (s.tour ? "" : modulesHtml(s.modules)) +

        '<div class="qz-guarantee">' + selo7Html() +
        '<h2 class="qz-h2">' + s.guarantee.title + "</h2>" +
        '<p class="qz-text">' + s.guarantee.text + "</p>" +
        '<ul class="qz-guarantee__list">' + s.guarantee.list.map(function (t) { return "<li>✅ " + t + "</li>"; }).join("") + "</ul>" +
        '<p class="qz-guarantee__footer">' + s.guarantee.footer + "</p>" +
        (isMinor ? "" : checkoutCta(s.guarantee.cta, "garantia")) +
        "</div>" +

        '<h2 class="qz-h2 qz-center qz-gap">Dúvidas frequentes</h2>' +
        '<div class="qz-faq">' + s.faq.map(function (f) {
          return "<details><summary>" + f.q + "</summary><p>" + f.a + "</p></details>";
        }).join("") + "</div>" +
        "</section>";
    }
  };

  function htmlFor(name) {
    if (name.charAt(0) === "q" && name !== "q") return screens.question(+name.slice(1));
    if (name.indexOf("ins") === 0) return screens.insight(+name.slice(3));
    if (name.indexOf("prf") === 0) return screens.proof(+name.slice(3));
    if (name.indexOf("rvl") === 0) return screens.reveal(+name.slice(3));
    return screens[name]();
  }

  /* ───────────── Pré-carregamento das imagens da próxima tela ───────────── */

  function preload(name) {
    if (!name) return;
    var srcs = [];
    if (name === "about") srcs = D.about.author ? [D.about.author.avatar] : [];
    else if (name.indexOf("prf") === 0) { var p = Q[+name.slice(3)].proof; srcs = [p.casePhoto.src].concat(p.casePrint ? [p.casePrint.src] : []); }
    else if (name === "gift") srcs = [D.gift.image];
    else if (name === "bonus") srcs = D.bonus.items.map(function (b) { return b.image.src; });
    else if (name === "offer") srcs = [D.offer.banner.src];
    else if (name.charAt(0) === "q") { var q = Q[+name.slice(1)]; if (q && q.image) srcs = [q.image.src]; }
    srcs.forEach(function (s) { var i = new Image(); i.decoding = "async"; i.src = s; });
  }

  /* ───────────── Navegação ───────────── */

  var busy = false;
  var depth = 0; // etapas do quiz no histórico desta visita (para o botão voltar não sair da página)

  function render(step, animate) {
    var name = FLOW[step];
    Journey.step(step);
    if (PREVIA) PREVIA.aoMudar(step);
    var paint = function () {
      app.innerHTML = htmlFor(name);
      window.scrollTo(0, 0);
      var screen = app.firstElementChild;
      if (animate && !reduceMotion) screen.classList.add("is-in");
      bind(name, screen);
      busy = false;
    };

    var pct = Math.round(step / (FLOW.length - 1) * 100);
    bar.style.width = Math.max(pct, 4) + "%";
    progress.setAttribute("aria-valuenow", pct);
    backBtn.hidden = !!NO_BACK[name] || step === 0;
    // Na tela inicial a barra de progresso some, para o botão de começar aparecer sem rolar em celulares menores
    if (header) header.style.display = name === "intro" ? "none" : "";
    blackBar(name === "offer" && blackAtiva());
    document.body.classList.toggle("qz-is-intro", name === "intro");

    if (animate && !reduceMotion && app.firstElementChild) {
      app.firstElementChild.classList.add("is-out");
      setTimeout(paint, 160);
    } else {
      paint();
    }
    preload(FLOW[step + 1]);
  }

  function go(step, push) {
    if (step < 0 || step >= FLOW.length) return;
    busy = true;
    state.step = step;
    save();
    if (push !== false) { history.pushState({ qz: step }, "", location.pathname + location.search); depth++; }
    render(step, true);
  }

  function next() { if (!busy) go(state.step + 1); }

  function prevStep(from) {
    var s = from - 1;
    while (s > 0 && TRANSIENT[FLOW[s]]) s--;
    return s;
  }

  backBtn.addEventListener("click", function () {
    if (busy) return;
    if (depth > 0) { history.back(); return; }
    // Página recarregada no meio do quiz: não há etapa anterior no histórico
    var prev = prevStep(state.step);
    history.replaceState({ qz: prev }, "", location.pathname + location.search);
    busy = true;
    state.step = prev;
    save();
    render(prev, true);
  });

  window.addEventListener("popstate", function (e) {
    // Com o popup dos bônus aberto, voltar do celular não faz nada (a única saída é o botão do popup)
    if (popOpen) { history.pushState({ qz: state.step }, "", location.pathname + location.search); return; }
    var step = e.state && typeof e.state.qz === "number" ? e.state.qz : 0;
    // Voltar do celular/navegador a partir dos bônus ou da oferta: continua na mesma tela
    var trava = TRAVA_VOLTA ? FLOW.indexOf(TRAVA_VOLTA) : -1;
    if (trava > -1 && state.step >= trava && step < state.step) {
      history.pushState({ qz: state.step }, "", location.pathname + location.search);
      return;
    }
    if (step < state.step) depth = Math.max(0, depth - 1); else depth++;
    if (TRANSIENT[FLOW[step]]) step = prevStep(step);
    busy = true;
    state.step = step;
    save();
    render(step, true);
  });

  /* ───────────── Interações de cada tela ───────────── */

  function vibrate() { try { if (navigator.vibrate) navigator.vibrate(12); } catch (e) { /* ignore */ } }

  function bind(name, root) {
    bindCounters(root);
    if (name === "intro") bindBuilder(root);
    if (name === "offer") bindPriceAnim(root);
    $$("[data-next]", root).forEach(function (b) {
      b.addEventListener("click", function () {
        if (b.hasAttribute("data-start")) VG.track("quizStart");
        next();
      });
    });

    if (name.charAt(0) === "q" && name !== "q") {
      var q = Q[+name.slice(1)];
      if (q.layout === "carousel") bindNiches(root);
      $$("[data-answer]", root).forEach(function (b) {
        b.addEventListener("click", function () {
          if (busy) return;
          busy = true;
          vibrate();
          $$("[data-answer]", root).forEach(function (o) { o.classList.remove("is-selected"); o.setAttribute("aria-pressed", "false"); });
          b.classList.add("is-selected");
          b.setAttribute("aria-pressed", "true");
          state.answers[q.key] = +b.getAttribute("data-answer");
          Journey.answer(q.key, q.options[state.answers[q.key]].label);
          setTimeout(function () { busy = false; next(); }, reduceMotion ? 0 : 260);
        });
      });
    }

    if (name === "loading") runLoading(root);
    if (name.indexOf("prf") === 0) bindAudio(root);
    if (name === "gift") bindGift(root);
    if (name === "offer") bindOffer(root);
  }

  function countUp(el, barEl, ms, done) {
    var start = null;
    function frame(t) {
      if (start === null) start = t;
      var p = Math.min(1, (t - start) / ms);
      var eased = 1 - Math.pow(1 - p, 2);
      var v = Math.round(eased * 100);
      el.textContent = v + "%";
      barEl.style.width = v + "%";
      if (p < 1) requestAnimationFrame(frame); else if (done) done();
    }
    requestAnimationFrame(frame);
  }

  function runLoading(root) {
    var checks = $$(".qz-check", root);
    var dur = reduceMotion ? 300 : 1100;
    var i = 0;
    (function step() {
      if (FLOW[state.step] !== "loading") return; // saiu da tela
      var c = checks[i];
      if (!c) {
        $(".qz-done", root).classList.add("is-visible");
        if (PREVIA && PREVIA.parado === state.step) return; // aberta direto no editor: fica na tela
        setTimeout(function () { if (FLOW[state.step] === "loading") go(state.step + 1, false); history.replaceState({ qz: state.step }, ""); }, reduceMotion ? 300 : 900);
        return;
      }
      c.classList.add("is-active");
      countUp($(".qz-check__pct", c), $(".qz-check__bar i", c), dur, function () { c.classList.add("is-done"); i++; step(); });
    })();
  }

  function bindAudio(root) {
    var audio = $("audio", root);
    var btn = $("[data-audio]", root);
    var fill = $(".qz-audio__track i", root);
    var time = $(".qz-audio__time", root);
    var fmt = function (s) { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ":" + ("0" + (s % 60)).slice(-2); };
    btn.addEventListener("click", function () {
      if (audio.paused) { audio.play().catch(function () { VG.toast("Não foi possível tocar o áudio."); }); }
      else audio.pause();
    });
    audio.addEventListener("play", function () { btn.classList.add("is-playing"); });
    audio.addEventListener("pause", function () { btn.classList.remove("is-playing"); });
    var initial = time.textContent;
    audio.addEventListener("timeupdate", function () {
      var d = audio.duration;
      if (d && isFinite(d)) {
        fill.style.width = (audio.currentTime / d * 100) + "%";
        time.textContent = fmt(d - audio.currentTime);
      } else {
        time.textContent = fmt(audio.currentTime); // servidor sem duração: mostra o tempo decorrido
      }
    });
    audio.addEventListener("ended", function () { fill.style.width = "0%"; time.textContent = initial; });
  }

  // Raspadinha: camada dourada num canvas; abre sozinha com ~45% raspado. O botão "revelar" é a reserva.
  var popOpen = false;
  function bindScratch(root) {
    var box = $("[data-scratch]", root), cv = $("canvas", box), skip = $("[data-reveal]", root), ctx = cv.getContext("2d");
    var dpr = Math.min(2, window.devicePixelRatio || 1), W = 0, H = 0, done = false, drawing = false, last = null, moves = 0;
    function paint() {
      var r = box.getBoundingClientRect(); W = r.width; H = r.height;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var g = ctx.createLinearGradient(0, 0, W, H);
      g.addColorStop(0, "#c9a24a"); g.addColorStop(.5, "#f4df9f"); g.addColorStop(1, "#b88a2c");
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "rgba(255,255,255,.2)";
      for (var i = -H; i < W; i += 20) { ctx.save(); ctx.translate(i, 0); ctx.rotate(Math.PI / 4); ctx.fillRect(0, 0, 7, H * 2); ctx.restore(); }
      ctx.fillStyle = "#4b3507"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.font = "800 22px " + (getComputedStyle(box).fontFamily || "sans-serif");
      ctx.fillText(cv.getAttribute("data-cover"), W / 2, H / 2);
    }
    function pos(e) { var r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
    function percent() {
      var d = ctx.getImageData(0, 0, cv.width, cv.height).data, n = 0, t = 0;
      for (var i = 3; i < d.length; i += 64) { t++; if (d[i] < 128) n++; }
      return n / t;
    }
    function reveal() {
      if (done) return; done = true; vibrate();
      cv.classList.add("is-open"); box.classList.add("is-open"); skip.hidden = true;
      var dica = $(".qz-note", root); if (dica) dica.hidden = true;
      setTimeout(D.gift.popup ? abrirPopup : next, reduceMotion ? 200 : (D.gift.popup ? 650 : 1500));
    }
    // Popup com os 2 bônus por cima do presente. Pula a tela "bonus" (conta como alcançada) e leva direto à oferta.
    function abrirPopup() {
      if (popOpen) return;
      popOpen = true;
      var bi = FLOW.indexOf("bonus"); if (bi > -1) Journey.step(bi);
      var pop = document.createElement("div");
      pop.className = "qz-pop"; pop.setAttribute("role", "dialog"); pop.setAttribute("aria-modal", "true");
      pop.innerHTML = '<div class="qz-pop__card">' + bonusBody(D.bonus, "data-pop-go") + "</div>";
      document.body.appendChild(pop);
      requestAnimationFrame(function () { pop.classList.add("is-on"); });
      var go2 = $("[data-pop-go]", pop);
      if (go2) go2.addEventListener("click", function () {
        popOpen = false; pop.remove(); vibrate();
        go(FLOW.indexOf("offer"));
      });
    }
    function scratch(from, to) {
      ctx.globalCompositeOperation = "destination-out"; ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.lineWidth = 46;
      ctx.beginPath(); ctx.moveTo(from.x, from.y); ctx.lineTo(to.x, to.y); ctx.stroke();
    }
    cv.addEventListener("pointerdown", function (e) { if (done) return; drawing = true; last = pos(e); scratch(last, { x: last.x + .1, y: last.y }); try { cv.setPointerCapture(e.pointerId); } catch (x) { /* ignore */ } e.preventDefault(); });
    cv.addEventListener("pointermove", function (e) {
      if (!drawing || done) return;
      var p = pos(e); scratch(last, p); last = p;
      if (++moves % 6 === 0 && percent() > .45) reveal();
    });
    var stop = function () { drawing = false; if (!done && moves && percent() > .45) reveal(); };
    cv.addEventListener("pointerup", stop); cv.addEventListener("pointercancel", stop);
    skip.addEventListener("click", reveal);
    requestAnimationFrame(paint);
  }

  function bindGift(root) {
    if ($("[data-scratch]", root)) { bindScratch(root); return; }
    var grid = $(".qz-gifts", root);
    $$("[data-gift]", root).forEach(function (g) {
      g.addEventListener("click", function () {
        if (grid.classList.contains("has-pick")) return;
        vibrate();
        grid.classList.add("has-pick");
        g.classList.add("is-picked");
        setTimeout(function () {
          var box = $(".qz-gift-loading", root);
          box.hidden = false;
          countUp($(".qz-gift-loading__pct", box), $(".qz-check__bar i", box), reduceMotion ? 300 : 1400, function () {
            setTimeout(next, 250);
          });
        }, reduceMotion ? 0 : 550);
      });
    });
  }

  var completedTracked = false;

  function bindOffer(root) {
    if (!completedTracked) {
      completedTracked = true;
      VG.track("quizComplete", { meta_escolhida: answerOf("meta") || "" });
    }
    if (ladoCheckout()) {
      Journey.answer("checkout_teste", ladoCheckout());
      // Para conferir no painel por que cada visitante foi para cada checkout
      if (sinalPais.fuso) Journey.answer("checkout_fuso", sinalPais.fuso);
      if (sinalPais.idioma) Journey.answer("checkout_idioma", sinalPais.idioma);
    }
    Journey.flush();
    bindModules(root);
    bindCountdown(root);
    bindBarra(root);
    bindValueStack(root);
    bindBonusExtras(root);

    $$("[data-checkout]", root).forEach(function (a) { bindCheckout(a); });
    bindNatal(root);
  }

  function bindCheckout(a) {
    if (!a) return;
    a.addEventListener("click", function (e) {
      if (a.getAttribute("href") === "#") {
        e.preventDefault();
        VG.toast("Link do checkout ainda não configurado.");
        return;
      }
      VG.track("checkoutClick", { meta_escolhida: answerOf("meta") || "", tempo: answerOf("tempo") || "" });
      Journey.checkout(a.getAttribute("data-checkout"));
    });
  }

  /* ───────────── Início ───────────── */

  history.replaceState({ qz: state.step }, "", location.pathname + location.search);
  render(state.step, false);
})();
