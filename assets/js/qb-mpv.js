/* Monta no editor uma cópia do quiz atual do MPV, a partir de quiz-data.js e config.js. O /quiz no ar não muda. */
(function () {
  "use strict";
  var QB = window.QB;

  function txt(h) {
    return String(h || "").replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/?(strong|mark|span)[^>]*>/gi, "**").replace(/\*{4}/g, "")
      .replace(/<[^>]+>/g, "");
  }

  function b(tipo, dados) { return Object.assign(QB.novoBloco(tipo), dados || {}); }
  function titulo(t, extra) { return b("titulo", Object.assign({ texto: txt(t) }, extra)); }
  function texto(t, extra) { return b("texto", Object.assign({ texto: txt(t) }, extra)); }
  function botao(t, extra) { return b("botao", Object.assign({ texto: t }, extra)); }
  function imagem(src, alt) { return b("imagem", { src: src, alt: alt || "" }); }
  function lista(itens, extra) { return b("lista", Object.assign({ itens: itens.map(txt) }, extra)); }

  QB.modeloMPV = function () {
    var D = window.QUIZ_DATA, C = window.SITE_CONFIG || {}, L = C.links || {}, preco = C.ofertaNeon || C.oferta || {};
    if (!D) return null;
    function comSrc(u) { if (!u) return ""; return u + (u.indexOf("?") > -1 ? "&" : "?") + "src=quiz_mpr"; }

    var etapas = [];
    function etapa(nome, blocos) { etapas.push(QB.novaEtapa(nome, blocos)); }

    // Texto que fica guardado como resposta de cada opção (usado em {chave} e nas condições)
    var perguntas = {};
    D.questions.forEach(function (q) { perguntas[q.key] = q; });
    function resposta(o) { return o.goal || o.short || o.label; }
    function quando(chave, id) {
      var o = perguntas[chave].options.filter(function (x) { return x.id === id; })[0];
      return o ? chave + "=" + resposta(o) : "";
    }
    function porId(chave, mapa, fazer) {
      return Object.keys(mapa || {}).map(function (id) { var se = quando(chave, id); return se ? fazer(mapa[id], se) : null; }).filter(Boolean);
    }

    var i0 = D.intro;
    etapa("Início", [titulo(i0.title), texto(i0.sub), texto("**" + i0.tag + "**"), imagem(i0.image.src, i0.image.alt), botao(i0.cta), texto("⏱ " + i0.note)]);

    D.questions.forEach(function (q, n) {
      var blocos = [texto("Pergunta " + (n + 1) + " de " + D.questions.length), titulo(q.title)];
      if (q.subtitle) blocos.push(texto(q.subtitle));
      if (q.image) blocos.push(imagem(q.image.src, q.image.alt));
      blocos.push(b("opcoes", { chave: q.key, itens: q.options.map(function (o) {
        return { emoji: o.emoji || "👉", texto: o.label, curto: resposta(o) === o.label ? "" : resposta(o), destino: "" };
      }) }));
      etapa("P" + (n + 1) + " · " + q.key, blocos);

      var s = q.insight;
      if (s) {
        var v = [texto("**" + s.badge + "**")];
        q.options.forEach(function (o) {
          if (o.virada) v.push(titulo('Para começar, você **não precisa ' + o.virada + "**.", { se: q.key + "=" + resposta(o) }));
        });
        v.push(texto(s.text), lista(s.points), botao(s.cta));
        etapa("Virada", v);
      }
      var p = q.proof;
      if (p) etapa("Prova social", [texto("**" + p.badge + "**"), titulo(p.title), texto(p.caseText), imagem(p.casePhoto.src, p.casePhoto.alt),
        texto(p.audioHint), b("audio", { src: p.audio.src }), imagem(p.casePrint.src, p.casePrint.alt), texto(p.proof), botao(p.cta)]);
    });

    var a = D.about;
    etapa("Quem é Victor", [imagem(a.author.avatar, a.author.name), texto("**" + a.author.name + "** " + a.author.handle), titulo(a.title)]
      .concat(a.paragraphs.map(function (t) { return texto(t); }), [botao(a.cta)]));

    var l = D.loading;
    etapa("Análise", [titulo(l.title), texto(l.text), lista(l.items), b("carregando", { texto: "Montando seu diagnóstico...", segundos: 5 })]);

    var r = D.result;
    etapa("Resultado", [texto("**✔ " + r.badge + "**")]
      .concat(porId("experiencia", r.titleEnd, function (fim, se) { return titulo("Sua meta de **{meta}** é possível, " + fim, { se: se }); }))
      .concat([texto("**" + r.diagTitle + "**\n" + r.diagRows.map(function (x) { return x.label + ": {" + x.key + "}"; }).join("\n")), texto("**" + r.alertTitle + "**")])
      .concat(porId("video", r.videoFit, function (t, se) { return lista([t], { se: se }); }))
      .concat(porId("objecao", r.objection, function (t, se) { return lista([t], { se: se }); }))
      .concat([botao(r.cta)]));

    var g = D.gift;
    etapa("Presente", [titulo(g.title), texto(g.text), imagem(g.image, "Presente"),
      b("opcoes", { chave: "", itens: [1, 2, 3].map(function (n) { return { emoji: "🎁", texto: "Abrir caixa " + n, destino: "" }; }) }), texto("👆 " + g.hint)]);

    var bn = D.bonus;
    etapa("Bônus", [titulo(bn.title), texto(bn.text)]
      .concat(bn.items.map(function (x) { return b("card", { imagem: x.image.src, selo: x.tag, titulo: x.title, texto: x.text }); }))
      .concat([texto(bn.warning), botao(bn.cta)]));

    var o = D.offer, bs = o.bonusSection, t = o.tour, m = o.modules;
    var botaoCompra = function (rotulo) { return botao(rotulo, { acao: "checkout" }); };
    etapa("Oferta", [imagem(o.banner.src, o.banner.alt), texto("**" + o.eyebrow + "**"), titulo(o.title), texto(o.subtitle),
      texto("**" + o.plan.title + "**\n" + o.plan.rows.map(function (x) { return x.label + ": {" + x.key + "}"; }).join("\n"))]
      .concat(o.pillars.map(function (x) { return b("card", { imagem: "", selo: "", titulo: x.emoji + " " + x.title, texto: x.text }); }))
      .concat([titulo(o.proofTitle), b("galeria", { itens: o.proofs.map(function (x) { return x.src; }) }),
        titulo(t.title), texto(t.subtitle), b("galeria", { itens: t.covers.slice() }), lista(t.chips),
        titulo(bs.title)])
      .concat(bs.items.concat(bs.extras).map(function (x) { return b("card", { imagem: x.image, selo: x.tag, titulo: x.title, texto: x.text || "" }); }))
      .concat([titulo(o.stackTitle), lista(o.stack.map(function (x) { return x.title + (x.de ? " · de " + x.de : x.inc ? " · " + x.inc : ""); })),
        b("preco", { rotulo: "Acesso completo + todos os bônus", de: preco.precoDe || "", por: preco.precoVista || "", extra: preco.parcelas ? "ou " + preco.parcelas : "" })])
      .concat(porId("objecao", o.objectionNotes, function (nota, se) { return texto(nota, { se: se }); }))
      .concat([botaoCompra(o.cta), texto(o.payNote), texto(o.trust), titulo(m.title)])
      .concat(m.items.map(function (x) { return b("card", { imagem: x.src, selo: "Módulo " + x.n, titulo: x.title, texto: x.topics.map(function (y) { return "• " + y; }).join("\n") }); }))
      .concat([b("card", { imagem: "", selo: "", titulo: m.more.title, texto: m.more.items.join("\n") }),
        imagem(o.guarantee.image.src, o.guarantee.image.alt), b("garantia", { titulo: o.guarantee.title, texto: txt(o.guarantee.text) }), lista(o.guarantee.list), texto(o.guarantee.footer),
        botaoCompra(o.guarantee.cta), titulo("Dúvidas frequentes"), b("faq", { itens: o.faq.map(function (f) { return f.q + " | " + txt(f.a); }) })]));

    return {
      id: "mpv", nome: "MPV · Método Primeira Venda",
      tema: { cor: "#34d98a", fundo: "#080808", texto: "#f5f5f4" },
      checkout: comSrc((L.testeCheckout || {}).link || L.checkoutMPR),
      checkoutExterior: comSrc(L.checkoutMPR),
      etapas: etapas
    };
  };
})();
