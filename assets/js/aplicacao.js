/* Aplicação da mentoria em formato de quiz (uma pergunta por tela).
   Envia no fim, para o mesmo endpoint do formulário antigo (config.js → form.endpoint), nos mesmos campos
   que o painel /aplicacoes já lê: nome, instagram, whatsapp, objetivo, dificuldade, investimento, projeto. */
(function () {
  "use strict";

  var CFG = window.SITE_CONFIG || {};
  var FORM = CFG.form || {};
  var VG = window.VG || { track: function () {}, attribution: function () { return {}; } };
  var KEY = "aplicacao_vg_v1";
  var IG_HANDLE = "somais1victor";

  var main = document.getElementById("ap-main");
  var cont = document.getElementById("ap-cont");
  var prog = document.getElementById("ap-prog");
  var bar = prog.querySelector("i");

  // ── Perguntas ──
  var PH = function (a, b, c, d, e) { return { conteudo: a, ia: b, consultoria: c, negocio: d, default: e }; };
  var STEPS = [
    { id: "nome", kind: "text", q: "Qual é o seu nome completo?", sub: "Aplicação para a mentoria do Victor Gomes", ph: "Nome e sobrenome", req: true },
    { id: "instagram", kind: "text", q: "Qual o seu Instagram?", ph: "@seuperfil", req: true },
    { id: "email", kind: "email", q: "Qual o seu e-mail?", ph: "voce@email.com", req: true },
    { id: "whatsapp", kind: "tel", q: "Qual o seu WhatsApp?", ph: "(11) 99999-9999", req: true },
    { id: "interesse", kind: "choice", q: "{nome}, o que você procura?", options: [
      { v: "conteudo", t: "Criar conteúdo aparecendo", s: "Quero crescer e vender mostrando o meu rosto", pts: 10 },
      { v: "ia", t: "Implementar IA no meu negócio", s: "Quero automatizar e vender mais com IA", pts: 10 },
      { v: "consultoria", t: "Consultoria pra usar a IA", s: "Quero que me ensinem a usar IA na prática", pts: 10 },
      { v: "negocio", t: "Criar um negócio digital", s: "Quero sair do zero e montar o meu", pts: 10 },
      { v: "indeciso", t: "Ainda não sei", s: "Quero ajuda pra decidir", pts: 5 }
    ] },
    { id: "faturamento", kind: "choice", q: "Quanto você fatura por mês hoje?", options: [
      { v: "Ainda não fatura", t: "Ainda não faturo", pts: 0 },
      { v: "Até R$ 3 mil", t: "Até R$ 3 mil", pts: 6 },
      { v: "R$ 3 a 15 mil", t: "R$ 3 mil a R$ 15 mil", pts: 14 },
      { v: "Acima de R$ 15 mil", t: "Acima de R$ 15 mil", pts: 20 }
    ] },
    { id: "negocio", kind: "textarea", q: "Qual é o seu negócio ou o que você vende?", req: true, min: 3,
      ph: PH("Ex.: Sou nutricionista e vendo consultoria online, mas quase não apareço nos vídeos",
             "Ex.: Tenho uma agência e todo o atendimento dos clientes é feito no WhatsApp",
             "Ex.: Sou gestor de tráfego e atendo 6 clientes",
             "Ex.: Vendo infoproduto pelo Instagram, mas ainda não tenho um negócio estruturado",
             "Ex.: Tenho uma loja online e vendo pelo Instagram"),
      when: function (a) { return !!a.faturamento && a.faturamento !== "Ainda não fatura"; } },
    { id: "descricao", kind: "textarea", q: "O que você quer resolver ou aprender?", req: true, min: 10,
      ph: PH("Ex.: Quero perder a vergonha de aparecer e criar conteúdo que atraia clientes",
             "Ex.: Quero um agente de IA que atenda e venda no WhatsApp 24h",
             "Ex.: Quero aprender a usar IA no meu dia a dia pra trabalhar menos e entregar mais",
             "Ex.: Quero criar meu primeiro produto digital e vender pela internet",
             "Ex.: Quero usar IA pra vender mais, mas não sei se aprendo ou contrato") },
    { id: "tentou", kind: "textarea", q: "O que você já tentou pra resolver isso?", req: true, min: 3,
      ph: PH("Ex.: Já postei por alguns meses, mas travo na hora de gravar. Ou \"nada ainda\"",
             "Ex.: Contratei um freelancer, mas a automação travava. Ou \"nada ainda\"",
             "Ex.: Vi vídeos no YouTube e testei o ChatGPT, mas não consegui juntar tudo. Ou \"nada ainda\"",
             "Ex.: Comecei um curso, mas não saí do lugar. Ou \"nada ainda\"",
             "Ex.: Testei algumas ferramentas sozinho e não evoluiu. Ou \"nada ainda\"") },
    { id: "resultado", kind: "textarea", q: "Se isso der certo, o que muda pra você?", req: true, min: 10,
      ph: PH("Ex.: Ter um perfil que gera clientes todo dia sem eu precisar correr atrás",
             "Ex.: Parar de perder venda por demora no atendimento e escalar sem contratar mais gente",
             "Ex.: Trabalhar com mais clareza e ter mais tempo pra minha família",
             "Ex.: Ter uma nova fonte de renda 100% online",
             "Ex.: Ganhar tempo e vender mais") },
    { id: "prazo", kind: "choice", q: "Quando você quer começar?", options: [
      { v: "Agora", t: "Agora", pts: 15 },
      { v: "Até 30 dias", t: "Em até 30 dias", pts: 9 },
      { v: "Pesquisando", t: "Só estou pesquisando", pts: 1 }
    ] },
    { id: "investimento", kind: "choice", q: "Quanto você pode investir nisso?", options: [
      { v: "Até R$ 1 mil", t: "Até R$ 1 mil", pts: 6 },
      { v: "R$ 1 a 3 mil", t: "R$ 1 mil a R$ 3 mil", pts: 12 },
      { v: "R$ 3 a 10 mil", t: "R$ 3 mil a R$ 10 mil", pts: 22 },
      { v: "Acima de R$ 10 mil", t: "Acima de R$ 10 mil", pts: 30 }
    ] },
    { id: "decisor", kind: "choice", q: "Você decide esse investimento sozinho?", options: [
      { v: "Sim", t: "Sim", pts: 15 },
      { v: "Com sócio", t: "Decido com sócio(a)", pts: 9 },
      { v: "Não", t: "Não, outra pessoa decide", pts: 2 }
    ] },
    { id: "extra", kind: "textarea", q: "Algo mais que a gente precisa saber?", sub: "Opcional", ph: "Se quiser, conta aqui" }
  ];
  var ROTULO = { conteudo: "Criar conteúdo aparecendo", ia: "Implementar IA no negócio", consultoria: "Consultoria pra usar IA", negocio: "Criar um negócio digital", indeciso: "Ainda não sabe" };

  var DDI = [["55", "🇧🇷", "Brasil"], ["351", "🇵🇹", "Portugal"], ["1", "🇺🇸", "Estados Unidos / Canadá"], ["34", "🇪🇸", "Espanha"], ["44", "🇬🇧", "Reino Unido"], ["353", "🇮🇪", "Irlanda"], ["39", "🇮🇹", "Itália"], ["33", "🇫🇷", "França"], ["49", "🇩🇪", "Alemanha"], ["41", "🇨🇭", "Suíça"], ["31", "🇳🇱", "Holanda"], ["32", "🇧🇪", "Bélgica"], ["54", "🇦🇷", "Argentina"], ["598", "🇺🇾", "Uruguai"], ["595", "🇵🇾", "Paraguai"], ["56", "🇨🇱", "Chile"], ["57", "🇨🇴", "Colômbia"], ["51", "🇵🇪", "Peru"], ["52", "🇲🇽", "México"], ["244", "🇦🇴", "Angola"], ["258", "🇲🇿", "Moçambique"], ["81", "🇯🇵", "Japão"], ["61", "🇦🇺", "Austrália"], ["971", "🇦🇪", "Emirados Árabes"]];

  // ── Estado ──
  var saved = null;
  try { saved = JSON.parse(sessionStorage.getItem(KEY) || "null"); } catch (e) {}
  var answers = (saved && saved.answers) || {};
  var idx = (saved && saved.idx) || 0;
  var fase = "form";
  var travado = false;
  var dir = 1;

  function persist() { try { sessionStorage.setItem(KEY, JSON.stringify({ answers: answers, idx: idx })); } catch (e) {} }
  function limpar() { try { sessionStorage.removeItem(KEY); } catch (e) {} }
  function visiveis() { var r = []; STEPS.forEach(function (s, i) { if (!s.when || s.when(answers)) r.push(i); }); return r; }
  function dois(n) { return (n < 10 ? "0" : "") + n; }
  function primeiroNome() { return (answers.nome || "").split(" ")[0]; }

  // ── DOM helper ──
  function h(tag, attrs, kids) {
    var el = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (k === "class") el.className = attrs[k];
      else if (k === "text") el.textContent = attrs[k];
      else if (k === "html") el.innerHTML = attrs[k]; // só com SVG fixo escrito aqui, nunca com texto digitado
      else el.setAttribute(k, attrs[k]);
    });
    (kids || []).forEach(function (c) { if (c) el.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return el;
  }
  var SVG_SETA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  var SVG_OK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

  function telefone(v) {
    var t = v.replace(/\D/g, "").slice(0, 11);
    if (t.length <= 2) return t.length ? "(" + t : "";
    if (t.length <= 6) return "(" + t.slice(0, 2) + ") " + t.slice(2);
    if (t.length <= 10) return "(" + t.slice(0, 2) + ") " + t.slice(2, 6) + "-" + t.slice(6);
    return "(" + t.slice(0, 2) + ") " + t.slice(2, 7) + "-" + t.slice(7);
  }

  function pontos() {
    var t = 0;
    STEPS.forEach(function (s) {
      if (!s.options) return;
      s.options.forEach(function (o) { if (o.v === answers[s.id] && o.pts) t += o.pts; });
    });
    var score = Math.min(100, Math.round(t / 90 * 100));
    return { score: score, classe: score >= 60 ? "alto" : score >= 35 ? "médio" : "baixo" };
  }

  // ── Render de uma pergunta ──
  function renderPasso() {
    var vis = visiveis();
    var pos = Math.max(0, vis.indexOf(idx));
    var s = STEPS[idx];
    cont.textContent = dois(pos + 1) + " / " + dois(vis.length);
    var pct = Math.round(pos / vis.length * 100);
    bar.style.width = pct + "%";
    prog.setAttribute("aria-valuenow", String(pct));
    prog.hidden = false;

    var titulo = s.q.replace("{nome}", primeiroNome());
    var ph = typeof s.ph === "object" ? (s.ph[answers.interesse || ""] || s.ph["default"]) : s.ph;
    var campo, erro = h("p", { class: "ap-erro", role: "alert" });
    var passo = h("div", { class: "ap-passo" + (dir < 0 ? " ap-volta-anim" : "") });
    var voltar = h("button", { class: "ap-volta", type: "button", html: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>Voltar' });
    if (pos === 0) voltar.hidden = true;
    voltar.addEventListener("click", voltaPasso);

    passo.appendChild(h("h2", { text: titulo }));
    if (s.sub) passo.appendChild(h("p", { class: "ap-sub", text: s.sub }));

    if (s.options) {
      var ops = h("div", { class: "ap-ops" });
      s.options.forEach(function (o, i) {
        var b = h("button", { class: "ap-op" + (answers[s.id] === o.v ? " is-on" : ""), type: "button" }, [
          h("span", { class: "ap-op__l ap-mono", text: String.fromCharCode(65 + i) }),
          h("span", { class: "ap-op__t" }, [h("b", { text: o.t }), o.s ? h("span", { text: o.s }) : null]),
          h("span", { html: '<svg class="ap-op__ok" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>' })
        ]);
        b.addEventListener("click", function () { escolhe(o.v); });
        ops.appendChild(b);
      });
      passo.appendChild(ops);
    } else {
      var area = h("div", { class: "ap-campo" });
      var ddi = "55";
      if (s.kind === "textarea") {
        campo = h("textarea", { class: "ap-ta", rows: "3", placeholder: ph || "", "aria-label": titulo });
        campo.value = answers[s.id] || "";
        area.appendChild(campo);
      } else {
        campo = h("input", { class: "ap-in", type: s.kind === "tel" ? "tel" : s.kind === "email" ? "email" : "text", placeholder: ph || "", "aria-label": titulo });
        if (s.kind === "tel") campo.setAttribute("inputmode", "tel");
        if (s.kind === "email" || s.id === "instagram") { campo.setAttribute("autocapitalize", "none"); campo.setAttribute("autocorrect", "off"); campo.setAttribute("spellcheck", "false"); }
        campo.setAttribute("autocomplete", s.id === "nome" ? "name" : s.kind === "tel" ? "tel" : s.kind === "email" ? "email" : "off");
        var salvo = answers[s.id] || "";
        if (s.kind === "tel") {
          var m = /^\+(\d+)\s(.*)$/.exec(salvo);
          if (m) { ddi = m[1]; salvo = m[2]; }
          var rot = h("span", { class: "ap-ddi-rot" });
          var sel = h("select", { "aria-label": "Código do país" }, DDI.map(function (d) { return h("option", { value: d[0], text: d[1] + " " + d[2] + " (+" + d[0] + ")" }); }));
          sel.value = ddi;
          var atualizaRot = function () { var d = DDI.filter(function (x) { return x[0] === ddi; })[0]; rot.textContent = d[1] + " +" + ddi; campo.placeholder = ddi === "55" ? (ph || "") : "Número com código de área"; };
          sel.addEventListener("change", function () { ddi = sel.value; campo.value = ddi === "55" ? telefone(campo.value) : campo.value.replace(/[()]/g, "").trim(); atualizaRot(); erro.classList.remove("is-on"); campo.focus(); });
          var box = h("label", { class: "ap-ddi" }, [rot, h("span", { html: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6l4 4 4-4"/></svg>' }), sel]);
          atualizaRot();
          var tel = h("div", { class: "ap-tel" }, [box, campo]);
          area.appendChild(tel);
          campo.addEventListener("input", function () { campo.value = ddi === "55" ? telefone(campo.value) : campo.value.replace(/[^\d\s-]/g, "").slice(0, 18); erro.classList.remove("is-on"); });
        } else {
          area.appendChild(campo);
        }
        campo.value = salvo;
      }
      campo.addEventListener("input", function () { erro.classList.remove("is-on"); });
      passo.appendChild(area);
      passo.appendChild(erro);

      var ultimo = pos === vis.length - 1;
      var btn = h("button", { class: "ap-btn", type: "button", html: (ultimo ? "Enviar aplicação " : "Continuar ") + SVG_SETA });
      btn.addEventListener("click", function () { confirma(s, campo, erro, function () { return s.kind === "tel" ? ddi : null; }); });
      var acoes = h("div", { class: "ap-acoes" }, [btn, h("kbd", { class: "ap-kbd ap-mono", text: "Enter ↵" })]);
      passo.appendChild(acoes);
      campo.addEventListener("keydown", function (e) {
        if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); confirma(s, campo, erro, function () { return s.kind === "tel" ? ddi : null; }); }
      });
      setTimeout(function () { try { campo.focus({ preventScroll: true }); } catch (e) {} }, 60);
    }

    main.textContent = "";
    var caixa = h("div", { class: "ap-box" }, [voltar, passo]);
    main.appendChild(caixa);
    travado = false;
  }

  function validaEGrava(s, campo, erro, ddiFn) {
    var v = campo.value.trim();
    var falha = function (msg) { erro.textContent = msg; erro.classList.add("is-on"); return false; };
    if (s.req && !v) return falha("Preencha pra continuar");
    if (s.id === "nome" && v.length < 2) return falha("Digite seu nome");
    if (s.min && v.length < s.min) return falha("Conta um pouco mais");
    if (s.kind === "tel") {
      var ddi = ddiFn(), d = v.replace(/\D/g, "");
      if (ddi === "55" ? (d.length < 10 || d.length > 11) : (d.length < 6 || d.length > 14)) return falha(ddi === "55" ? "Digite o WhatsApp com DDD" : "Confira o número");
      v = "+" + ddi + " " + v;
    }
    if (s.id === "instagram") {
      v = v.replace(/^(https?:\/\/)?(www\.)?instagram\.com\//i, "").replace(/[\/?#].*$/, "").replace(/^@+/, "").trim();
      if (!/^[A-Za-z0-9._]{1,30}$/.test(v)) return falha("Digite só o @ do seu perfil");
      v = "@" + v.toLowerCase();
    }
    if (s.kind === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return falha("Confira o e-mail");
    if (s.id === "nome") v = v.replace(/\s+/g, " ").replace(/(^|\s)\S/g, function (x) { return x.toUpperCase(); });
    answers[s.id] = v;
    return true;
  }
  function confirma(s, campo, erro, ddiFn) {
    if (travado) return;
    if (!validaEGrava(s, campo, erro, ddiFn)) return;
    avanca();
  }
  function escolhe(v) {
    if (travado) return;
    travado = true;
    var s = STEPS[idx];
    answers[s.id] = v;
    if (s.id === "faturamento" && v === "Ainda não fatura") answers.negocio = "";
    var ops = main.querySelectorAll(".ap-op");
    s.options.forEach(function (o, i) { if (ops[i]) ops[i].classList.toggle("is-on", o.v === v); });
    setTimeout(avanca, 260);
  }
  function avanca() {
    persist();
    VG.track && VG.track("aplicacaoEtapa", { etapa: idx + 1, campo: STEPS[idx].id });
    var prox = null;
    for (var i = idx + 1; i < STEPS.length; i++) { if (!STEPS[i].when || STEPS[i].when(answers)) { prox = i; break; } }
    if (prox === null) return enviar();
    dir = 1; idx = prox; persist(); renderPasso();
  }
  function voltaPasso() {
    var vis = visiveis(), pos = vis.indexOf(idx);
    if (pos <= 0) return;
    dir = -1; idx = vis[pos - 1]; persist(); renderPasso();
  }

  // ── Envio ──
  function montaCampos() {
    var p = pontos();
    var linhas = [];
    linhas.push("E-mail: " + (answers.email || "-"));
    if (answers.faturamento) linhas.push("Fatura hoje: " + answers.faturamento);
    if (answers.negocio) linhas.push("Negócio: " + answers.negocio);
    linhas.push("O que muda se der certo: " + (answers.resultado || "-"));
    linhas.push("Quando quer começar: " + (answers.prazo || "-"));
    linhas.push("Decide sozinho: " + (answers.decisor || "-"));
    if (answers.extra) linhas.push("Algo mais: " + answers.extra);
    linhas.push("Potencial (funil): " + p.classe + " (" + p.score + "/100)");
    return {
      nome: answers.nome || "",
      instagram: answers.instagram || "",
      whatsapp: answers.whatsapp || "",
      objetivo: ROTULO[answers.interesse] || answers.interesse || "",
      dificuldade: (answers.descricao || "") + (answers.tentou ? "\n\nJá tentou: " + answers.tentou : ""),
      investimento: answers.investimento || "",
      projeto: linhas.join("\n")
    };
  }
  function enviar() {
    fase = "an";
    cont.textContent = "";
    bar.style.width = "100%";
    prog.hidden = true;
    mostraAnalisando();
    var inicio = Date.now();
    postar(function (ok, msg) {
      var resto = Math.max(0, 2600 - (Date.now() - inicio));
      setTimeout(function () { ok ? mostraFim() : mostraErro(msg); }, resto);
    });
  }
  function postar(cb) {
    if (!FORM.endpoint) { cb(false, "O envio de aplicações ainda não está disponível. Tente novamente mais tarde."); return; }
    var body = new URLSearchParams();
    var c = montaCampos();
    Object.keys(c).forEach(function (k) { body.append(k, c[k]); });
    body.append("consentimento", "sim");
    var attr = (VG.attribution && VG.attribution()) || {};
    Object.keys(attr).forEach(function (k) { body.append(k, attr[k]); });
    body.append("enviado_em", new Date().toISOString());
    body.append("_subject", "Nova aplicação — Mentoria (funil em perguntas)");
    var ctrl = typeof AbortController === "function" ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, FORM.timeoutMs || 20000);
    fetch(FORM.endpoint, { method: "POST", body: body, headers: { Accept: "application/json" }, redirect: "follow", signal: ctrl ? ctrl.signal : undefined })
      .then(function (res) { return res.json().catch(function () { return null; }).then(function (json) { if (!res.ok || !json || json.ok !== true) throw new Error("HTTP " + res.status); }); })
      .then(function () { clearTimeout(timer); cb(true); })
      .catch(function (err) {
        clearTimeout(timer);
        cb(false, err && err.name === "AbortError" ? "O envio demorou mais que o esperado. Verifique sua conexão e tente de novo." : "Não foi possível enviar sua aplicação agora. Verifique sua conexão e tente de novo.");
      });
  }

  function mostraAnalisando() {
    var itens = ["Lendo suas respostas", "Entendendo o seu momento", "Separando o melhor caminho"];
    var ul = h("ul", null, itens.map(function (t, n) {
      return h("li", { style: "--n:" + n }, [h("i", { html: SVG_OK }), t]);
    }));
    main.textContent = "";
    main.appendChild(h("div", { class: "ap-an" }, [
      h("p", { class: "ap-mono", text: "Aplicação enviada" }),
      h("h2", { text: "Analisando suas respostas" }),
      h("div", { class: "ap-an__barra" }, [h("i")]),
      ul
    ]));
  }
  function mostraErro(msg) {
    var tenta = h("button", { class: "ap-btn", type: "button", text: "Tentar de novo" });
    tenta.addEventListener("click", function () { mostraAnalisando(); var t = Date.now(); postar(function (ok, m) { setTimeout(function () { ok ? mostraFim() : mostraErro(m); }, Math.max(0, 2600 - (Date.now() - t))); }); });
    main.textContent = "";
    main.appendChild(h("div", { class: "ap-an" }, [
      h("h2", { text: "Quase lá" }),
      h("div", { class: "ap-an__erro" }, [h("p", { text: msg }), tenta])
    ]));
  }
  function mostraFim() {
    fase = "fim";
    limpar();
    VG.track && VG.track("formSubmit", { form: "mentoria" });
    var nome = primeiroNome();
    var passos = [["Análise", "Eu reviso a sua aplicação"], ["Contato", "Você recebe uma mensagem no seu WhatsApp"], ["Conversa", "A gente entende o seu caso e mostra o melhor caminho"]];
    var ig = h("a", { class: "ap-fim__ig", href: "https://www.instagram.com/" + IG_HANDLE + "/", target: "_blank", rel: "noopener", html: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="5"/><circle cx="12" cy="12" r="3.6"/><circle cx="16.6" cy="7.4" r=".6"/></svg>' });
    ig.appendChild(document.createTextNode("Enquanto isso, acompanhe o @" + IG_HANDLE));
    main.textContent = "";
    main.appendChild(h("div", { class: "ap-fim" }, [
      h("span", { class: "ap-fim__ok", html: SVG_OK }),
      h("h1", { text: "Aplicação recebida" + (nome ? ", " + nome : "") }),
      h("p", { class: "ap-fim__txt", text: "Recebi as suas respostas. Fique de olho no seu WhatsApp, eu falo com você em breve." }),
      h("ol", null, passos.map(function (p, i) {
        return h("li", null, [h("span", { class: "ap-mono", text: dois(i + 1) }), h("span", null, [h("b", { text: p[0] }), h("em", { text: p[1] })])]);
      })),
      ig
    ]));
    window.scrollTo(0, 0);
  }

  // Atalhos A, B, C... nas perguntas de escolha
  window.addEventListener("keydown", function (e) {
    if (fase !== "form") return;
    var s = STEPS[idx], t = document.activeElement && document.activeElement.tagName;
    if (!s || !s.options || t === "INPUT" || t === "TEXTAREA" || e.metaKey || e.ctrlKey || !/^[a-z]$/i.test(e.key)) return;
    var o = s.options[e.key.toUpperCase().charCodeAt(0) - 65];
    if (o) escolhe(o.v);
  });

  // Se a pessoa já tinha respondido tudo (guardado na sessão) e voltou, recomeça na última pergunta válida
  if (!STEPS[idx] || (STEPS[idx].when && !STEPS[idx].when(answers))) idx = 0;
  VG.track && !saved && VG.track("quizStart", { quiz: "aplicacao" });
  renderPasso();
})();
