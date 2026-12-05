/* ==========================================================================
   Editor de quiz (/painel-quiz). Salva sozinho neste navegador; "Salvar online" e "Publicar"
   usam o Apps Script (integracoes/quiz-builder.gs), com a mesma senha do /painel.
   ========================================================================== */
(function () {
  "use strict";

  var QB = window.QB, esc = QB.esc;
  var CHAVE = "vg_qb_quizzes", SENHA = "vg_painel";
  var endpoint = ((window.SITE_CONFIG || {}).form || {}).endpoint;
  var $ = function (s) { return document.querySelector(s); };

  var lista = [], quiz, etapa = 0, aberto = "", execucao = null, senhaSessao = "", relogio;

  /* ───────────── Guardar ───────────── */

  function carregar() {
    try { lista = JSON.parse(localStorage.getItem(CHAVE)) || []; } catch (e) { lista = []; }
    if (!lista.length) lista = [QB.modelo("funil")];
    // Na primeira vez neste navegador, traz a cópia do quiz do MPV
    var mpv = QB.modeloMPV && QB.modeloMPV();
    try {
      if (mpv && !localStorage.getItem("vg_qb_mpv")) {
        if (!lista.some(function (q) { return q.id === "mpv"; })) lista.unshift(mpv);
        localStorage.setItem("vg_qb_mpv", "1");
      }
    } catch (e) { /* sem storage */ }
    quiz = lista[0];
  }

  function guardar() {
    try { localStorage.setItem(CHAVE, JSON.stringify(lista)); estado("Salvo neste navegador"); }
    catch (e) { estado("Sem espaço no navegador: use imagens menores ou links"); }
  }

  function estado(t) { $("#estado").textContent = t; }

  // mudou(true) redesenha os formulários; sem isso só a prévia, para não tirar o cursor do campo
  function mudou(tudo) {
    guardar();
    if (tudo) desenhar(); else { clearTimeout(relogio); relogio = setTimeout(previa, 250); }
  }

  function atual() { return quiz.etapas[etapa]; }

  /* ───────────── Prévia ───────────── */

  function previa() {
    if (execucao) execucao.parar();
    execucao = QB.rodar($("#previa"), quiz, { inicio: etapa, mostrarTudo: true, abrir: function (u) { estado("Na prévia o link não abre: " + u.slice(0, 60)); } });
  }

  /* ───────────── Pequenos construtores de campo ───────────── */

  function el(tag, attrs, filhos) {
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) { if (k in n && k !== "list") n[k] = attrs[k]; else n.setAttribute(k, attrs[k]); });
    (filhos || []).forEach(function (f) { if (f != null) n.append(f); });
    return n;
  }

  function botao(texto, titulo, fazer, cls) {
    return el("button", { type: "button", textContent: texto, title: titulo, className: cls || "ed-mini", onclick: function (e) { e.stopPropagation(); fazer(); } });
  }

  function rotulo(texto, controle) { return el("label", { className: "ed-campo" }, [texto, controle]); }

  function escolha(valor, opcoes, aoMudar) {
    var s = el("select", {}, opcoes.map(function (o) { return el("option", { value: o[0], textContent: o[1] }); }));
    s.value = valor || opcoes[0][0];
    s.onchange = function () { aoMudar(s.value); };
    return s;
  }

  function destinos(primeiro) {
    return [["", primeiro]].concat(quiz.etapas.map(function (e, i) { return [e.id, (i + 1) + ". " + e.nome]; }));
  }

  function mover(arr, de, para) {
    if (para < 0 || para >= arr.length) return false;
    arr.splice(para, 0, arr.splice(de, 1)[0]);
    return true;
  }

  function reduzirImagem(arquivo, pronto) {
    var img = new Image(), url = URL.createObjectURL(arquivo);
    img.onload = function () {
      var l = Math.min(900, img.width), c = el("canvas", { width: l, height: Math.round(img.height * l / img.width) });
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      pronto(c.toDataURL("image/webp", 0.72));
    };
    img.onerror = function () { estado("Não consegui ler essa imagem"); };
    img.src = url;
  }

  function campo(b, def) {
    var k = def[0], nome = def[1], tipo = def[2];
    function set(v, tudo) { b[k] = v; mudou(tudo); }
    var c;
    if (tipo === "area") c = el("textarea", { value: b[k] || "", rows: 3, oninput: function () { set(c.value); } });
    else if (tipo === "linha") c = el("input", { value: b[k] || "", oninput: function () { set(c.value); } });
    else if (tipo === "numero") c = el("input", { type: "number", value: b[k], oninput: function () { set(+c.value); } });
    else if (tipo === "linhas") c = el("textarea", { value: (b[k] || []).join("\n"), rows: 5, oninput: function () { set(c.value.split("\n")); } });
    else if (tipo === "escolha") c = escolha(b[k], def[3], function (v) { set(v, true); });
    else if (tipo === "etapa") c = escolha(b[k], destinos("Próxima"), function (v) { set(v); });
    else if (tipo === "marca") {
      c = el("input", { type: "checkbox", checked: !!b[k], onchange: function () { set(c.checked); } });
      return el("label", { className: "ed-campo ed-marcado" }, [c, nome]);
    } else if (tipo === "imagem") {
      var enviada = /^data:/.test(b[k] || "");
      var link = el("input", { value: enviada ? "" : b[k] || "", placeholder: enviada ? "Arquivo enviado (cole um link para trocar)" : "https://... ou assets/img/...", oninput: function () { set(link.value); } });
      var arq = el("input", { type: "file", accept: "image/*", onchange: function () { if (arq.files[0]) reduzirImagem(arq.files[0], function (d) { set(d, true); }); } });
      return el("div", { className: "ed-campo" }, [nome, link, arq]);
    } else if (tipo === "opcoes") {
      var caixa = el("div", { className: "ed-campo" }, [nome]);
      b.itens.forEach(function (o, i) {
        var emoji = el("input", { value: o.emoji, "aria-label": "Emoji", oninput: function () { o.emoji = emoji.value; mudou(); } });
        var texto = el("input", { value: o.texto, "aria-label": "Texto da opção", oninput: function () { o.texto = texto.value; mudou(); } });
        var curto = el("input", { value: o.curto || "", placeholder: "Resposta curta (opcional)", "aria-label": "Resposta curta", oninput: function () { o.curto = curto.value; mudou(); } });
        caixa.append(el("div", { className: "ed-opcao" }, [emoji, texto, botao("✕", "Remover opção", function () { b.itens.splice(i, 1); mudou(true); }), curto,
          escolha(o.destino, destinos("Leva para: próxima etapa"), function (v) { o.destino = v; mudou(); })]));
      });
      caixa.append(botao("+ Opção", "Adicionar opção", function () { b.itens.push({ emoji: "👉", texto: "Nova opção", destino: "" }); mudou(true); }, "ed-add"));
      return caixa;
    }
    return rotulo(nome, c);
  }

  function condicao(b) {
    var opcoes = [["", "Sempre"]];
    quiz.etapas.forEach(function (e) {
      e.blocos.forEach(function (p) {
        if (p.tipo !== "opcoes" || !p.chave) return;
        p.itens.forEach(function (o) { var r = o.curto || o.texto; opcoes.push([p.chave + "=" + r, p.chave + " = " + r]); });
      });
    });
    return rotulo("Mostrar este bloco", escolha(b.se || "", opcoes, function (v) { b.se = v; mudou(true); }));
  }

  /* ───────────── Desenho das colunas ───────────── */

  var arrastando = null;

  function desenhar() {
    etapa = Math.max(0, Math.min(etapa, quiz.etapas.length - 1));

    var sel = $("#quizzes");
    sel.replaceChildren.apply(sel, lista.map(function (q, i) { return el("option", { value: String(i), textContent: q.nome }); }));
    sel.value = String(lista.indexOf(quiz));

    $("#etapas").replaceChildren.apply($("#etapas"), quiz.etapas.map(function (e, i) {
      var nome = el("input", { value: e.nome, "aria-label": "Nome da etapa", oninput: function () { e.nome = nome.value; guardar(); },
        onfocus: function () { if (etapa !== i) { etapa = i; aberto = ""; desenhar(); var n = $("#etapas").children[i].querySelector("input"); n.focus(); } } });
      var li = el("li", { className: "ed-etapa" + (i === etapa ? " is-on" : ""), draggable: true }, [
        el("small", { textContent: String(i + 1) }), nome,
        botao("↑", "Subir", function () { if (mover(quiz.etapas, i, i - 1)) { etapa = i - 1; mudou(true); } }),
        botao("↓", "Descer", function () { if (mover(quiz.etapas, i, i + 1)) { etapa = i + 1; mudou(true); } }),
        botao("⧉", "Duplicar", function () {
          var c = JSON.parse(JSON.stringify(e)); c.id = QB.uid(); c.nome += " (cópia)"; c.blocos.forEach(function (b) { b.id = QB.uid(); });
          quiz.etapas.splice(i + 1, 0, c); etapa = i + 1; mudou(true);
        }),
        botao("✕", "Apagar etapa", function () { if (quiz.etapas.length > 1 && confirm('Apagar a etapa "' + e.nome + '"?')) { quiz.etapas.splice(i, 1); mudou(true); } })
      ]);
      li.onclick = function (ev) { if (ev.target.tagName !== "INPUT") { etapa = i; aberto = ""; desenhar(); } };
      li.ondragstart = function () { arrastando = i; };
      li.ondragover = function (ev) { ev.preventDefault(); };
      li.ondrop = function (ev) { ev.preventDefault(); if (arrastando !== null && mover(quiz.etapas, arrastando, i)) { etapa = i; mudou(true); } arrastando = null; };
      return li;
    }));

    function cfg(nome, obj, k, tipo) {
      var c = el("input", { type: tipo || "text", value: obj[k] || "", oninput: function () { obj[k] = c.value; mudou(); } });
      return rotulo(nome, c);
    }
    var nomeQuiz = el("input", { value: quiz.nome, oninput: function () { quiz.nome = nomeQuiz.value; $("#quizzes").selectedOptions[0].textContent = quiz.nome; mudou(); } });
    var slug = el("input", { value: quiz.id, onchange: function () {
      quiz.id = slug.value.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "quiz-" + QB.uid();
      mudou(true);
    } });
    $("#config").replaceChildren(rotulo("Nome", nomeQuiz), rotulo("Endereço: /q?s=", slug), cfg("Link geral do checkout", quiz, "checkout"), cfg("Checkout para quem está fora do Brasil (opcional)", quiz, "checkoutExterior"),
      cfg("Cor de destaque", quiz.tema, "cor", "color"), cfg("Cor do fundo", quiz.tema, "fundo", "color"), cfg("Cor do texto", quiz.tema, "texto", "color"));

    $("#blocos").replaceChildren.apply($("#blocos"), atual().blocos.length ? atual().blocos.map(function (b, i) {
      var def = QB.BLOCOS[b.tipo], arr = atual().blocos;
      var resumo = b.texto || b.titulo || b.chave || b.por || "";
      var cab = el("header", { draggable: true }, [
        el("span", { textContent: def.icone + " " + def.nome + (resumo ? " · " + resumo : "") }),
        botao("↑", "Subir", function () { if (mover(arr, i, i - 1)) mudou(true); }),
        botao("↓", "Descer", function () { if (mover(arr, i, i + 1)) mudou(true); }),
        botao("⧉", "Duplicar", function () { var c = JSON.parse(JSON.stringify(b)); c.id = QB.uid(); arr.splice(i + 1, 0, c); aberto = c.id; mudou(true); }),
        botao("✕", "Apagar bloco", function () { arr.splice(i, 1); mudou(true); })
      ]);
      cab.onclick = function () { aberto = aberto === b.id ? "" : b.id; desenhar(); };
      var caixa = el("div", { className: "ed-bloco" + (aberto === b.id ? " is-on" : "") }, [cab,
        aberto === b.id ? el("div", {}, def.campos.filter(function (c) {
          if (b.tipo !== "botao") return true;
          if (c[0] === "destino") return b.acao === "etapa";
          if (c[0] === "url") return b.acao === "link" || b.acao === "checkout";
          return true;
        }).map(function (c) { return campo(b, c); }).concat([condicao(b)])) : null]);
      cab.ondragstart = function () { arrastando = i; };
      caixa.ondragover = function (ev) { ev.preventDefault(); };
      caixa.ondrop = function (ev) { ev.preventDefault(); if (arrastando !== null && mover(arr, arrastando, i)) mudou(true); arrastando = null; };
      return caixa;
    }) : [el("p", { className: "ed-vazio", textContent: "Etapa vazia. Adicione um bloco acima." })]);

    previa();
  }

  /* ───────────── Online (Apps Script) ───────────── */

  function senha() {
    var s = senhaSessao;
    try { s = s || localStorage.getItem(SENHA) || ""; } catch (e) { /* ignore */ }
    if (!s) s = senhaSessao = window.prompt("Senha do painel:") || "";
    return s;
  }

  function pedir(dados) {
    var s = senha();
    if (!s) return Promise.reject(new Error("sem senha"));
    return fetch(endpoint, { method: "POST", body: new URLSearchParams(Object.assign({ senha: s }, dados)) })
      .then(function (r) { return r.json(); })
      .then(function (r) {
        if (r.ok && r.qb) return r;
        if (r.error === "senha_invalida") { senhaSessao = ""; throw new Error("senha incorreta"); }
        throw new Error(r.qb ? r.error : "o Apps Script ainda não tem o construtor instalado (integracoes/quiz-builder.gs)");
      });
  }

  function falhou(e) { estado("Não foi: " + e.message); alert("Não foi: " + e.message); }

  function enviar(publicar) {
    var json = JSON.stringify(quiz);
    if (json.length > 400000) return alert("Quiz grande demais para salvar online. Troque imagens enviadas por links.");
    if (publicar && !confirm('Publicar "' + quiz.nome + '"? Quem abrir /q?s=' + quiz.id + " verá esta versão.")) return;
    estado(publicar ? "Publicando..." : "Salvando online...");
    pedir({ action: "qb_save", id: quiz.id, nome: quiz.nome, quiz: json, publicar: publicar ? "sim" : "" }).then(function () {
      estado(publicar ? "Publicado" : "Salvo online");
      if (publicar) prompt("Publicado. Link do quiz:", location.origin + "/q?s=" + quiz.id);
    }).catch(falhou);
  }

  function buscar() {
    estado("Buscando...");
    pedir({ action: "qb_list" }).then(function (r) {
      if (!r.quizzes.length) return estado("Nenhum quiz salvo online");
      var n = prompt("Qual abrir?\n" + r.quizzes.map(function (q, i) { return (i + 1) + ". " + q.nome + " (" + q.id + ")"; }).join("\n"), "1");
      var alvo = r.quizzes[+n - 1];
      if (!alvo) return estado("");
      return pedir({ action: "qb_get", id: alvo.id }).then(function (g) {
        var novo = JSON.parse(g.quiz);
        var i = lista.findIndex(function (q) { return q.id === novo.id; });
        if (i > -1 && !confirm("Substituir a cópia deste navegador pela versão online?")) return;
        if (i > -1) lista[i] = novo; else lista.push(novo);
        quiz = novo; etapa = 0; mudou(true);
      });
    }).catch(falhou);
  }

  /* ───────────── Barra de cima ───────────── */

  function adicionarQuiz(q) { lista.push(q); quiz = q; etapa = 0; aberto = ""; mudou(true); }

  function importar(texto) {
    try {
      var q = JSON.parse(texto);
      if (!q || !Array.isArray(q.etapas) || !q.etapas.length || !q.etapas.every(function (e) { return Array.isArray(e.blocos) && e.blocos.every(function (b) { return QB.BLOCOS[b.tipo]; }); })) throw new Error();
      q.tema = q.tema || {};
      if (!q.id || lista.some(function (x) { return x.id === q.id; })) q.id = "quiz-" + QB.uid();
      adicionarQuiz(q);
    } catch (e) { alert("Esse arquivo não é um quiz deste editor."); }
  }

  var ACOES = {
    novo: function () { adicionarQuiz(QB.modelo(confirm("Começar com o funil modelo?\nOK = modelo · Cancelar = em branco") ? "funil" : "vazio")); },
    duplicar: function () { var c = JSON.parse(JSON.stringify(quiz)); c.id = "quiz-" + QB.uid(); c.nome += " (cópia)"; adicionarQuiz(c); },
    apagar: function () {
      if (!confirm('Apagar "' + quiz.nome + '" deste navegador? A versão online, se houver, continua.')) return;
      lista.splice(lista.indexOf(quiz), 1);
      if (!lista.length) lista.push(QB.modelo("vazio"));
      quiz = lista[0]; etapa = 0; mudou(true);
    },
    etapa: function () { quiz.etapas.splice(etapa + 1, 0, QB.novaEtapa()); etapa++; aberto = ""; mudou(true); },
    exportar: function () {
      var a = el("a", { href: URL.createObjectURL(new Blob([JSON.stringify(quiz, null, 2)], { type: "application/json" })), download: quiz.id + ".json" });
      a.click(); URL.revokeObjectURL(a.href);
    },
    importar: function () { $("#arquivo").click(); },
    testar: function () { guardar(); window.open("/q.html?previa=" + encodeURIComponent(quiz.id), "_blank"); },
    salvar: function () { enviar(false); },
    publicar: function () { enviar(true); },
    nuvem: buscar
  };

  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-acao]");
    if (b) ACOES[b.getAttribute("data-acao")]();
  });
  $("#quizzes").onchange = function () { quiz = lista[+this.value]; etapa = 0; aberto = ""; desenhar(); };
  $("#arquivo").onchange = function () {
    var f = this.files[0], campoArq = this;
    if (f) f.text().then(importar).then(function () { campoArq.value = ""; });
  };
  $("#tipos").replaceChildren.apply($("#tipos"), Object.keys(QB.BLOCOS).map(function (t) {
    return botao(QB.BLOCOS[t].icone + " " + QB.BLOCOS[t].nome, "Adicionar", function () { var b = QB.novoBloco(t); atual().blocos.push(b); aberto = b.id; mudou(true); }, "");
  }));

  carregar();
  guardar();
  desenhar();
})();
