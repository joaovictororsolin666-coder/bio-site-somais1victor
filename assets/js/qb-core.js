/* ==========================================================================
   Construtor de quiz — núcleo (usado pelo editor /painel-quiz e pela página pública /q)
   Um quiz é só um objeto JSON: { id, nome, tema, checkout, etapas: [{ id, nome, blocos: [] }] }
   ========================================================================== */
(function () {
  "use strict";

  var QB = (window.QB = window.QB || {});

  QB.uid = function () { return Math.random().toString(36).slice(2, 9); };

  /* ───────────── Tipos de bloco (o editor monta o formulário a partir daqui) ───────────── */

  QB.BLOCOS = {
    titulo: { nome: "Título", icone: "🔠", campos: [["texto", "Texto", "area"]], novo: { texto: "Seu título com **destaque**" } },
    texto: { nome: "Texto / copy", icone: "📝", campos: [["texto", "Texto", "area"]], novo: { texto: "Escreva sua copy aqui." } },
    imagem: { nome: "Imagem", icone: "🖼️", campos: [["src", "Imagem (link ou arquivo)", "imagem"], ["alt", "Descrição", "linha"]], novo: { src: "", alt: "" } },
    video: { nome: "Vídeo", icone: "🎬", campos: [["url", "Link do YouTube, Vimeo ou .mp4", "linha"], ["vertical", "Vídeo vertical (9:16)", "marca"]], novo: { url: "", vertical: true } },
    opcoes: {
      nome: "Pergunta com opções", icone: "✅",
      campos: [["chave", "Nome da resposta (use {nome} em outros textos)", "linha"], ["itens", "Opções", "opcoes"]],
      novo: { chave: "resposta", itens: [{ emoji: "👉", texto: "Opção 1", destino: "" }, { emoji: "👉", texto: "Opção 2", destino: "" }] }
    },
    botao: {
      nome: "Botão", icone: "🔘",
      campos: [["texto", "Texto do botão", "linha"], ["acao", "Ao clicar", "escolha", [["proxima", "Ir para a próxima etapa"], ["etapa", "Ir para uma etapa específica"], ["checkout", "Abrir o checkout"], ["link", "Abrir um link"]]],
        ["destino", "Etapa de destino", "etapa"], ["url", "Link (vazio no checkout = link geral do quiz)", "linha"]],
      novo: { texto: "Continuar", acao: "proxima", destino: "", url: "" }
    },
    lista: { nome: "Lista de itens", icone: "📋", campos: [["itens", "Um item por linha", "linhas"]], novo: { itens: ["Benefício 1", "Benefício 2", "Benefício 3"] } },
    preco: { nome: "Preço", icone: "💰", campos: [["rotulo", "Rótulo", "linha"], ["de", "Preço cheio (riscado)", "linha"], ["por", "Preço", "linha"], ["extra", "Linha de baixo", "linha"]], novo: { rotulo: "Acesso completo", de: "", por: "R$ 67", extra: "" } },
    depoimento: { nome: "Depoimento", icone: "💬", campos: [["nome", "Nome", "linha"], ["texto", "O que a pessoa disse", "area"], ["foto", "Foto ou print", "imagem"]], novo: { nome: "", texto: "", foto: "" } },
    garantia: { nome: "Garantia", icone: "🛡️", campos: [["titulo", "Título", "linha"], ["texto", "Texto", "area"]], novo: { titulo: "Garantia de 7 dias", texto: "Se não gostar, é só pedir o reembolso dentro do prazo." } },
    faq: { nome: "Perguntas frequentes", icone: "❓", campos: [["itens", "Uma por linha: pergunta | resposta", "linhas"]], novo: { itens: ["Preciso aparecer? | Não precisa."] } },
    carregando: { nome: "Carregando (avança sozinho)", icone: "⏳", campos: [["texto", "Texto", "linha"], ["segundos", "Duração em segundos", "numero"]], novo: { texto: "Analisando suas respostas...", segundos: 4 } },
    card: { nome: "Card (imagem e texto)", icone: "🃏", campos: [["imagem", "Imagem", "imagem"], ["selo", "Selo", "linha"], ["titulo", "Título", "linha"], ["texto", "Texto", "area"]], novo: { imagem: "", selo: "", titulo: "Título do card", texto: "" } },
    galeria: { nome: "Galeria de arrastar", icone: "🎞️", campos: [["itens", "Um link de imagem por linha", "linhas"]], novo: { itens: [] } },
    audio: { nome: "Áudio", icone: "🔊", campos: [["src", "Link do áudio (.mp3)", "linha"]], novo: { src: "" } },
    espaco: { nome: "Espaço", icone: "↕️", campos: [["altura", "Altura em pixels", "numero"]], novo: { altura: 24 } }
  };

  // Quem está fora do Brasil (fuso E idioma de fora) usa o checkout do exterior, quando o quiz tem um
  function noBrasil() {
    var fuso = "", idiomas = [];
    try { fuso = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (e) { /* sem fuso */ }
    try { idiomas = (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || ""]).slice(0, 3); } catch (e) { /* sem idioma */ }
    if (!fuso && !idiomas.join("")) return true;
    return /^(Brazil\/|America\/(Sao_Paulo|Rio_Branco|Manaus|Cuiaba|Campo_Grande|Porto_Velho|Boa_Vista|Belem|Fortaleza|Recife|Maceio|Bahia|Araguaina|Santarem|Noronha|Eirunepe)$)/.test(fuso) ||
      idiomas.some(function (l) { return /^pt-BR$/i.test(l); });
  }

  // b.se = "chave=resposta": o bloco só aparece para quem deu aquela resposta
  function visivel(b, respostas) {
    if (!b.se) return true;
    var i = b.se.indexOf("=");
    return respostas[b.se.slice(0, i)] === b.se.slice(i + 1);
  }

  QB.novoBloco = function (tipo) {
    var b = JSON.parse(JSON.stringify(QB.BLOCOS[tipo].novo));
    b.tipo = tipo;
    b.id = QB.uid();
    return b;
  };

  QB.novaEtapa = function (nome, blocos) {
    return { id: QB.uid(), nome: nome || "Nova etapa", blocos: blocos || [] };
  };

  function bloco(tipo, dados) { return Object.assign(QB.novoBloco(tipo), dados || {}); }

  QB.modelo = function (tipo) {
    var q = { id: "quiz-" + QB.uid(), nome: "Meu quiz", tema: { cor: "#34d98a", fundo: "#080808", texto: "#f5f5f4" }, checkout: "", etapas: [] };
    if (tipo === "vazio") {
      q.etapas = [QB.novaEtapa("Início", [bloco("titulo", { texto: "Seu título aqui" }), bloco("botao", { texto: "Começar" })])];
      return q;
    }
    q.nome = "Funil modelo";
    q.etapas = [
      QB.novaEtapa("Início", [bloco("titulo", { texto: "Descubra como começar a vender com **vídeos curtos**" }), bloco("texto", { texto: "Responda 2 perguntas rápidas." }), bloco("botao", { texto: "Começar agora" })]),
      QB.novaEtapa("Pergunta 1", [bloco("titulo", { texto: "Quanto tempo você tem por dia?" }), bloco("opcoes", { chave: "tempo", itens: [{ emoji: "⚡", texto: "Até 30 minutos", destino: "" }, { emoji: "🕐", texto: "1 hora", destino: "" }, { emoji: "🔥", texto: "Mais de 2 horas", destino: "" }] })]),
      QB.novaEtapa("Pergunta 2", [bloco("titulo", { texto: "Você quer aparecer nos vídeos?" }), bloco("opcoes", { chave: "rosto", itens: [{ emoji: "🙈", texto: "Prefiro não aparecer", destino: "" }, { emoji: "🙋", texto: "Posso aparecer", destino: "" }] })]),
      QB.novaEtapa("Análise", [bloco("carregando", { texto: "Montando o seu plano...", segundos: 4 })]),
      QB.novaEtapa("Oferta", [bloco("titulo", { texto: "Seu plano está **pronto**" }), bloco("texto", { texto: "Pensado para quem tem {tempo} por dia." }), bloco("lista", { itens: ["Passo a passo", "Suporte", "Acesso imediato"] }), bloco("preco", { de: "R$ 297", por: "R$ 67" }), bloco("botao", { texto: "Quero começar", acao: "checkout" }), bloco("garantia")])
    ];
    return q;
  };

  /* ───────────── HTML seguro ───────────── */

  var esc = (QB.esc = function (s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; });
  });

  // Texto do dono do quiz: escapa tudo, depois aplica **destaque**, quebras de linha e {respostas}
  function rico(s, respostas) {
    return esc(s).replace(/\{([\wÀ-ÿ-]+)\}/g, function (m, k) { return respostas && Object.prototype.hasOwnProperty.call(respostas, k) ? esc(respostas[k]) : m; })
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/\n/g, "<br>");
  }

  // Só aceita endereços http(s), caminhos do próprio site e imagens enviadas pelo editor
  QB.urlSegura = function (u) {
    u = String(u || "").trim();
    if (!u) return "";
    if (/^data:image\/(png|jpe?g|webp|gif);base64,/i.test(u)) return u;
    if (/^https?:\/\//i.test(u)) return u;
    if (/^[a-z][a-z0-9+.-]*:/i.test(u) || /^\/\//.test(u)) return "";
    return u.charAt(0) === "/" ? u : "/" + u;
  };

  QB.corSegura = function (c, padrao) { return /^#[0-9a-f]{6}$/i.test(c || "") ? c : padrao; };

  function video(b) {
    var u = String(b.url || "").trim(), m, cls = "qq-video" + (b.vertical ? " qq-video--v" : "");
    if ((m = /(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|shorts\/|embed\/))([\w-]{6,})/.exec(u))) return '<div class="' + cls + '"><iframe src="https://www.youtube-nocookie.com/embed/' + m[1] + '" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen loading="lazy" title="Vídeo"></iframe></div>';
    if ((m = /vimeo\.com\/(?:video\/)?(\d+)/.exec(u))) return '<div class="' + cls + '"><iframe src="https://player.vimeo.com/video/' + m[1] + '" allow="autoplay; fullscreen" allowfullscreen loading="lazy" title="Vídeo"></iframe></div>';
    var src = QB.urlSegura(u);
    return src ? '<div class="' + cls + '"><video src="' + esc(src) + '" controls playsinline preload="metadata"></video></div>' : '<div class="qq-vazio">Cole o link do vídeo</div>';
  }

  QB.htmlBloco = function (b, respostas) {
    var src;
    switch (b.tipo) {
      case "titulo": return '<h1 class="qq-titulo">' + rico(b.texto, respostas) + "</h1>";
      case "texto": return '<p class="qq-texto">' + rico(b.texto, respostas) + "</p>";
      case "imagem": src = QB.urlSegura(b.src); return src ? '<img class="qq-img" src="' + esc(src) + '" alt="' + esc(b.alt) + '">' : '<div class="qq-vazio">Escolha uma imagem</div>';
      case "video": return video(b);
      case "opcoes": return '<div class="qq-opcoes">' + (b.itens || []).map(function (o, i) {
        return '<button type="button" class="qq-opcao" data-opcao="' + i + '"><span aria-hidden="true">' + esc(o.emoji) + "</span><span>" + rico(o.texto, respostas) + "</span></button>";
      }).join("") + "</div>";
      case "botao": return '<button type="button" class="qq-botao">' + rico(b.texto, respostas) + "</button>";
      case "lista": return '<ul class="qq-lista">' + (b.itens || []).filter(Boolean).map(function (t) { return "<li>" + rico(t, respostas) + "</li>"; }).join("") + "</ul>";
      case "preco": return '<div class="qq-preco">' + (b.rotulo ? "<small>" + rico(b.rotulo, respostas) + "</small>" : "") + (b.de ? "<s>" + esc(b.de) + "</s>" : "") + "<b>" + esc(b.por) + "</b>" + (b.extra ? "<span>" + rico(b.extra, respostas) + "</span>" : "") + "</div>";
      case "depoimento": src = QB.urlSegura(b.foto); return '<figure class="qq-depo">' + (src ? '<img src="' + esc(src) + '" alt="">' : "") + "<blockquote>" + rico(b.texto, respostas) + "</blockquote><figcaption>" + esc(b.nome) + "</figcaption></figure>";
      case "garantia": return '<div class="qq-garantia"><span aria-hidden="true">🛡️</span><div><strong>' + rico(b.titulo, respostas) + "</strong><p>" + rico(b.texto, respostas) + "</p></div></div>";
      case "faq": return '<div class="qq-faq">' + (b.itens || []).filter(Boolean).map(function (l) { var p = String(l).split("|"); return "<details><summary>" + rico(p[0], respostas) + "</summary><p>" + rico(p.slice(1).join("|").trim(), respostas) + "</p></details>"; }).join("") + "</div>";
      case "carregando": return '<div class="qq-carregando" style="--s:' + Math.max(1, Math.min(30, +b.segundos || 4)) + 's"><div class="qq-giro"></div><p>' + rico(b.texto, respostas) + '</p><div class="qq-trilho"><i></i></div></div>';
      case "espaco": return '<div style="height:' + Math.max(0, Math.min(200, +b.altura || 0)) + 'px"></div>';
      case "card": src = QB.urlSegura(b.imagem); return '<article class="qq-card">' + (src ? '<img src="' + esc(src) + '" alt="" loading="lazy">' : "") + "<div>" + (b.selo ? "<small>" + rico(b.selo, respostas) + "</small>" : "") + "<strong>" + rico(b.titulo, respostas) + "</strong>" + (b.texto ? "<p>" + rico(b.texto, respostas) + "</p>" : "") + "</div></article>";
      case "galeria": var fotos = (b.itens || []).map(QB.urlSegura).filter(Boolean); return fotos.length ? '<div class="qq-galeria">' + fotos.map(function (u) { return '<img src="' + esc(u) + '" alt="" loading="lazy">'; }).join("") + "</div>" : '<div class="qq-vazio">Cole os links das imagens</div>';
      case "audio": src = QB.urlSegura(b.src); return src ? '<audio class="qq-audio" controls preload="none" src="' + esc(src) + '"></audio>' : '<div class="qq-vazio">Cole o link do áudio</div>';
      default: return "";
    }
  };

  QB.aplicarTema = function (el, tema) {
    tema = tema || {};
    el.style.setProperty("--qq-cor", QB.corSegura(tema.cor, "#34d98a"));
    el.style.setProperty("--qq-fundo", QB.corSegura(tema.fundo, "#080808"));
    el.style.setProperty("--qq-texto", QB.corSegura(tema.texto, "#f5f5f4"));
  };

  /* ───────────── Execução do quiz ───────────── */

  // raiz: elemento .qq; opts: { inicio, aoComecar(), aoCheckout(url), urlFinal(url) }
  QB.rodar = function (raiz, quiz, opts) {
    opts = opts || {};
    var respostas = {}, historico = [], atual = 0, timer = null, comecou = false;
    QB.aplicarTema(raiz, quiz.tema);

    function indice(id) { for (var i = 0; i < quiz.etapas.length; i++) if (quiz.etapas[i].id === id) return i; return -1; }

    function ir(destino, voltando) {
      var i = destino ? indice(destino) : atual + 1;
      if (i < 0) i = atual + 1;
      if (i >= quiz.etapas.length) return;
      if (!voltando) historico.push(atual);
      atual = i;
      if (!comecou) { comecou = true; if (opts.aoComecar) opts.aoComecar(); }
      pintar();
    }

    function pintar() {
      clearTimeout(timer);
      var e = quiz.etapas[atual] || { blocos: [] };
      var pct = quiz.etapas.length > 1 ? Math.round(atual / (quiz.etapas.length - 1) * 100) : 100;
      // No editor (mostrarTudo), blocos com condição aparecem mesmo sem resposta, para poder editar
      var blocos = e.blocos.filter(function (b) { return visivel(b, respostas) || (opts.mostrarTudo && !(String(b.se || "").split("=")[0] in respostas)); });
      raiz.innerHTML = '<div class="qq-topo"><button type="button" class="qq-voltar" aria-label="Voltar"' + (historico.length ? "" : " disabled") + '>‹</button><div class="qq-progresso"><i style="width:' + Math.max(4, pct) + '%"></i></div></div>' +
        '<div class="qq-tela">' + blocos.map(function (b) { return '<div class="qq-bloco" data-bloco="' + esc(b.id) + '">' + QB.htmlBloco(b, respostas) + "</div>"; }).join("") + "</div>";
      raiz.scrollTop = 0;

      raiz.querySelector(".qq-voltar").onclick = function () { if (historico.length) { atual = historico.pop(); pintar(); } };

      blocos.forEach(function (b, n) {
        var el = raiz.querySelectorAll(".qq-bloco")[n];
        if (b.tipo === "opcoes") {
          Array.prototype.forEach.call(el.querySelectorAll("[data-opcao]"), function (btn) {
            btn.onclick = function () {
              var o = b.itens[+btn.getAttribute("data-opcao")];
              if (b.chave) respostas[b.chave] = o.curto || o.texto;
              btn.classList.add("is-on");
              timer = setTimeout(function () { ir(o.destino); }, 220);
            };
          });
        } else if (b.tipo === "botao") {
          el.querySelector(".qq-botao").onclick = function () {
            if (b.acao === "checkout" || b.acao === "link") {
              var geral = quiz.checkoutExterior && !noBrasil() ? quiz.checkoutExterior : quiz.checkout;
              var url = QB.urlSegura(b.url || (b.acao === "checkout" ? geral : ""));
              if (!url) return window.alert("Este botão ainda está sem link.");
              if (opts.urlFinal) url = opts.urlFinal(url);
              if (b.acao === "checkout" && opts.aoCheckout) opts.aoCheckout(url);
              if (opts.abrir) opts.abrir(url); else window.location.href = url;
            } else ir(b.acao === "etapa" ? b.destino : "");
          };
        } else if (b.tipo === "carregando") {
          timer = setTimeout(function () { var h = atual; ir(""); if (atual !== h) historico.pop(); }, Math.max(1, Math.min(30, +b.segundos || 4)) * 1000);
        }
      });
    }

    atual = Math.max(0, Math.min(quiz.etapas.length - 1, opts.inicio || 0));
    pintar();
    return { parar: function () { clearTimeout(timer); } };
  };
})();
