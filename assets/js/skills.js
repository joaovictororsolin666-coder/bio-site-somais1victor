/* Página "13 skills essenciais do Claude": lista, botão copiar e copiar tudo. */
(function () {
  "use strict";

  // nome, o que faz, termo de busca e (opcional) comando direto já confirmado
  var SKILLS = [
    { n: "Grill Me", d: "Melhora os seus prompts: o Claude faz as perguntas certas antes de começar.", q: "grill me", ic: "?" },
    { n: "Caveman", d: "Economiza tokens: o Claude responde curto e direto.", q: "caveman", ic: "⚡" },
    { n: "Agent Browser", d: "Navega sozinho: o Claude abre, clica e lê páginas no navegador.", q: "agent-browser", ic: "◎" },
    { n: "Find Skills", d: "Encontra a skill ideal para cada tarefa, direto pelo Claude.", q: "find-skills", ic: "⌕" },
    { n: "Anti UI Slop", d: "Remove a aparência de conteúdo gerado por IA dos seus designs.", q: "anti-ui-slop", cmd: "npx skills add https://github.com/github/awesome-copilot --skill anti-ui-slop", ic: "✦" },
    { n: "Web Design Guidelines", d: "Revisa e melhora o design e a usabilidade dos seus sites.", q: "web-design-guidelines", cmd: "npx skills add https://github.com/vercel-labs/agent-skills/tree/main/skills/web-design-guidelines", ic: "▦" },
    { n: "Canvas Design", d: "Cria peças visuais e artes com mais capricho de design.", q: "canvas-design", ic: "✎" },
    { n: "SEO Audit", d: "Audita o seu site e mostra como subir nas buscas do Google.", q: "seo-audit", ic: "↗" },
    { n: "AI SEO", d: "Ajuda o seu conteúdo a aparecer nas respostas das IAs.", q: "ai-seo", ic: "AI" },
    { n: "Video Lens", d: "Assiste e resume vídeos para você.", q: "video-lens", ic: "▶" },
    { n: "Video Use", d: "Edita vídeo pelo Claude: corta, junta e exporta.", q: "video-use", ic: "✂" },
    { n: "Content Strategy", d: "Cria estratégias de conteúdo: o que postar e quando.", q: "content-strategy", ic: "▣" },
    { n: "Pricing", d: "Define quanto cobrar pelos seus produtos e serviços.", q: "pricing", ic: "$" }
  ];

  function prompt(s) {
    var base = 'Instale no meu Claude a skill "' + s.n + '" (' + s.d.replace(/\.$/, "") + "). ";
    if (s.cmd) return base + "Use este comando: " + s.cmd + " . Antes de rodar, me mostre a fonte e confirme comigo.";
    return base + 'Procure com: npx skills find ' + s.q + " . Escolha a versão mais popular e de fonte confiável, me mostre a fonte e o comando e só instale depois que eu confirmar.";
  }
  function promptTodas() {
    return "Quero instalar 13 skills gratuitas no meu Claude. Para cada uma, procure com npx skills find, escolha a versão mais popular e de fonte confiável e me mostre a fonte e o comando. Só instale depois que eu confirmar.\n\n" +
      SKILLS.map(function (s, i) { return (i + 1) + ". " + s.n + ": " + s.d + (s.cmd ? " Comando: " + s.cmd : " Busca: npx skills find " + s.q); }).join("\n");
  }

  var VG = window.VG || { track: function () {} };
  var list = document.getElementById("sk-list");
  var note = document.getElementById("sk-note");
  var noteTimer;

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

  function copiar(texto) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(texto);
    return new Promise(function (ok, fail) {
      var t = document.createElement("textarea");
      t.value = texto; t.setAttribute("readonly", ""); t.style.cssText = "position:fixed;top:0;left:0;opacity:0";
      document.body.appendChild(t); t.select();
      try { document.execCommand("copy") ? ok() : fail(); } catch (e) { fail(e); } finally { document.body.removeChild(t); }
    });
  }
  function aviso(msg, erro) {
    note.textContent = msg; note.className = "sk-note" + (erro ? " is-err" : " is-on");
    clearTimeout(noteTimer); noteTimer = setTimeout(function () { note.className = "sk-note"; }, 3200);
  }

  SKILLS.forEach(function (s, i) {
    var card = el("article", "sk-card");
    var num = el("span", "sk-num sk-mono", (i < 9 ? "0" : "") + (i + 1));
    var ico = el("span", "sk-ico", s.ic);
    ico.setAttribute("aria-hidden", "true");
    var corpo = el("div", "sk-card__body");
    corpo.appendChild(el("h3", null, s.n));
    corpo.appendChild(el("p", null, s.d));
    var btn = el("button", "sk-copy", "Copiar");
    btn.type = "button";
    btn.setAttribute("aria-label", "Copiar prompt da skill " + s.n);
    btn.addEventListener("click", function () {
      copiar(prompt(s)).then(function () {
        btn.textContent = "Copiado ✓"; btn.classList.add("is-ok");
        aviso("Copiado! Agora cole no seu Claude.");
        VG.track && VG.track("skillCopy", { skill: s.n });
        setTimeout(function () { btn.textContent = "Copiar"; btn.classList.remove("is-ok"); }, 2200);
      }).catch(function () { aviso("Não consegui copiar. Segure o texto e copie manualmente.", true); });
    });
    card.appendChild(num); card.appendChild(ico); card.appendChild(corpo); card.appendChild(btn);
    list.appendChild(card);
  });

  document.getElementById("sk-all").addEventListener("click", function () {
    copiar(promptTodas()).then(function () {
      aviso("As 13 skills foram copiadas. Cole no seu Claude.");
      VG.track && VG.track("skillCopy", { skill: "todas" });
    }).catch(function () { aviso("Não consegui copiar. Tente skill por skill.", true); });
  });
})();
