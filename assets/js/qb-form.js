/* ==========================================================================
   Formulários do editor: peças comuns e a edição das telas da cópia do MPV.
   ========================================================================== */
(function () {
  "use strict";

  var QB = (window.QB = window.QB || {});
  var F = (QB.F = {});
  var abertos = {};

  var el = (F.el = function (tag, attrs, filhos) {
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) { if (k in n && k !== "list") n[k] = attrs[k]; else n.setAttribute(k, attrs[k]); });
    (filhos || []).forEach(function (f) { if (f != null) n.append(f); });
    return n;
  });

  F.botao = function (texto, titulo, fazer, cls) {
    return el("button", { type: "button", textContent: texto, title: titulo, className: cls || "ed-mini", onclick: function (e) { e.preventDefault(); e.stopPropagation(); fazer(); } });
  };

  F.rotulo = function (texto, controle) { return el("label", { className: "ed-campo" }, [el("span", { textContent: texto }), controle]); };

  F.mover = function (arr, de, para) {
    if (para < 0 || para >= arr.length) return false;
    arr.splice(para, 0, arr.splice(de, 1)[0]);
    return true;
  };

  F.reduzirImagem = function (arquivo, pronto, falhou) {
    var img = new Image(), url = URL.createObjectURL(arquivo);
    img.onload = function () {
      var l = Math.min(800, img.width), c = el("canvas", { width: l, height: Math.round(img.height * l / img.width) });
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      pronto(c.toDataURL("image/webp", 0.72), c.width, c.height);
    };
    img.onerror = falhou;
    img.src = url;
  };

  // Cartão que abre e fecha (lembra o que estava aberto)
  F.cartao = function (chave, titulo, acoes, conteudo) {
    var d = el("details", { className: "ed-cartao", open: !!abertos[chave] }, [
      el("summary", {}, [el("span", { textContent: titulo })].concat(acoes || []))
    ]);
    var corpo = el("div", {});
    var montado = false;
    function montar() { if (!montado) { montado = true; conteudo().forEach(function (c) { if (c) corpo.append(c); }); } }
    if (d.open) montar();
    d.append(corpo);
    d.abrir = function () { abertos[chave] = true; montar(); d.open = true; };
    d.setAttribute("data-c", chave);
    d.ontoggle = function () { abertos[chave] = d.open; if (d.open) montar(); };
    return d;
  };

  /* ───────────── Telas da cópia do MPV (mesma ordem do quiz.js) ───────────── */

  F.etapasMPV = function (D) {
    var t = [{ nome: "Início", obj: D.intro }];
    D.questions.forEach(function (q, i) {
      t.push({ nome: "Pergunta " + (i + 1), detalhe: q.title, obj: q, pergunta: i });
      if (q.insight) t.push({ nome: "Virada", detalhe: q.insight.badge, obj: q.insight, dono: q, parte: "insight" });
      if (q.proof) t.push({ nome: "Prova social", detalhe: q.proof.title, obj: q.proof, dono: q, parte: "proof" });
      if (q.reveal) t.push({ nome: "Revelação", detalhe: q.reveal.title, obj: q.reveal, dono: q, parte: "reveal" });
    });
    [["Quem é você", "about"], ["Analisando", "loading"], ["Resultado", "result"], ["Presente", "gift"], ["Bônus", "bonus"], ["Oferta", "offer"]]
      .forEach(function (p) { t.push({ nome: p[0], detalhe: D[p[1]] && D[p[1]].title, obj: D[p[1]] }); });
    return t;
  };

  var NOMES = {
    title: "Título", sub: "Subtítulo", subtitle: "Subtítulo", tag: "Faixa de destaque", text: "Texto", cta: "Texto do botão", note: "Linha pequena abaixo",
    image: "Imagem", alt: "Descrição da imagem", options: "Opções de resposta", label: "Texto", emoji: "Emoji", short: "Resposta curta (aparece no resumo)",
    goal: "Meta que entra no título do resultado", virada: 'Completa a frase "você não precisa…"', insight: "Virada", badge: "Selo", points: "Itens da lista",
    caseText: "História", casePhoto: "Foto da pessoa", caseName: "Nome no áudio", audio: "Áudio", duration: "Duração", audioHint: "Chamada para ouvir", casePrint: "Print do resultado", proof: "Frase de prova",
    author: "Autor", name: "Nome", handle: "@ do perfil", avatar: "Foto do perfil", verified: "Selo de verificado", paragraphs: "Parágrafos", items: "Itens", done: "Mensagem final",
    diagTitle: "Título do diagnóstico", diagRows: "Linhas do diagnóstico", alertTitle: "Frase de destaque", alertText: "Texto do destaque", titleVideo: "Complemento do título por tipo de vídeo",
    titleEnd: "Final do título por experiência", titleFallback: "Título reserva", fit: "Item ✓ por experiência", videoFit: "Item ✓ por tipo de vídeo", objection: "Item ✓ por objeção", over30: "Item para mais de 30", fitBase: "Item para todos", fitTitle: "Título dos itens",
    hint: "Dica", loading: "Texto enquanto carrega", warning: "Aviso", banner: "Imagem do topo", eyebrow: "Linha acima do título", plan: "Plano personalizado", rows: "Linhas", pillars: "Blocos de benefício",
    proofTitle: "Título dos resultados", proofs: "Prints de resultados", tour: "Área de membros", bar: "Barra do topo", introText: "Texto de abertura", covers: "Capas dos módulos", chips: "Cartões de destaque",
    bonusSection: "Bônus em destaque", extrasTitle: "Título dos extras", extras: "Bônus extras", de: "Preço riscado", por: "Preço novo", black: "Black November", stackTitle: "Título do resumo", stack: "Resumo da oferta", inc: "Texto no lugar do preço",
    modules: "Módulos", n: "Número", topics: "Tópicos", more: "Card final", payNote: "Aviso de pagamento", trust: "Linha de segurança", objectionNotes: "Frase abaixo do preço por objeção",
    guarantee: "Garantia", list: "Lista", footer: "Rodapé", faq: "Perguntas frequentes", q: "Pergunta", a: "Resposta", barra: "Barra acima do resumo", pct: "Porcentagem da barra", priceLabel: "Rótulo do preço", priceSuffix: "Complemento do preço", priceToday: "Antes do preço",
    zero: "Começando do zero", tentou: "Já tentou", vende: "Já vende", ia: "Vídeos com IA", cortes: "Cortes", frases: "Frases", dark: "Perfil dark", comeco: "Por onde começar", medo: "Medo de investir", tempo: "Pouco tempo", minor: "Aviso para menor de idade", message: "Mensagem do WhatsApp"
  };
  var OCULTOS = { id: 1, key: 1, anim: 1, w: 1, h: 1, layout: 1, compact: 1, priceGlow: 1, travaVolta: 1, colors: 1, painel: 1, ate: 1, hideAnswer: 1, insight: 1, proof_: 1, reveal: 1 };

  // No formulário, as marcas do texto viram sinais fáceis: **negrito**  [[verde]]  ==marcado==
  function paraCampo(s) {
    return String(s).replace(/<span class="hl">([\s\S]*?)<\/span>/g, "[[$1]]").replace(/<strong>([\s\S]*?)<\/strong>/g, "**$1**")
      .replace(/<mark>([\s\S]*?)<\/mark>/g, "==$1==").replace(/<br\s*\/?>/g, "\n");
  }
  function doCampo(s) {
    return s.replace(/\[\[([\s\S]*?)\]\]/g, '<span class="hl">$1</span>').replace(/\*\*([\s\S]*?)\*\*/g, "<strong>$1</strong>")
      .replace(/==([\s\S]*?)==/g, "<mark>$1</mark>").replace(/\n/g, "<br>");
  }

  function ehImagem(k, v) { return /^(avatar|image)$/.test(k) && typeof v === "string" || /^data:image|\.(webp|png|jpe?g|gif)$/i.test(v); }

  // api: { mudou(), redesenhar(), estado(texto) }
  function campoImagem(nome, obj, k, api) {
    var v = String(obj[k] || ""), enviada = /^data:/.test(v);
    var link = el("input", { value: enviada ? "" : v, placeholder: enviada ? "Arquivo enviado" : "Link ou caminho da imagem" });
    link.onchange = function () {
      obj[k] = link.value.trim();
      var i = new Image();
      i.onload = function () { if ("w" in obj) { obj.w = i.naturalWidth; obj.h = i.naturalHeight; } api.mudou(); api.redesenhar(); };
      i.onerror = function () { api.mudou(); api.redesenhar(); };
      i.src = obj[k];
    };
    var arq = el("input", { type: "file", accept: "image/*", hidden: true });
    arq.onchange = function () {
      if (arq.files[0]) F.reduzirImagem(arq.files[0], function (d, w, h) { obj[k] = d; if ("w" in obj) { obj.w = w; obj.h = h; } api.mudou(); api.redesenhar(); }, function () { api.estado("Não consegui ler essa imagem"); });
    };
    return el("div", { className: "ed-campo" }, [el("span", { textContent: nome }), el("div", { className: "ed-imagem" }, [
      v ? el("img", { src: v, alt: "" }) : el("i", {}),
      el("div", {}, [F.botao("Trocar imagem", "Enviar do computador", function () { arq.click(); }), link]), arq
    ])]);
  }

  function campoTexto(nome, obj, k, api) {
    var v = paraCampo(obj[k] == null ? "" : obj[k]);
    var longo = v.length > 34 || v.indexOf("\n") > -1;
    var c = el(longo ? "textarea" : "input", { value: v });
    if (longo) c.rows = Math.min(8, Math.max(2, Math.ceil(v.length / 38)));
    c.oninput = function () { obj[k] = doCampo(c.value); api.mudou(); };
    return F.rotulo(nome, c);
  }

  function resumo(o, i) {
    var t = o.label || o.title || o.q || o.name || o.tag || o.src || "";
    return (i + 1) + ". " + paraCampo(t).replace(/\*\*|\[\[|\]\]|==/g, "").slice(0, 44);
  }

  function lista(nome, arr, chave, caminho, api) {
    var caixa = el("div", { className: "ed-lista" }, [el("h3", { textContent: nome })]);
    function acoes(i) {
      return [
        F.botao("↑", "Subir", function () { if (F.mover(arr, i, i - 1)) { api.mudou(); api.redesenhar(); } }),
        F.botao("↓", "Descer", function () { if (F.mover(arr, i, i + 1)) { api.mudou(); api.redesenhar(); } }),
        F.botao("✕", "Remover", function () { if (arr.length > 1) { arr.splice(i, 1); api.mudou(); api.redesenhar(); } else api.estado("Precisa ficar pelo menos um"); })
      ];
    }
    arr.forEach(function (item, i) {
      if (item && typeof item === "object") {
        caixa.append(F.cartao(caminho + "." + i, resumo(item, i), acoes(i), function () { return F.campos(item, caminho + "." + i, api); }));
      } else {
        var campo = ehImagem(chave, item) ? campoImagem(String(i + 1), arr, i, api) : campoTexto(String(i + 1), arr, i, api);
        caixa.append(marcar(el("div", { className: "ed-linha" }, [campo, el("div", {}, acoes(i))]), caminho + "." + i));
      }
    });
    caixa.append(F.botao("+ Adicionar", "Adicionar item", function () {
      var ultimo = arr[arr.length - 1], novo = JSON.parse(JSON.stringify(ultimo));
      if (novo && typeof novo === "object") {
        if (chave === "options") { delete novo.id; delete novo.short; delete novo.goal; delete novo.virada; novo.label = "Nova opção"; }
        abertos[caminho + "." + arr.length] = true;
      }
      arr.push(novo); api.mudou(); api.redesenhar();
    }, "ed-add"));
    return caixa;
  }

  // data-c liga cada campo ao caminho do texto (usado ao selecionar um elemento na prévia)
  function marcar(no, caminho) { if (no) no.setAttribute("data-c", caminho); return no; }

  F.oculto = function (obj, k) {
    if (OCULTOS[k]) return true;
    if (k === "proof" && typeof obj[k] === "object") return true; // a prova social tem tela própria
    return k === "modules" && !!obj.tour; // não aparece quando a área de membros está ligada
  };

  F.campos = function (obj, caminho, api) {
    function campo(k) {
      var v = obj[k], nome = NOMES[k] || k, c = caminho + "." + k;
      if (Array.isArray(v)) return v.length ? lista(nome, v, k, c, api) : null;
      if (v && typeof v === "object") {
        if ("src" in v && "w" in v) return el("div", {}, [campoImagem(nome, v, "src", api)]);
        return F.cartao(c, nome, null, function () { return F.campos(v, c, api); });
      }
      if (typeof v === "boolean") {
        var m = el("input", { type: "checkbox", checked: v, onchange: function () { obj[k] = m.checked; api.mudou(); } });
        return el("label", { className: "ed-campo ed-marcado" }, [m, el("span", { textContent: nome })]);
      }
      if (typeof v === "number") {
        var n = el("input", { type: "number", value: v, oninput: function () { obj[k] = +n.value; api.mudou(); } });
        return F.rotulo(nome, n);
      }
      if (k === "src") return /\.mp3|^data:audio/i.test(v) ? campoTexto("Link do áudio (.mp3)", obj, k, api) : campoImagem(nome === k ? "Imagem" : nome, obj, k, api);
      return ehImagem(k, v) ? campoImagem(nome, obj, k, api) : campoTexto(nome, obj, k, api);
    }
    return Object.keys(obj).filter(function (k) { return !F.oculto(obj, k); })
      .map(function (k) { return marcar(campo(k), caminho + "." + k); });
  };
})();
