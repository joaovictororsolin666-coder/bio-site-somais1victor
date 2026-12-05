/* ==========================================================================
   Cópia editável do quiz do MPV para o /painel-quiz.
   Guarda o mesmo conteúdo do quiz-data.js e usa o mesmo motor do /quiz (ver qm-loader.js),
   então telas, animações e responsividade ficam iguais às do quiz que está no ar.
   ========================================================================== */
(function () {
  "use strict";

  var QB = (window.QB = window.QB || {});

  QB.modeloMPV = function () {
    if (!window.QUIZ_DATA) return null;
    var dados = JSON.parse(JSON.stringify(window.QUIZ_DATA));
    delete dados.id;
    delete dados.painel;
    return { id: "mpv", nome: "MPV · Método Primeira Venda", motor: "original", dados: dados, preco: {}, links: {} };
  };
})();
