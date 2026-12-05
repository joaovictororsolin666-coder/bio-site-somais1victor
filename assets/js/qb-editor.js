/* ==========================================================================
   Editor de quiz (/painel-quiz). Salva sozinho neste navegador; "Salvar online" e "Publicar"
   usam o Apps Script (integracoes/quiz-builder.gs), com a mesma senha do /painel.
   Dois tipos de quiz: "em blocos" (qb-core.js) e a cópia do MPV (motor do /quiz, qm-loader.js).
   ========================================================================== */
(function () {
  "use strict";

  var QB = window.QB, F = QB.F, el = F.el, botao = F.botao, rotulo = F.rotulo, mover = F.mover;
  var CHAVE = "vg_qb_quizzes", SENHA = "vg_painel", APARELHO = "vg_qb_aparelho";
  var endpoint = ((window.SITE_CONFIG || {}).form || {}).endpoint;
  var $ = function (s) { return document.querySelector(s); };
  var quadro = $("#previa");

  var lista = [], quiz, etapa = 0, aberto = "", aba = "tela", escolhendo = false, execucao = null, senhaSessao = "", relogio, versao = 0;

  function original() { return quiz.motor === "original"; }
  function telas() { return original() ? F.etapasMPV(quiz.dados) : quiz.etapas; }
  function atual() { return quiz.etapas[etapa]; }

  /* ───────────── Guardar ───────────── */

  // Cópias do MPV guardadas antes de uma novidade do /quiz ganham só o que falta; as edições ficam
  function completar(q) {
    var base = window.QUIZ_DATA && window.QUIZ_DATA.offer;
    if (q && q.motor === "original" && q.dados && q.dados.offer && base && base.barra && !("barra" in q.dados.offer))
      q.dados.offer.barra = JSON.parse(JSON.stringify(base.barra));
    return q;
  }

  function carregar() {
    try { lista = JSON.parse(localStorage.getItem(CHAVE)) || []; } catch (e) { lista = []; }
    lista.forEach(completar);
    var mpv = QB.modeloMPV && QB.modeloMPV();
    try {
      if (mpv && !localStorage.getItem("vg_qb_mpv2")) {
        // a primeira cópia (em blocos) não repetia o visual do /quiz: fica guardada com outro nome
        var velho = lista.filter(function (q) { return q.id === "mpv" && q.motor !== "original"; })[0];
        if (velho) { velho.id = "mpv-blocos"; velho.nome += " (antiga, em blocos)"; }
        if (!lista.some(function (q) { return q.id === "mpv"; })) lista.unshift(mpv);
        localStorage.setItem("vg_qb_mpv2", "1");
      }
    } catch (e) { /* sem storage */ }
    if (!lista.length) lista = [mpv || QB.modelo("funil")];
    quiz = lista[0];
  }

  function guardar() {
    try { localStorage.setItem(CHAVE, JSON.stringify(lista)); estado("✓ Salvo neste navegador"); }
    catch (e) { estado("Sem espaço no navegador: use imagens menores ou links"); }
  }

  function estado(t) { $("#estado").textContent = t; }

  // Salva e atualiza a prévia sem redesenhar o formulário (para não tirar o cursor do campo)
  function mudou() { guardar(); clearTimeout(relogio); relogio = setTimeout(function () { previa(true); }, 450); }
  // Salva e redesenha tudo (mudanças na estrutura)
  function refazer() { guardar(); desenhar(); previa(true); }

  function irPara(i) {
    i = Math.max(0, Math.min(telas().length - 1, i));
    etapa = i; aberto = ""; escolhendo = false; aba = "tela";
    desenhar(); previa(false);
  }

  /* ───────────── Prévia no tamanho do aparelho ───────────── */

  var MODELOS = {
    celular: [["iPhone 13 / 14 / 15", 390, 664], ["iPhone SE (tela pequena)", 375, 548], ["iPhone Pro Max", 430, 745], ["Android comum", 360, 680], ["Navegador do Instagram", 390, 720]],
    tablet: [["iPad", 768, 940], ["iPad Pro", 1024, 1280]],
    computador: [["Notebook 1366", 1366, 650], ["Monitor Full HD", 1920, 960]]
  };
  var aparelho = { tipo: "celular", n: 0 };
  try { var g = JSON.parse(localStorage.getItem(APARELHO)); if (g && MODELOS[g.tipo] && MODELOS[g.tipo][g.n]) aparelho = g; } catch (e) { /* ignore */ }

  function ajustar() {
    var m = MODELOS[aparelho.tipo][aparelho.n], moldura = $("#moldura"), palco = $("#palco"), caixa = $("#caixa");
    var borda = aparelho.tipo === "computador" ? 4 : 11;
    moldura.className = "ed-aparelho ed-aparelho--" + aparelho.tipo;
    moldura.style.padding = borda + "px";
    quadro.style.width = m[1] + "px";
    quadro.style.height = m[2] + "px";
    var l = m[1] + borda * 2, a = m[2] + borda * 2;
    var escala = Math.min(1, (palco.clientWidth - 24) / l, (palco.clientHeight - 24) / a);
    if (!(escala > 0.2)) escala = 0.2;
    moldura.style.width = l + "px";
    moldura.style.transform = "scale(" + escala + ")";
    caixa.style.width = l * escala + "px";
    caixa.style.height = a * escala + "px";
    var sel = $("#aparelho");
    sel.replaceChildren.apply(sel, MODELOS[aparelho.tipo].map(function (x, i) { return el("option", { value: String(i), textContent: x[0] + " · " + x[1] + "×" + x[2] }); }));
    sel.value = String(aparelho.n);
    document.querySelectorAll("[data-tipo]").forEach(function (b) { b.classList.toggle("is-on", b.getAttribute("data-tipo") === aparelho.tipo); });
  }

  function trocarAparelho(tipo, n) {
    aparelho = { tipo: tipo, n: n };
    try { localStorage.setItem(APARELHO, JSON.stringify(aparelho)); } catch (e) { /* ignore */ }
    ajustar();
  }

  // Ponte com a cópia do MPV que roda dentro do quadro (qm-loader.js)
  var ponte = (window.QB_PREVIA = {
    quiz: null, passo: 0, rolagem: 0, respostas: {},
    aoMudar: function (passo) {
      if (passo === etapa || !original()) return;
      etapa = ponte.passo = passo; aba = "tela";
      desenhar();
    },
    aoLink: function (u) { estado("Na prévia o link não abre: " + u.slice(0, 70)); }
  });

  function carregarQuadro(url) { quadro.contentWindow.location.replace(url); }

  function previa(manterRolagem) {
    if (execucao) { execucao.parar(); execucao = null; }
    if (original()) {
      var mesma = manterRolagem && ponte.passo === etapa && ponte.quiz === quiz;
      var rolagem = 0;
      try { if (mesma) rolagem = quadro.contentWindow.scrollY; } catch (e) { /* ignore */ }
      ponte.quiz = quiz; ponte.passo = etapa; ponte.rolagem = rolagem;
      quadro.onload = null;
      return carregarQuadro("/quiz-copia.html?v=" + (++versao) + "#editor");
    }
    ponte.quiz = null;
    var q = quiz, i = etapa, topo = 0;
    try { var r = quadro.contentDocument.getElementById("quiz"); if (manterRolagem && r) topo = r.scrollTop; } catch (e) { /* ignore */ }
    quadro.onload = function () {
      var w = quadro.contentWindow, d = quadro.contentDocument;
      if (!w.QB || q !== quiz) return;
      execucao = w.QB.rodar(d.getElementById("quiz"), q, {
        inicio: i, parado: true, respostas: exemplos(),
        aoMudar: function (n) { etapa = n; aberto = ""; escolhendo = false; desenhar(); },
        abrir: function (u) { estado("Na prévia o link não abre: " + u.slice(0, 70)); }
      });
      d.getElementById("quiz").scrollTop = topo;
      // tocar num bloco na prévia abre o formulário dele
      d.addEventListener("click", function (ev) {
        var b = ev.target.closest(".qq-bloco");
        if (b && !ev.target.closest("button")) { aberto = b.getAttribute("data-bloco"); aba = "tela"; desenhar(); }
      }, true);
    };
    carregarQuadro("/q-previa.html?v=" + (++versao));
  }

  // Respostas de exemplo para a prévia: a primeira opção de cada pergunta (ou a que o bloco aberto pede)
  function exemplos() {
    var r = {};
    quiz.etapas.forEach(function (e) {
      e.blocos.forEach(function (b) { if (b.tipo === "opcoes" && b.chave && b.itens[0] && !(b.chave in r)) r[b.chave] = b.itens[0].curto || b.itens[0].texto; });
    });
    var a = atual().blocos.filter(function (b) { return b.id === aberto; })[0];
    if (a && a.se) { var i = a.se.indexOf("="); r[a.se.slice(0, i)] = a.se.slice(i + 1); }
    return r;
  }

  /* ───────────── Selecionar um elemento na prévia ───────────── */

  var selecionando = false, marcado = null;

  function modoSelecionar(liga) {
    selecionando = liga;
    var b = $('[data-acao="selecionar"]');
    b.classList.toggle("is-on", liga);
    b.setAttribute("aria-pressed", String(liga));
    destacar(null);
    try { quadro.contentDocument.documentElement.classList.toggle("ed-selecionando", liga); } catch (e) { /* ignore */ }
    estado(liga ? "Toque no elemento da prévia que quer editar (Esc cancela)" : "");
  }

  function destacar(n) {
    if (marcado) marcado.classList.remove("ed-alvo");
    marcado = n;
    if (n) n.classList.add("ed-alvo");
  }

  // Roda a cada vez que a prévia carrega: escuta antes do quiz, para o toque não responder perguntas nem abrir links
  function prepararSelecao() {
    var w = quadro.contentWindow, d = quadro.contentDocument;
    if (!d || !d.head) return;
    var css = d.createElement("style");
    css.textContent = "html.ed-selecionando * { cursor: crosshair !important; } .ed-alvo { outline: 2px solid #4c8dff !important; outline-offset: 2px; box-shadow: 0 0 0 6px rgba(76, 141, 255, .22) !important; }";
    d.head.appendChild(css);
    d.documentElement.classList.toggle("ed-selecionando", selecionando);
    function segurar(ev) { if (selecionando) { ev.preventDefault(); ev.stopImmediatePropagation(); } }
    ["pointerdown", "pointerup", "mousedown", "mouseup", "touchend"].forEach(function (t) { w.addEventListener(t, segurar, { capture: true, passive: false }); });
    w.addEventListener("pointerover", function (ev) { if (selecionando && ev.target !== d.body && ev.target !== d.documentElement) destacar(ev.target); }, true);
    w.addEventListener("click", function (ev) {
      if (!selecionando) return;
      segurar(ev);
      var alvo = ev.target;
      modoSelecionar(false);
      escolher(alvo);
    }, true);
    w.addEventListener("keydown", function (ev) { if (ev.key === "Escape" && selecionando) modoSelecionar(false); });
  }

  function escolher(alvo) {
    if (!original()) {
      var bloco = alvo.closest(".qq-bloco");
      if (!bloco) return estado("Toque em um bloco da tela");
      aberto = bloco.getAttribute("data-bloco"); aba = "tela"; desenhar();
      return mostrarCampo($(".ed-bloco.is-on"));
    }
    if (alvo.closest(".qz-barra__trilho, .qz-barra__top span")) return abrirCampo("t" + etapa + ".barra.pct");
    var t = telas(), aqui = QB.S.folhas(t[etapa].obj, "t" + etapa);
    var achado = QB.S.achar(alvo, aqui, true);
    if (!achado) {
      var C = (window.SITE_CONFIG || {}).ofertaNeon || {}, p = quiz.preco || {};
      var chave = QB.S.preco(alvo, { precoVista: p.precoVista || C.precoVista, precoDe: p.precoDe || C.precoDe, parcelas: p.parcelas || C.parcelas });
      if (chave) {
        aba = "quiz"; desenhar();
        return mostrarCampo($('#painel [data-preco="' + chave + '"]'), "O preço fica em Configurações");
      }
      achado = QB.S.achar(alvo, aqui, false);
    }
    if (achado) return abrirCampo(achado.caminho);
    // o que não é desta tela pode vir de outra (ex.: o nome do autor)
    for (var i = 0; i < t.length; i++) {
      var fora = i !== etapa && t[i].obj && QB.S.achar(alvo, QB.S.folhas(t[i].obj, "t" + i), true);
      if (fora) { var nome = t[i].nome; irPara(i); return abrirCampo(fora.caminho, "Esse item é editado na tela " + nome); }
    }
    estado("Esse elemento é fixo do modelo e não tem campo para editar");
  }

  function abrirCampo(caminho, aviso) {
    aba = "tela"; desenhar();
    var partes = caminho.split("."), no = null;
    for (var i = 2; i <= partes.length; i++) {
      var n = $('#painel [data-c="' + partes.slice(0, i).join(".") + '"]');
      if (n) { no = n; if (n.abrir) n.abrir(); }
    }
    mostrarCampo(no, aviso);
  }

  function mostrarCampo(no, aviso) {
    if (!no) return estado("Não achei o campo desse elemento");
    var c = no.querySelector("textarea, input:not([type=file]):not([type=checkbox]), select");
    if (c) c.focus({ preventScroll: true });
    no.scrollIntoView({ block: "center" });
    no.classList.remove("ed-achado"); void no.offsetWidth; no.classList.add("ed-achado");
    estado(aviso || "✓ Campo selecionado: pode editar");
  }

  quadro.addEventListener("load", prepararSelecao);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && selecionando) modoSelecionar(false); });

  /* ───────────── Coluna das etapas ───────────── */

  var arrastando = null;

  function limpo(t) { return String(t || "").replace(/<[^>]+>/g, "").replace(/\*\*/g, ""); }

  function moverEtapa(i, j) {
    if (!original()) { if (mover(quiz.etapas, i, j)) { etapa = j; refazer(); } return; }
    var t = telas(), qs = quiz.dados.questions;
    if (t[i].pergunta == null || !t[j] || t[j].pergunta == null && !t[j].dono) return estado("Só as perguntas podem mudar de ordem");
    var destino = t[j].pergunta != null ? t[j].pergunta : qs.indexOf(t[j].dono);
    var q = t[i].obj;
    if (mover(qs, t[i].pergunta, destino)) { etapa = telas().findIndex(function (x) { return x.obj === q; }); refazer(); }
  }

  function vizinha(i, passo) {
    if (!original()) return i + passo;
    var t = telas();
    for (var j = i + passo; j >= 0 && j < t.length; j += passo) if (t[j].pergunta != null) return j;
    return -1;
  }

  function acoesEtapa(i, t) {
    var a = [];
    if (original()) {
      if (t.pergunta != null) {
        a.push(botao("↑ Subir", "Subir", function () { moverEtapa(i, vizinha(i, -1)); }));
        a.push(botao("↓ Descer", "Descer", function () { moverEtapa(i, vizinha(i, 1)); }));
        a.push(botao("Duplicar", "Duplicar pergunta", function () {
          var c = JSON.parse(JSON.stringify(t.obj)); c.key = "p" + QB.uid(); delete c.insight; delete c.proof; delete c.reveal;
          quiz.dados.questions.splice(t.pergunta + 1, 0, c); refazer();
        }));
        a.push(botao("Apagar", "Apagar pergunta", function () {
          if (quiz.dados.questions.length > 1 && confirm("Apagar esta pergunta (e as telas de virada ou prova ligadas a ela)?")) { quiz.dados.questions.splice(t.pergunta, 1); refazer(); }
        }, "ed-mini ed-perigo"));
      } else if (t.dono) {
        a.push(botao("Apagar tela", "Apagar tela", function () { if (confirm('Apagar a tela "' + t.nome + '"?')) { delete t.dono[t.parte]; etapa--; refazer(); } }, "ed-mini ed-perigo"));
      }
    } else {
      a.push(botao("↑ Subir", "Subir", function () { moverEtapa(i, i - 1); }));
      a.push(botao("↓ Descer", "Descer", function () { moverEtapa(i, i + 1); }));
      a.push(botao("Duplicar", "Duplicar etapa", function () {
        var c = JSON.parse(JSON.stringify(t)); c.id = QB.uid(); c.nome += " (cópia)"; c.blocos.forEach(function (b) { b.id = QB.uid(); });
        quiz.etapas.splice(i + 1, 0, c); etapa = i + 1; refazer();
      }));
      a.push(botao("Apagar", "Apagar etapa", function () { if (quiz.etapas.length > 1 && confirm('Apagar a etapa "' + t.nome + '"?')) { quiz.etapas.splice(i, 1); etapa = Math.max(0, i - 1); refazer(); } }, "ed-mini ed-perigo"));
    }
    return a.length ? el("div", { className: "ed-acoes" }, a) : null;
  }

  function desenharEtapas() {
    var ol = $("#etapas"), topo = ol.parentNode.scrollTop;
    ol.replaceChildren.apply(ol, telas().map(function (t, i) {
      var linha = el("button", { type: "button", className: "ed-etapa__nome", onclick: function () { irPara(i); } }, [
        el("b", { textContent: String(i + 1) }),
        el("span", {}, [el("strong", { textContent: t.nome }), t.detalhe ? el("small", { textContent: limpo(t.detalhe) }) : null])
      ]);
      var li = el("li", { className: "ed-etapa" + (i === etapa ? " is-on" : ""), draggable: !original() || t.pergunta != null }, [linha, i === etapa ? acoesEtapa(i, t) : null]);
      li.ondragstart = function () { arrastando = i; };
      li.ondragover = function (ev) { ev.preventDefault(); };
      li.ondrop = function (ev) { ev.preventDefault(); if (arrastando !== null && arrastando !== i) moverEtapa(arrastando, i); arrastando = null; };
      return li;
    }));
    ol.parentNode.scrollTop = topo;
    var li = ol.children[etapa];
    if (li) li.scrollIntoView({ block: "nearest" });
    $("#nova-etapa").textContent = original() ? "+ Adicionar pergunta" : "+ Adicionar etapa";
  }

  /* ───────────── Painel da direita ───────────── */

  function escolha(valor, opcoes, aoMudar) {
    var s = el("select", {}, opcoes.map(function (o) { return el("option", { value: o[0], textContent: o[1] }); }));
    s.value = valor || opcoes[0][0];
    s.onchange = function () { aoMudar(s.value); };
    return s;
  }

  function destinos(primeiro) {
    return [["", primeiro]].concat(quiz.etapas.map(function (e, i) { return [e.id, (i + 1) + ". " + e.nome]; }));
  }

  function campoBloco(b, def) {
    var k = def[0], nome = def[1], tipo = def[2], c;
    function set(v) { b[k] = v; mudou(); }
    if (tipo === "area") c = el("textarea", { value: b[k] || "", rows: 3, oninput: function () { set(c.value); } });
    else if (tipo === "linha") c = el("input", { value: b[k] || "", oninput: function () { set(c.value); } });
    else if (tipo === "numero") c = el("input", { type: "number", value: b[k], oninput: function () { set(+c.value); } });
    else if (tipo === "linhas") c = el("textarea", { value: (b[k] || []).join("\n"), rows: 5, oninput: function () { set(c.value.split("\n")); } });
    else if (tipo === "escolha") c = escolha(b[k], def[3], function (v) { b[k] = v; refazer(); });
    else if (tipo === "etapa") c = escolha(b[k], destinos("Próxima"), set);
    else if (tipo === "marca") {
      c = el("input", { type: "checkbox", checked: !!b[k], onchange: function () { set(c.checked); } });
      return el("label", { className: "ed-campo ed-marcado" }, [c, el("span", { textContent: nome })]);
    } else if (tipo === "imagem") {
      var enviada = /^data:/.test(b[k] || "");
      var link = el("input", { value: enviada ? "" : b[k] || "", placeholder: enviada ? "Arquivo enviado (cole um link para trocar)" : "https://... ou assets/img/...", oninput: function () { set(link.value); } });
      var arq = el("input", { type: "file", accept: "image/*", onchange: function () { if (arq.files[0]) F.reduzirImagem(arq.files[0], function (d) { b[k] = d; refazer(); }, function () { estado("Não consegui ler essa imagem"); }); } });
      return el("div", { className: "ed-campo" }, [el("span", { textContent: nome }), link, arq]);
    } else if (tipo === "opcoes") {
      var caixa = el("div", { className: "ed-lista" }, [el("h3", { textContent: nome })]);
      b.itens.forEach(function (o, i) {
        var emoji = el("input", { value: o.emoji, "aria-label": "Emoji", oninput: function () { o.emoji = emoji.value; mudou(); } });
        var texto = el("input", { value: o.texto, "aria-label": "Texto da opção", oninput: function () { o.texto = texto.value; mudou(); } });
        var curto = el("input", { value: o.curto || "", placeholder: "Resposta curta (opcional)", "aria-label": "Resposta curta", oninput: function () { o.curto = curto.value; mudou(); } });
        caixa.append(el("div", { className: "ed-opcao" }, [emoji, texto, botao("✕", "Remover opção", function () { b.itens.splice(i, 1); refazer(); }), curto,
          escolha(o.destino, destinos("Leva para: próxima etapa"), function (v) { o.destino = v; mudou(); })]));
      });
      caixa.append(botao("+ Opção", "Adicionar opção", function () { b.itens.push({ emoji: "👉", texto: "Nova opção", destino: "" }); refazer(); }, "ed-add"));
      return caixa;
    }
    return rotulo(nome, c);
  }

  function condicao(b) {
    var opcoes = [["", "Para todo mundo"]];
    quiz.etapas.forEach(function (e) {
      e.blocos.forEach(function (p) {
        if (p.tipo !== "opcoes" || !p.chave) return;
        p.itens.forEach(function (o) { var r = o.curto || o.texto; opcoes.push([p.chave + "=" + r, "Só para quem respondeu: " + r]); });
      });
    });
    return rotulo("Quem vê este bloco", escolha(b.se || "", opcoes, function (v) { b.se = v; refazer(); }));
  }

  function painelBlocos() {
    var arr = atual().blocos;
    var nome = el("input", { value: atual().nome, oninput: function () { atual().nome = nome.value; guardar(); desenharEtapas(); } });
    var saida = [rotulo("Nome desta etapa", nome)];

    arr.forEach(function (b, i) {
      var def = QB.BLOCOS[b.tipo];
      var resumo = limpo(b.texto || b.titulo || b.por || b.chave || (b.itens && (b.itens[0] && (b.itens[0].texto || b.itens[0]))) || "");
      var cab = el("button", { type: "button", className: "ed-bloco__cab", onclick: function () { aberto = aberto === b.id ? "" : b.id; desenhar(); previa(true); } }, [
        el("i", { textContent: def.icone }), el("span", {}, [el("strong", { textContent: def.nome }), el("small", { textContent: (b.se ? "Só para alguns · " : "") + resumo })]),
        el("em", { textContent: aberto === b.id ? "▲" : "▼" })
      ]);
      var corpo = aberto !== b.id ? null : el("div", { className: "ed-bloco__corpo" }, def.campos.filter(function (c) {
        if (b.tipo !== "botao") return true;
        if (c[0] === "destino") return b.acao === "etapa";
        if (c[0] === "url") return b.acao === "link" || b.acao === "checkout";
        return true;
      }).map(function (c) { return campoBloco(b, c); }).concat([condicao(b), el("div", { className: "ed-acoes" }, [
        botao("↑ Subir", "Subir", function () { if (mover(arr, i, i - 1)) refazer(); }),
        botao("↓ Descer", "Descer", function () { if (mover(arr, i, i + 1)) refazer(); }),
        botao("Duplicar", "Duplicar bloco", function () { var c = JSON.parse(JSON.stringify(b)); c.id = QB.uid(); arr.splice(i + 1, 0, c); aberto = c.id; refazer(); }),
        botao("Apagar", "Apagar bloco", function () { arr.splice(i, 1); aberto = ""; refazer(); }, "ed-mini ed-perigo")
      ])]));
      var caixa = el("div", { className: "ed-bloco" + (aberto === b.id ? " is-on" : ""), draggable: aberto !== b.id }, [cab, corpo]);
      caixa.ondragstart = function () { arrastando = i; };
      caixa.ondragover = function (ev) { ev.preventDefault(); };
      caixa.ondrop = function (ev) { ev.preventDefault(); if (arrastando !== null && mover(arr, arrastando, i)) refazer(); arrastando = null; };
      saida.push(caixa);
    });
    if (!arr.length) saida.push(el("p", { className: "ed-ajuda", textContent: "Etapa vazia." }));

    saida.push(botao(escolhendo ? "Fechar" : "+ Adicionar bloco", "Adicionar bloco", function () { escolhendo = !escolhendo; desenhar(); }, "ed-add"));
    if (escolhendo) saida.push(el("div", { className: "ed-tipos" }, Object.keys(QB.BLOCOS).map(function (t) {
      return el("button", { type: "button", onclick: function () { var b = QB.novoBloco(t); arr.push(b); aberto = b.id; escolhendo = false; refazer(); } }, [el("i", { textContent: QB.BLOCOS[t].icone }), el("span", { textContent: QB.BLOCOS[t].nome })]);
    })));
    return saida;
  }

  function painelTela() {
    if (!original()) return painelBlocos();
    var t = telas()[etapa];
    var api = { mudou: mudou, redesenhar: desenhar, estado: estado };
    return [
      el("h2", { textContent: t.nome }),
      el("p", { className: "ed-ajuda", textContent: "**negrito**   [[verde]]   ==marcado==" + (etapa && /\{(meta|preco|video|fim|opcao)\}/.test(JSON.stringify(t.obj)) ? "   · o que está entre { } é preenchido sozinho" : "") })
    ].concat(F.campos(t.obj, "t" + etapa, api));
  }

  function painelQuiz() {
    function cfg(nome, obj, k, tipo, dica) {
      var c = el("input", { type: tipo || "text", value: obj[k] || "", placeholder: dica || "", oninput: function () { obj[k] = c.value.trim(); mudou(); } });
      var linha = rotulo(nome, c);
      if (obj === quiz.preco) linha.setAttribute("data-preco", k);
      return linha;
    }
    var nome = el("input", { value: quiz.nome, oninput: function () { quiz.nome = nome.value; $("#quizzes").selectedOptions[0].textContent = quiz.nome; guardar(); } });
    var slug = el("input", { value: quiz.id, onchange: function () {
      var s = slug.value.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "quiz-" + QB.uid();
      if (lista.some(function (q) { return q !== quiz && q.id === s; })) s += "-" + QB.uid();
      quiz.id = s; refazer();
    } });
    var saida = [el("h2", { textContent: "Configurações do quiz" }), rotulo("Nome", nome),
      vaiParaOQuiz() ? el("p", { className: "ed-ajuda", textContent: "Ao publicar, esta cópia vira o ovictorgomes.com.br/quiz." }) : rotulo("Endereço depois de publicar: /q?s=", slug)];
    if (original()) {
      var C = window.SITE_CONFIG || {}, p = C.ofertaNeon || {};
      quiz.preco = quiz.preco || {}; quiz.links = quiz.links || {};
      return saida.concat([
        el("p", { className: "ed-ajuda", textContent: "Em branco, a cópia usa o preço e os checkouts do site." }),
        cfg("Preço à vista", quiz.preco, "precoVista", "", p.precoVista), cfg("Preço riscado", quiz.preco, "precoDe", "", p.precoDe), cfg("Parcelamento", quiz.preco, "parcelas", "", p.parcelas),
        cfg("Checkout Brasil (link https)", quiz.links, "brasil"), cfg("Checkout fora do Brasil (link https)", quiz.links, "fora"),
        el("p", { className: "ed-ajuda", textContent: vaiParaOQuiz() ? "No /quiz publicado, o painel do funil e o Pixel continuam registrando. A prévia e o botão Testar não enviam números." : "Esta cópia não envia números para o /painel. Anúncios e bio continuam no /quiz." })
      ]);
    }
    return saida.concat([cfg("Link geral do checkout", quiz, "checkout"), cfg("Checkout para quem está fora do Brasil (opcional)", quiz, "checkoutExterior"),
      cfg("Cor de destaque", quiz.tema, "cor", "color"), cfg("Cor do fundo", quiz.tema, "fundo", "color"), cfg("Cor do texto", quiz.tema, "texto", "color")]);
  }

  var ultimoPainel = "";

  function desenhar() {
    etapa = Math.max(0, Math.min(etapa, telas().length - 1));
    var sel = $("#quizzes");
    sel.replaceChildren.apply(sel, lista.map(function (q, i) { return el("option", { value: String(i), textContent: q.nome }); }));
    sel.value = String(lista.indexOf(quiz));
    desenharEtapas();
    document.querySelectorAll("[data-aba]").forEach(function (b) { b.classList.toggle("is-on", b.getAttribute("data-aba") === aba); });
    var painel = $("#painel"), col = painel.parentNode, marca = quiz.id + "|" + etapa + "|" + aba, topo = marca === ultimoPainel ? col.scrollTop : 0;
    painel.replaceChildren.apply(painel, (aba === "quiz" ? painelQuiz() : painelTela()).filter(Boolean));
    col.scrollTop = topo; ultimoPainel = marca;
    var t = telas()[etapa];
    $("#passo-nome").textContent = t.nome;
    $("#passo-num").textContent = "Etapa " + (etapa + 1) + " de " + telas().length;
    $('[data-acao="anterior"]').disabled = etapa === 0;
    $('[data-acao="proxima"]').disabled = etapa === telas().length - 1;
    $("#restaurar").hidden = !original();
    $("#voltar-original").hidden = !vaiParaOQuiz();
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
        throw new Error(r.error || "o servidor não respondeu como esperado");
      });
  }

  function falhou(e) { estado("Não foi: " + e.message); alert("Não foi: " + e.message); }

  // A cópia principal do MPV publica direto no /quiz; os outros quizzes continuam em /q?s=
  var NO_AR = "quiz-no-ar";
  function vaiParaOQuiz() { return original() && quiz.id === "mpv"; }

  // Pede a versão nova duas vezes depois do prazo da borda, para o primeiro visitante já receber a atualizada
  function renovarNoAr() {
    [18000, 24000].forEach(function (ms) { setTimeout(function () { fetch("/api/quiz-publicado").catch(function () {}); }, ms); });
  }

  function publicarNoQuiz(json) {
    var errado = ["brasil", "fora"].filter(function (k) { var u = (quiz.links || {})[k]; return u && !/^https:\/\//i.test(u); })[0];
    if (errado) return alert("O link de checkout em Configurações precisa começar com https://");
    if (!confirm('Publicar "' + quiz.nome + '" no ovictorgomes.com.br/quiz? Todo mundo que entrar, inclusive pelos anúncios, passa a ver esta versão.')) return;
    estado("Publicando...");
    var nome = quiz.nome;
    pedir({ action: "qb_save", id: quiz.id, nome: nome, quiz: json, publicar: "" })
      .then(function () { return pedir({ action: "qb_save", id: NO_AR, nome: "Versão no ar em /quiz", quiz: json, publicar: "sim" }); })
      .then(function () {
        renovarNoAr();
        estado("✓ Publicado no /quiz (aparece em cerca de 30 segundos)");
        alert("Publicado. Em cerca de 30 segundos a versão nova aparece em " + location.origin + "/quiz");
      }).catch(falhou);
  }

  function voltarOriginal() {
    if (!confirm("Tirar do ar a versão do painel e voltar o /quiz para a versão original do site? Sua cópia no editor continua salva.")) return;
    estado("Voltando para a original...");
    pedir({ action: "qb_save", id: NO_AR, nome: "Versão no ar em /quiz", quiz: JSON.stringify({ desligado: true }), publicar: "sim" })
      .then(function () { renovarNoAr(); estado("✓ O /quiz volta à original em cerca de 30 segundos"); })
      .catch(falhou);
  }

  function enviar(publicar) {
    var json = JSON.stringify(quiz);
    if (json.length > 400000) return alert("Quiz grande demais para salvar online. Troque imagens enviadas por links.");
    if (publicar && vaiParaOQuiz()) return publicarNoQuiz(json);
    if (publicar && !confirm('Publicar "' + quiz.nome + '"? Quem abrir /q?s=' + quiz.id + " verá esta versão.")) return;
    estado(publicar ? "Publicando..." : "Salvando online...");
    pedir({ action: "qb_save", id: quiz.id, nome: quiz.nome, quiz: json, publicar: publicar ? "sim" : "" }).then(function () {
      estado(publicar ? "✓ Publicado" : "✓ Salvo online");
      if (publicar) prompt("Publicado. Link do quiz:", location.origin + "/q?s=" + quiz.id);
    }).catch(falhou);
  }

  function buscar() {
    estado("Buscando...");
    pedir({ action: "qb_list" }).then(function (r) {
      r.quizzes = r.quizzes.filter(function (q) { return q.id !== NO_AR; });
      if (!r.quizzes.length) return estado("Nenhum quiz salvo online");
      var n = prompt("Qual abrir?\n" + r.quizzes.map(function (q, i) { return (i + 1) + ". " + q.nome + " (" + q.id + ")"; }).join("\n"), "1");
      var alvo = r.quizzes[+n - 1];
      if (!alvo) return estado("");
      return pedir({ action: "qb_get", id: alvo.id }).then(function (g) {
        var novo = completar(JSON.parse(g.quiz));
        var i = lista.findIndex(function (q) { return q.id === novo.id; });
        if (i > -1 && !confirm("Substituir a cópia deste navegador pela versão online?")) return estado("");
        if (i > -1) lista[i] = novo; else lista.push(novo);
        quiz = novo; guardar(); irPara(0);
      });
    }).catch(falhou);
  }

  /* ───────────── Botões ───────────── */

  function adicionarQuiz(q) { lista.push(q); quiz = q; guardar(); irPara(0); }

  function valido(q) {
    if (!q) return false;
    if (q.motor === "original") return !!(q.dados && Array.isArray(q.dados.questions) && q.dados.intro && q.dados.offer);
    return Array.isArray(q.etapas) && q.etapas.length > 0 && q.etapas.every(function (e) { return Array.isArray(e.blocos) && e.blocos.every(function (b) { return QB.BLOCOS[b.tipo]; }); });
  }

  function importar(texto) {
    try {
      var q = JSON.parse(texto);
      if (!valido(q)) throw new Error();
      if (q.motor !== "original") q.tema = q.tema || {};
      if (!q.id || lista.some(function (x) { return x.id === q.id; })) q.id = "quiz-" + QB.uid();
      adicionarQuiz(completar(q));
    } catch (e) { alert("Esse arquivo não é um quiz deste editor."); }
  }

  var ACOES = {
    novo: function () { adicionarQuiz(QB.modelo(confirm("Começar com o funil modelo?\nOK = modelo · Cancelar = em branco") ? "funil" : "vazio")); },
    duplicar: function () { var c = JSON.parse(JSON.stringify(quiz)); c.id = "quiz-" + QB.uid(); c.nome += " (cópia)"; adicionarQuiz(c); },
    apagar: function () {
      if (!confirm('Apagar "' + quiz.nome + '" deste navegador? A versão online, se houver, continua.')) return;
      lista.splice(lista.indexOf(quiz), 1);
      if (!lista.length) lista.push(QB.modeloMPV() || QB.modelo("vazio"));
      quiz = lista[0]; guardar(); irPara(0);
    },
    restaurar: function () {
      if (!confirm("Jogar fora as mudanças desta cópia e começar de novo a partir do /quiz atual?")) return;
      var n = QB.modeloMPV(); n.id = quiz.id; n.nome = quiz.nome;
      lista[lista.indexOf(quiz)] = n; quiz = n; guardar(); irPara(0);
    },
    etapa: function () {
      if (original()) {
        var qs = quiz.dados.questions, t = telas()[etapa];
        var i = t.pergunta != null ? t.pergunta : t.dono ? qs.indexOf(t.dono) : etapa === 0 ? -1 : qs.length - 1;
        var nova = { key: "p" + QB.uid(), title: "Nova pergunta", options: [{ emoji: "👉", label: "Opção 1" }, { emoji: "👉", label: "Opção 2" }] };
        qs.splice(i + 1, 0, nova); guardar();
        return irPara(telas().findIndex(function (x) { return x.obj === nova; }));
      }
      quiz.etapas.splice(etapa + 1, 0, QB.novaEtapa()); guardar(); irPara(etapa + 1);
    },
    anterior: function () { irPara(etapa - 1); },
    proxima: function () { irPara(etapa + 1); },
    recarregar: function () { previa(false); },
    selecionar: function () { modoSelecionar(!selecionando); },
    exportar: function () {
      var a = el("a", { href: URL.createObjectURL(new Blob([JSON.stringify(quiz, null, 2)], { type: "application/json" })), download: quiz.id + ".json" });
      a.click(); URL.revokeObjectURL(a.href);
    },
    importar: function () { $("#arquivo").click(); },
    testar: function () { guardar(); window.open((original() ? "/quiz-copia.html" : "/q.html") + "?previa=" + encodeURIComponent(quiz.id), "_blank"); },
    salvar: function () { enviar(false); },
    publicar: function () { enviar(true); },
    original: voltarOriginal,
    nuvem: buscar
  };

  document.addEventListener("click", function (e) {
    var menu = $("#menu");
    if (menu.open && !e.target.closest("#menu summary")) menu.open = false;
    var b = e.target.closest("[data-acao]");
    if (b) return ACOES[b.getAttribute("data-acao")]();
    var t = e.target.closest("[data-tipo]");
    if (t) return trocarAparelho(t.getAttribute("data-tipo"), 0);
    var a = e.target.closest("[data-aba]");
    if (a) { aba = a.getAttribute("data-aba"); desenhar(); }
  });
  $("#aparelho").onchange = function () { trocarAparelho(aparelho.tipo, +this.value); };
  $("#quizzes").onchange = function () { quiz = lista[+this.value]; irPara(0); };
  $("#arquivo").onchange = function () {
    var f = this.files[0], campoArq = this;
    if (f) f.text().then(importar).then(function () { campoArq.value = ""; });
  };
  if (window.ResizeObserver) new ResizeObserver(ajustar).observe($("#palco"));

  carregar();
  guardar();
  desenhar();
  ajustar();
  previa(false);
})();
