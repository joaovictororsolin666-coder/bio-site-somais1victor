/* Página pública do quiz: /q?s=endereco (versão publicada) ou /q.html?previa=endereco (rascunho deste navegador) */
(function () {
  "use strict";
  var QB = window.QB;
  var raiz = document.getElementById("quiz");
  var params = new URLSearchParams(location.search);
  var slug = params.get("s"), previa = params.get("previa");
  var VG = window.VG || { track: function () {}, withUtms: function (u) { return u; } };
  var endpoint = ((window.SITE_CONFIG || {}).form || {}).endpoint;

  function aviso(t) { raiz.innerHTML = '<p class="qq-carregando">' + QB.esc(t) + "</p>"; }

  function abrir(quiz) {
    // A cópia do MPV usa o motor e o visual do /quiz
    if (quiz.motor === "original") return location.replace("/quiz-copia.html" + location.search);
    document.title = quiz.nome;
    QB.aplicarTema(document.body, quiz.tema);
    document.body.style.background = QB.corSegura((quiz.tema || {}).fundo, "#080808");
    document.body.style.color = QB.corSegura((quiz.tema || {}).texto, "#f5f5f4");
    QB.rodar(raiz, quiz, {
      urlFinal: VG.withUtms,
      aoComecar: function () { VG.track("quizStart", { quiz: quiz.id }); },
      aoCheckout: function () { VG.track("checkoutClick", { quiz: quiz.id }); }
    });
  }

  if (previa) {
    var lista = [];
    try { lista = JSON.parse(localStorage.getItem("vg_qb_quizzes")) || []; } catch (e) { /* ignore */ }
    var q = lista.filter(function (x) { return x.id === previa; })[0];
    return q ? abrir(q) : aviso("Rascunho não encontrado neste navegador.");
  }
  if (!slug || !/^[a-z0-9-]{1,40}$/.test(slug)) return aviso("Quiz não encontrado.");

  // Mostra na hora a cópia que este celular já viu e atualiza a cópia para a próxima visita
  var CHAVE = "vg_qb_pub_" + slug, aberto = false;
  try { var c = JSON.parse(sessionStorage.getItem(CHAVE)); if (c) { abrir(c); aberto = true; } } catch (e) { /* ignore */ }

  fetch(endpoint, { method: "POST", body: new URLSearchParams({ action: "qb_public", id: slug }) })
    .then(function (r) { return r.json(); })
    .then(function (r) {
      if (!r.ok || !r.qb) throw new Error();
      try { sessionStorage.setItem(CHAVE, r.quiz); } catch (e) { /* ignore */ }
      if (!aberto) abrir(JSON.parse(r.quiz));
    })
    .catch(function () { if (!aberto) aviso("Quiz não encontrado ou ainda não publicado."); });
})();
