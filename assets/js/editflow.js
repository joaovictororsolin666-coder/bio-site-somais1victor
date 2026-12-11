/* EditFlow AI (/editflow): aparecer ao rolar, som da VSL, carrossel dos 12 estilos, chat animado e botão fixo */
(function () {
  "use strict";
  var semMov = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // 1. Aparecer ao rolar
  var itens = document.querySelectorAll(".ef-r");
  if (!("IntersectionObserver" in window) || semMov) {
    itens.forEach(function (el) { el.classList.add("ef-on"); });
  } else {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("ef-on"); io.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -8% 0px" });
    itens.forEach(function (el) { io.observe(el); });
  }

  // 2. VSL: começa muda em loop; o toque liga o som e volta para o início
  var vsl = document.getElementById("ef-vsl"), som = document.getElementById("ef-som");
  if (vsl && som) {
    var ligar = function () {
      vsl.muted = false; vsl.loop = false; vsl.currentTime = 0;
      var p = vsl.play(); if (p && p.catch) p.catch(function () {});
      som.hidden = true;
    };
    som.addEventListener("click", ligar);
    vsl.addEventListener("click", function () { if (vsl.muted) ligar(); else if (vsl.paused) vsl.play(); else vsl.pause(); });
  }

  // 3. Carrossel infinito com os 12 estilos (vídeos curtos em loop; imagem para quem prefere menos movimento)
  // [número do arquivo estilo-NN, nome]: os melhores primeiro
  var estilos = [[29, "Você falando + legenda"], [13, "Cubo 3D"], [18, "Cinema 3D"], [2, "Texto Impacto"],
                 [16, "Oficina 3D com sua marca"], [22, "Legenda em destaque"], [14, "Máquina 3D"], [19, "Cena realista com IA"],
                 [5, "Gráfico Subindo"], [15, "Personagem animado"], [24, "Calculadora animada"], [1, "Neon Noturno"],
                 [20, "Suspense"], [17, "Pixel Art"], [25, "Funil animado"], [6, "Moeda 3D"],
                 [23, "Infográfico de canal"], [26, "Cards neon"], [10, "Retrô 8-bit"], [27, "Balão 3D"],
                 [3, "Tela de App"], [28, "Lousa verde"], [4, "Números"], [7, "Mapa Animado"],
                 [8, "Quadro Branco"], [9, "Recorte de Papel"], [11, "Antes e Depois"], [12, "Logo em Movimento"]];
  var nomes = estilos.map(function (e) { return e[1]; });
  var trilho = document.getElementById("ef-trilho");
  if (trilho) {
    var html = "";
    for (var volta = 0; volta < 2; volta++) {
      nomes.forEach(function (n, i) {
        var num = estilos[i][0];
        var arq = "assets/img/editflow/estilo-" + (num < 10 ? "0" : "") + num;
        var midia = semMov
          ? '<img src="' + arq + '.webp" alt="" width="300" height="534" loading="lazy">'
          : '<video src="' + arq + '.mp4" poster="' + arq + '.webp" muted loop playsinline autoplay preload="none" aria-hidden="true"></video>';
        html += '<figure class="ef-estilo"' + (volta ? ' aria-hidden="true"' : "") + ">" + midia + "<figcaption>" + n + "</figcaption></figure>";
      });
    }
    trilho.innerHTML = html;
    // cada vídeo só carrega e toca quando está visível na tela (são 28 estilos: economiza bateria e dados)
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          var v = e.target;
          if (e.isIntersecting) { v.preload = "auto"; var p = v.play(); if (p && p.catch) p.catch(function () {}); } else v.pause();
        });
      }, { rootMargin: "0px" });
      trilho.querySelectorAll("video").forEach(function (v) { v.autoplay = false; v.removeAttribute("autoplay"); io.observe(v); });
    }
  }

  // 4. Chat: as mensagens aparecem uma a uma quando a seção entra na tela
  var chat = document.getElementById("ef-chat");
  if (chat && !semMov && "IntersectionObserver" in window) {
    chat.classList.add("ef-anima");
    var msgs = chat.querySelectorAll(".ef-msg");
    new IntersectionObserver(function (es, obs) {
      if (!es[0].isIntersecting) return;
      obs.disconnect();
      msgs.forEach(function (m, i) { setTimeout(function () { m.classList.add("ef-vis"); }, 300 + i * 850); });
    }, { threshold: .4 }).observe(chat);
  }

  // 5. Botão fixo: aparece depois do topo e some na seção da oferta
  var fixo = document.getElementById("ef-fixo"), oferta = document.getElementById("oferta"), hero = document.querySelector(".ef-hero");
  if (fixo && oferta && hero) {
    var atualizar = function () {
      var y = window.scrollY, h = hero.offsetTop + hero.offsetHeight - 200;
      var r = oferta.getBoundingClientRect();
      var naOferta = r.top < window.innerHeight && r.bottom > 0;
      fixo.classList.toggle("ef-mostra", y > h && !naOferta);
    };
    window.addEventListener("scroll", atualizar, { passive: true });
    atualizar();
  }
})();

/* Demo "Veja funcionando": (1) chat instalando o zip e mandando a gravação; (2) editor com trilhas Bruto/Pronto */
(function () {
  "use strict";
  var semMov = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var naTela = function (el, cb) {
    if (!("IntersectionObserver" in window)) { cb(true); return; }
    new IntersectionObserver(function (es) { cb(es[0].isIntersecting); }, { threshold: .35 }).observe(el);
  };
  var svgArq = '<svg viewBox="0 0 24 24"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M11 9h1M11 12h1M11 15h1"/></svg>';

  // ── 1. Chat ──
  var ia = document.getElementById("ef-ia");
  if (ia) {
    var caixa = ia.querySelector(".ef-ia__msgs"), passo = ia.querySelector(".ef-ia__passo"), campo = ia.querySelector(".ef-ia__campo"),
        digita = ia.querySelector(".ef-ia__digita"), enviar = ia.querySelector(".ef-ia__enviar"), btPausa = ia.querySelector('[data-acao="pausa"]');
    var rodada = 0, pausado = false, visivel = false, rodando = false;
    var esperar = function (ms, r) {
      return new Promise(function (ok, nao) {
        var resta = ms, ult = Date.now();
        (function tique() {
          if (r !== rodada) { nao("parou"); return; }
          var agora = Date.now();
          if (!pausado && visivel) resta -= agora - ult;
          ult = agora;
          if (resta <= 0) ok(); else setTimeout(tique, 50);
        })();
      });
    };
    var msg = function (html, cls) {
      var d = document.createElement("div");
      d.className = "ef-ia__m" + (cls ? " " + cls : "");
      d.innerHTML = html;
      caixa.appendChild(d);
      while (caixa.children.length > 6) caixa.removeChild(caixa.firstChild);
      return d;
    };
    var ia_diz = function (texto, r, cls) {
      var p = msg("<i></i><i></i><i></i>", "ef-ia__pontos");
      return esperar(950, r).then(function () { p.remove(); msg(texto, cls); return esperar(650, r); });
    };
    var passosLista = document.querySelectorAll("#ef-conv-passos li");
    var setPasso = function (n, t) {
      passo.innerHTML = "<b>Passo " + n + " de 3</b> · " + t;
      passosLista.forEach(function (li) { li.classList.toggle("ef-ativo", +li.dataset.passo === n); li.classList.toggle("ef-feito", +li.dataset.passo < n); });
    };
    var icPausa = '<svg viewBox="0 0 24 24"><path d="M9 6v12M15 6v12"/></svg>', icPlay = '<svg viewBox="0 0 24 24"><path d="M8 5l11 7-11 7z"/></svg>';
    var balaoVideo = function () {
      var d = msg('<video src="assets/img/editflow/chat-video.mp4" poster="assets/img/editflow/chat-video.webp" muted loop playsinline autoplay></video>' +
        '<span class="ef-ia__vt">0:00</span><button type="button" class="ef-ia__vp" aria-label="Pausar">' + icPausa + "</button>", "ef-ia__m--video");
      var v = d.querySelector("video"), bt = d.querySelector("button"), vt = d.querySelector(".ef-ia__vt");
      var q = v.play(); if (q && q.catch) q.catch(function () {});
      v.addEventListener("timeupdate", function () { var x = Math.floor(v.currentTime); vt.textContent = "0:" + (x < 10 ? "0" : "") + x; });
      bt.addEventListener("click", function () {
        if (v.paused) { v.play(); bt.innerHTML = icPausa; } else { v.pause(); bt.innerHTML = icPlay; }
      });
    };
    var FRASE = "Faz um reel sobre IA que vende. Não quero aparecer.";
    var limpa = function () { caixa.innerHTML = ""; digita.textContent = ""; campo.className = "ef-ia__campo"; digita.classList.remove("ef-cursor"); };
    var pre = function (ate) {
      msg(svgArq + "<span><b>fabrica-de-reels.zip</b><small>Arquivo zip</small></span>", "ef-ia__m--eu ef-ia__m--arq");
      msg("Recebi. Vou instalar a Fábrica de Reels aqui.");
      msg("Instalado ✅ Me diz qual vídeo você quer.");
      if (ate >= 3) { msg(FRASE, "ef-ia__m--eu"); msg("Fiz roteiro, animação, legenda e som. Ninguém aparece. Ficou assim 👇"); }
    };
    var etapa1 = function (r) {
      setPasso(1, "Solte o arquivo");
      return esperar(700, r)
        .then(function () { msg(svgArq + "<span><b>fabrica-de-reels.zip</b><small>Arquivo zip</small></span>", "ef-ia__m--eu ef-ia__m--arq"); return esperar(500, r); })
        .then(function () { return ia_diz("Recebi. Vou instalar a Fábrica de Reels aqui.", r); })
        .then(function () { return ia_diz("Instalado ✅ Me diz qual vídeo você quer.", r); });
    };
    var etapa2 = function (r) {
      setPasso(2, "Peça o vídeo");
      digita.classList.add("ef-cursor");
      var i = 0;
      var letra = function () {
        if (i >= FRASE.length) return esperar(400, r);
        digita.textContent = FRASE.slice(0, ++i);
        if (i === 1) campo.classList.add("ef-pronto-enviar");
        return esperar(36, r).then(letra);
      };
      return letra()
        .then(function () { enviar.classList.add("ef-clica"); return esperar(160, r); })
        .then(function () {
          enviar.classList.remove("ef-clica");
          msg(digita.textContent, "ef-ia__m--eu");
          digita.textContent = ""; digita.classList.remove("ef-cursor"); campo.className = "ef-ia__campo";
          return ia_diz("Fiz roteiro, animação, legenda e som. Ninguém aparece. Ficou assim 👇", r);
        });
    };
    var etapa3 = function (r) { setPasso(3, "O vídeo volta pronto"); balaoVideo(); return esperar(11500, r); };
    var roteiro = function (r, de) {
      limpa();
      if (de === 3) { pre(3); return etapa3(r); }
      if (de === 2) { pre(2); return etapa2(r).then(function () { return etapa3(r); }); }
      return etapa1(r).then(function () { return etapa2(r); }).then(function () { return etapa3(r); });
    };
    var iniciar = function (de) {
      var r = ++rodada; rodando = true;
      roteiro(r, de || 1).then(function () { if (r === rodada) iniciar(); }, function () {});
    };
    passosLista.forEach(function (li) {
      var vai = function () { setPausado(false); visivel = true; iniciar(+li.dataset.passo); };
      li.addEventListener("click", vai);
      li.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); vai(); } });
    });
    var setPausado = function (v) {
      pausado = v;
      btPausa.setAttribute("aria-label", v ? "Continuar" : "Pausar");
      btPausa.innerHTML = v ? '<svg viewBox="0 0 24 24"><path d="M8 5l11 7-11 7z"/></svg>' : '<svg viewBox="0 0 24 24"><path d="M9 6v12M15 6v12"/></svg>';
    };
    btPausa.addEventListener("click", function () { setPausado(!pausado); });
    ia.querySelector('[data-acao="repete"]').addEventListener("click", function () { setPausado(false); visivel = true; iniciar(); });
    if (semMov) {
      msg(svgArq + "<span><b>fabrica-de-reels.zip</b><small>Arquivo zip</small></span>", "ef-ia__m--eu ef-ia__m--arq");
      msg("Instalado ✅ Me diz qual vídeo você quer.");
      msg("Faz um reel sobre IA que vende. Não quero aparecer.", "ef-ia__m--eu");
      setPasso(3, "O vídeo volta pronto"); balaoVideo();
    } else {
      naTela(ia, function (v) { visivel = v; if (v && !rodando) iniciar(); });
    }
  }

  // ── 2. Editor Bruto / Pronto ──
  var ed = document.getElementById("ef-ed");
  if (!ed) return;
  var SEGS = [
    { d: 2.2, ok: true, leg: "Três sites de IA", chip: "3 sites" },
    { d: 1.2, tipo: "pausa", motivo: "pausa" },
    { d: 3.0, motivo: "tomada repetida" },
    { d: 0.8, tipo: "pausa", motivo: "pausa" },
    { d: 3.8, ok: true, leg: "que parecem ilegais", chip: "parecem ilegais" },
    { d: 1.4, motivo: "“éé”" },
    { d: 4.4, ok: true, leg: "o primeiro cria vídeos", chip: "cria vídeos" },
    { d: 1.2, tipo: "pausa", motivo: "pausa" },
    { d: 3.0, ok: true, leg: "e o link tá na bio", chip: "link na bio" }
  ];
  var TOT = { bruto: 0, pronto: 0 };
  SEGS.forEach(function (s) { TOT.bruto += s.d; if (s.ok) TOT.pronto += s.d; });
  var fv = ed.querySelector(".ef-ed__faixa--video"), ff = ed.querySelector(".ef-ed__faixa--fala"), fl = ed.querySelector(".ef-ed__faixa--leg");
  var semente = 7, aleat = function () { semente = (semente * 9301 + 49297) % 233280; return semente / 233280; };
  SEGS.forEach(function (s) {
    var cls = "ef-ed__seg" + (s.ok ? "" : " ef-ed__seg--fora"), g = "flex-grow:" + s.d + ";flex-basis:0";
    fv.insertAdjacentHTML("beforeend", '<div class="' + cls + '" style="' + g + '"></div>');
    var fala = "";
    if (s.tipo === "pausa") fala = '<span class="ef-ed__pausa"></span>';
    else for (var b = 0, n = Math.round(s.d * 6); b < n; b++) fala += '<span class="ef-ed__barra" style="height:' + Math.round(18 + aleat() * 72) + '%"></span>';
    ff.insertAdjacentHTML("beforeend", '<div class="' + cls + '" style="' + g + '">' + fala + "</div>");
    fl.insertAdjacentHTML("beforeend", '<div class="' + cls + '" style="' + g + '">' + (s.ok ? '<span class="ef-ed__chip">' + s.chip + "</span>" : "") + "</div>");
  });
  var segsV = fv.children, cabeca = ed.querySelector(".ef-ed__cabeca"), motivo = ed.querySelector(".ef-ed__motivo"), total = ed.querySelector(".ef-ed__total"),
      tempo = ed.querySelector(".ef-ed__tempo"), tit = ed.querySelector(".ef-ed__tit"), rot = ed.querySelector(".ef-ed__rot"), leg = ed.querySelector(".ef-ed__leg"),
      btPlay = ed.querySelector(".ef-ed__play"), botoes = ed.querySelectorAll(".ef-ed__modo button");
  var modo = "bruto", t = 0, tocando = !semMov, visEd = false, ult = 0;
  var mmss = function (x) { x = Math.floor(x); return "0:" + (x < 10 ? "0" : "") + x; };
  var setModo = function (m) {
    modo = m; t = 0;
    ed.classList.toggle("ef-modo-pronto", m === "pronto");
    botoes.forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.modo === m)); });
    tit.textContent = m === "pronto" ? "Assim a Fábrica de Reels entrega." : "Assim a gravação chegou.";
    rot.textContent = m === "pronto" ? "Pronta para postar" : "Gravação bruta";
    total.textContent = mmss(Math.round(TOT[m]));
  };
  var setTocando = function (v) {
    tocando = v;
    btPlay.setAttribute("aria-label", v ? "Pausar" : "Tocar");
    btPlay.innerHTML = v ? '<svg viewBox="0 0 24 24"><path d="M9 6v12M15 6v12"/></svg>' : '<svg viewBox="0 0 24 24"><path d="M8 5l11 7-11 7z"/></svg>';
  };
  var desenhar = function () {
    // acha o trecho atual (no modo pronto, só os trechos que ficaram)
    var acc = 0, idx = 0, frac = 0;
    for (var i = 0; i < SEGS.length; i++) {
      if (modo === "pronto" && !SEGS[i].ok) continue;
      if (t < acc + SEGS[i].d || i === SEGS.length - 1) { idx = i; frac = Math.min(1, (t - acc) / SEGS[i].d); break; }
      acc += SEGS[i].d;
    }
    var seg = segsV[idx];
    cabeca.style.transform = "translateX(" + (fv.offsetLeft + seg.offsetLeft + frac * seg.offsetWidth) + "px)";
    tempo.textContent = mmss(t);
    var s = SEGS[idx];
    if (modo === "bruto") { motivo.textContent = s.ok ? "" : s.motivo; motivo.style.color = ""; }
    else { motivo.textContent = "✂ 4 cortes automáticos"; motivo.style.color = "#c4b5fd"; }
    if (s.ok) {
      var pal = s.leg.split(" "), k = Math.min(pal.length - 1, Math.floor(frac * pal.length));
      leg.innerHTML = pal.map(function (p, j) { return j === k ? "<b>" + p + "</b>" : p; }).join(" ");
      leg.classList.add("ef-tem");
    } else leg.classList.remove("ef-tem");
  };
  var quadro = function (agora) {
    var dt = ult ? Math.min(.1, (agora - ult) / 1000) : 0; ult = agora;
    if (tocando && visEd) {
      t += dt;
      if (t >= TOT[modo]) setModo(modo === "bruto" ? "pronto" : "bruto");
    }
    desenhar();
    requestAnimationFrame(quadro);
  };
  btPlay.addEventListener("click", function () { setTocando(!tocando); });
  ed.querySelector(".ef-ed__repete").addEventListener("click", function () { setModo(modo); setTocando(true); });
  botoes.forEach(function (b) { b.addEventListener("click", function () { setModo(b.dataset.modo); setTocando(true); }); });
  setModo("bruto"); setTocando(!semMov);
  naTela(ed, function (v) { visEd = v; });
  requestAnimationFrame(quadro);
})();

/* Linha do tempo da VSL com Bruto/Pronto.
   Pronto: a VSL de verdade tocando, com quadros, onda da fala e legenda sincronizados.
   Bruto: a gravação que chegou (só a voz, com pausas e tomadas repetidas, sem vídeo); os trechos vermelhos
   encolhem até sumir quando volta para Pronto. Arrastar a linha do tempo navega nos dois modos. */
(function () {
  "use strict";
  var tl = document.getElementById("ef-tl"), vid = document.getElementById("ef-vsl");
  if (!tl || !vid || !window.fetch) return;
  var caixaVsl = vid.parentNode, capa = document.getElementById("ef-vsl-bruto"), aud = document.getElementById("ef-bruto-audio"), som = document.getElementById("ef-som");
  var janela = tl.querySelector(".ef-tl__janela"), rolo = tl.querySelector(".ef-tl__rolo"),
      fv = tl.querySelector(".ef-tl__faixa--video"), ff = tl.querySelector(".ef-tl__faixa--fala"), fl = tl.querySelector(".ef-tl__faixa--leg"),
      motivo = tl.querySelector(".ef-tl__motivo"), total = tl.querySelector(".ef-tl__total"), tempo = tl.querySelector(".ef-tl__tempo"),
      tit = tl.querySelector(".ef-tl__tit"), rot = tl.querySelector(".ef-tl__rot"), play = tl.querySelector(".ef-tl__play"), botoes = tl.querySelectorAll(".ef-tl__modo button");
  var mmss = function (x) { x = Math.max(0, Math.floor(x)); return Math.floor(x / 60) + ":" + (x % 60 < 10 ? "0" : "") + (x % 60); };
  var tocar = function (m) { var q = m.play(); if (q && q.catch) q.catch(function () {}); };
  var icPausa = '<svg viewBox="0 0 24 24"><path d="M9 6v12M15 6v12"/></svg>', icPlay = '<svg viewBox="0 0 24 24"><path d="M8 5l11 7-11 7z"/></svg>';

  fetch("assets/img/editflow/vsl-trilhas.json?v=3").then(function (r) { return r.json(); }).then(function (D) {
    var PX = parseFloat(getComputedStyle(tl).getPropertyValue("--px")) || 62;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    // trechos: tempo no bruto (rs..re) e, quando ficam, tempo no vídeo final (s..e)
    var rs = 0, segs = D.bruto.map(function (b) {
      var d = b.t === "ok" ? b.e - b.s : b.d, sg = { t: b.t, s: b.s, e: b.e, d: d, rs: rs, re: rs + d };
      rs += d; return sg;
    });
    // legenda em blocos de até 3 palavras
    var chips = [], grupo = [];
    var fecha = function () { if (grupo.length) { chips.push({ t: grupo.map(function (p) { return p[0]; }).join(" ").replace(/[.,]$/, ""), s: grupo[0][1], e: grupo[grupo.length - 1][2] }); grupo = []; } };
    D.palavras.forEach(function (p) {
      if (grupo.length && (p[1] - grupo[grupo.length - 1][2] > 0.35 || grupo.length === 3)) fecha();
      grupo.push(p); if (/[.!?,]$/.test(p[0])) fecha();
    });
    fecha();
    var onda = function (cv, a, b, cor) {
      var W = (b - a) * PX, H = 40; cv.width = Math.max(1, Math.round(W * dpr)); cv.height = H * dpr; cv.style.width = W + "px";
      var g = cv.getContext("2d"); g.scale(dpr, dpr); g.fillStyle = cor;
      var passo = PX / 20, i0 = Math.floor(a * 20), i1 = Math.ceil(b * 20);
      for (var i = i0; i < i1 && i < D.onda.length; i++) {
        var h = Math.max(2, (+D.onda[i] / 9) * (H - 6));
        g.fillRect((i - i0) * passo, (H - h) / 2, Math.max(1, passo - 1.2), h);
      }
    };
    segs.forEach(function (sg) {
      var fora = sg.t !== "ok", w = sg.d * PX, cls = "ef-tl__seg" + (fora ? " ef-tl__seg--fora" : "");
      ["v", "f", "l"].forEach(function (k) {
        var el = document.createElement("div"); el.className = cls; el.style.width = w + "px"; el.style.setProperty("--w", w + "px");
        if (k === "v") {
          if (sg.t !== "pausa") { el.style.backgroundImage = "url(assets/img/editflow/vsl-quadros.webp?v=3)"; el.style.backgroundSize = (D.n * PX) + "px auto"; el.style.backgroundPosition = (-sg.s * PX) + "px 50%"; }
          fv.appendChild(el); sg.ev = el;
        } else if (k === "f") {
          if (sg.t === "pausa") el.innerHTML = '<span class="ef-tl__pausa"></span>';
          else { var cv = document.createElement("canvas"); onda(cv, sg.s, sg.e, fora ? "#ef4444" : "#d4d4d8"); el.appendChild(cv); }
          ff.appendChild(el);
        } else {
          if (!fora) chips.forEach(function (c) {
            if (c.s >= sg.s - 0.01 && c.s < sg.e) {
              var ch = document.createElement("span"); ch.className = "ef-tl__chip"; ch.textContent = c.t;
              ch.style.left = ((c.s - sg.s) * PX + 1) + "px"; ch.style.width = Math.max(14, (Math.min(c.e, sg.e) - c.s) * PX - 3) + "px";
              el.appendChild(ch); c.el = ch;
            }
          });
          fl.appendChild(el);
        }
      });
    });
    var nCortes = segs.filter(function (s) { return s.t !== "ok"; }).length;
    var modo = "pronto", tr = 0, tocandoB = false, ult = 0, atual = null, arrasto = null;
    var achaSeg = function (t, bruto) {
      for (var i = 0; i < segs.length; i++) {
        var sg = segs[i];
        if (bruto) { if (t < sg.re || i === segs.length - 1) return { sg: sg, f: Math.min(1, Math.max(0, (t - sg.rs) / sg.d)) }; }
        else if (sg.t === "ok" && (t < sg.e || i === segs.length - 1)) return { sg: sg, f: Math.min(1, Math.max(0, (t - sg.s) / sg.d)) };
      }
    };
    var finalParaBruto = function (t) { var a = achaSeg(t, false); return a.sg.rs + a.f * a.sg.d; };
    var brutoParaFinal = function (t) {
      var a = achaSeg(t, true), sg = a.sg;
      if (sg.t === "ok") return sg.s + a.f * sg.d;
      for (var i = segs.indexOf(sg) + 1; i < segs.length; i++) if (segs[i].t === "ok") return segs[i].s;
      return 0;
    };
    var setIcone = function (tocando) { play.innerHTML = tocando ? icPausa : icPlay; play.setAttribute("aria-label", tocando ? "Pausar" : "Tocar"); };
    var desenhar = function (t) {
      var bruto = modo === "bruto", a = achaSeg(t, bruto), el = a.sg.ev;
      var x = el.offsetLeft + a.f * el.offsetWidth;
      rolo.style.transform = "translateX(" + (janela.clientWidth / 2 - x) + "px)";
      tempo.textContent = mmss(t);
      if (bruto) {
        motivo.textContent = a.sg.t === "pausa" ? "pausa de " + String(a.sg.d).replace(".", ",") + " s" : a.sg.t === "tomada" ? "tomada repetida" : "";
        motivo.className = "ef-tl__motivo";
      } else { motivo.textContent = "✂ " + nCortes + " cortes · " + mmss(D.durBruto) + " → " + mmss(D.dur); motivo.className = "ef-tl__motivo ef-ok"; }
      var c = null;
      if (!bruto) for (var j = 0; j < chips.length; j++) if (t >= chips[j].s && t <= chips[j].e + 0.15) { c = chips[j]; break; }
      if (c !== atual) { if (atual && atual.el) atual.el.classList.remove("ef-agora"); if (c && c.el) c.el.classList.add("ef-agora"); atual = c; }
    };
    var setModo = function (m, tempoNovo) {
      var antes = modo; modo = m;
      tl.classList.toggle("ef-modo-bruto", m === "bruto");
      botoes.forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.modo === m)); });
      tit.textContent = m === "bruto" ? "Assim a gravação chegou." : "Assim a Fábrica de Reels entregou.";
      rot.textContent = m === "bruto" ? "Gravação bruta · só a voz" : "Pronto para postar";
      total.textContent = mmss(m === "bruto" ? D.durBruto : D.dur);
      if (m === "bruto") {
        tr = tempoNovo != null ? tempoNovo : (antes === "pronto" ? finalParaBruto(vid.currentTime || 0) : tr);
        vid.pause(); capa.hidden = false; caixaVsl.classList.add("ef-vsl--bruto"); if (som) som.style.visibility = "hidden";
        tocandoB = true; setIcone(true);
        if (!vid.muted) { aud.currentTime = tr; tocar(aud); }
      } else {
        aud.pause(); capa.hidden = true; caixaVsl.classList.remove("ef-vsl--bruto"); if (som) som.style.visibility = "";
        vid.currentTime = tempoNovo != null ? tempoNovo : (antes === "bruto" ? brutoParaFinal(tr) : vid.currentTime);
        tocar(vid); setIcone(true);
      }
    };
    vid.addEventListener("play", function () { if (modo === "pronto") setIcone(true); });
    vid.addEventListener("pause", function () { if (modo === "pronto") setIcone(false); });
    botoes.forEach(function (b) { b.addEventListener("click", function () { if (b.dataset.modo !== modo) setModo(b.dataset.modo); }); });
    tl.querySelector(".ef-tl__repete").addEventListener("click", function () { setModo(modo, 0); });
    play.addEventListener("click", function () {
      if (modo === "pronto") { if (vid.paused) tocar(vid); else vid.pause(); return; }
      tocandoB = !tocandoB; setIcone(tocandoB);
      if (!vid.muted) { if (tocandoB) { aud.currentTime = tr; tocar(aud); } else aud.pause(); }
    });
    (function quadro(agora) {
      var dt = ult ? Math.min(.1, (agora - ult) / 1000) : 0; ult = agora;
      if (modo === "bruto" && !arrasto) {
        if (tocandoB) { if (!aud.paused) tr = aud.currentTime; else tr += dt; }
        if (tr >= D.durBruto) { setModo("pronto", 0); }
      }
      if (!arrasto) desenhar(modo === "bruto" ? tr : (vid.currentTime || 0));
      requestAnimationFrame(quadro);
    })(0);
    // arrastar para navegar
    janela.addEventListener("pointerdown", function (e) {
      arrasto = { x: e.clientX, t: modo === "bruto" ? tr : (vid.currentTime || 0), tocava: modo === "bruto" ? tocandoB : !vid.paused, moveu: false };
      janela.setPointerCapture(e.pointerId); janela.classList.add("ef-arrastando");
    });
    janela.addEventListener("pointermove", function (e) {
      if (!arrasto) return;
      var dx = e.clientX - arrasto.x;
      if (Math.abs(dx) > 3 && !arrasto.moveu) { arrasto.moveu = true; if (modo === "pronto") vid.pause(); else { aud.pause(); } }
      if (!arrasto.moveu) return;
      var lim = modo === "bruto" ? D.durBruto : D.dur, t = Math.max(0, Math.min(lim - 0.05, arrasto.t - dx / PX));
      arrasto.alvo = t; desenhar(t);
      if (modo === "pronto") { if (vid.fastSeek) vid.fastSeek(t); else vid.currentTime = t; } else tr = t;
    });
    var solta = function (e) {
      if (!arrasto) return;
      var a = arrasto; arrasto = null; janela.classList.remove("ef-arrastando");
      var lim = modo === "bruto" ? D.durBruto : D.dur, t = a.alvo;
      if (!a.moveu) { var r = janela.getBoundingClientRect(); t = Math.max(0, Math.min(lim - 0.05, a.t + (e.clientX - (r.left + r.width / 2)) / PX)); }
      if (modo === "pronto") { vid.currentTime = t; if (a.tocava) tocar(vid); }
      else { tr = t; if (a.tocava && !vid.muted) { aud.currentTime = t; tocar(aud); } }
    };
    janela.addEventListener("pointerup", solta); janela.addEventListener("pointercancel", solta);
  }).catch(function () { tl.hidden = true; });
})();

/* Carrossel dos estilos interativo: anda sozinho devagar, para quando a pessoa mexe, aceita arrastar (mouse e dedo),
   setas para passar um a um, loop infinito e o estilo do centro fica em destaque. */
(function () {
  "use strict";
  var box = document.getElementById("ef-carrossel"), trilho = document.getElementById("ef-trilho");
  if (!box || !trilho) return;
  var semMov = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var cards = trilho.querySelectorAll(".ef-estilo");
  if (!cards.length) return;
  var VEL = 28, parado = 0, arrasto = null, ult = 0, pos = 0, emTela = false;
  var metade = function () { return trilho.scrollWidth / 2; };
  var normaliza = function () {
    var m = metade();
    if (box.scrollLeft >= m) box.scrollLeft -= m;
    else if (box.scrollLeft <= 0) box.scrollLeft += m;
    pos = box.scrollLeft;
  };
  // posições dos cards guardadas (ler offsetLeft a cada quadro força o navegador a recalcular o layout e trava)
  var centros = [], atual = null, ultFoco = 0;
  var mede = function () {
    centros = [];
    cards.forEach(function (el) { centros.push(el.offsetLeft + el.offsetWidth / 2); });
  };
  var foco = function (forca) {
    var t = Date.now();
    if (!forca && t - ultFoco < 120) return;
    ultFoco = t;
    var c = box.scrollLeft + box.clientWidth / 2, melhor = 0, dist = 1e9;
    for (var i = 0; i < centros.length; i++) {
      var d = Math.abs(centros[i] - c);
      if (d < dist) { dist = d; melhor = i; }
    }
    if (cards[melhor] !== atual) {
      if (atual) atual.classList.remove("ef-foco");
      atual = cards[melhor]; atual.classList.add("ef-foco");
    }
  };
  mede();
  window.addEventListener("resize", function () { mede(); });
  window.addEventListener("load", function () { if (!parado && !emTela && typeof inicio === "function") inicio(); else { mede(); foco(true); } });
  var pausa = function (ms) { parado = Date.now() + (ms || 2500); };
  // começa com o primeiro (melhor) estilo no centro: quem rola a página já vê os melhores primeiro
  var inicio = function () {
    mede();
    var n = cards.length / 2;
    box.scrollLeft = pos = Math.max(0, (centros[n] || metade() * 0.5) - box.clientWidth / 2);
    foco(true);
  };
  requestAnimationFrame(inicio);
  var temTransf = false;
  (function quadro(agora) {
    var dt = ult ? Math.min(.1, (agora - ult) / 1000) : 0; ult = agora;
    if (!semMov && emTela && !arrasto && Date.now() > parado) {
      // anda em pixels fracionados: o scroll só aceita inteiros (dá soluço), então a parte fracionária vai num translate
      var m = metade();
      pos += VEL * dt;
      if (pos >= m) pos -= m;
      var inteiro = Math.floor(pos);
      box.scrollLeft = inteiro;
      trilho.style.transform = "translate3d(" + (inteiro - pos) + "px,0,0)";
      temTransf = true;
    } else {
      if (temTransf) { trilho.style.transform = ""; temTransf = false; }
      pos = box.scrollLeft;
    }
    foco();
    requestAnimationFrame(quadro);
  })(0);
  if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { emTela = es[0].isIntersecting; }).observe(box);
  else emTela = true;
  box.addEventListener("scroll", function () { if (!arrasto && Date.now() < parado) normaliza(); }, { passive: true });
  box.addEventListener("touchstart", function () { pausa(3000); }, { passive: true });
  box.addEventListener("touchmove", function () { pausa(3000); }, { passive: true });
  box.addEventListener("wheel", function () { pausa(3000); }, { passive: true });
  box.addEventListener("mouseenter", function () { pausa(1e9); });
  box.addEventListener("mouseleave", function () { pausa(800); });
  // arrastar com o mouse (no celular o dedo já rola nativamente)
  box.addEventListener("pointerdown", function (e) {
    if (e.pointerType !== "mouse") return;
    arrasto = { x: e.clientX, s: box.scrollLeft, moveu: false };
    box.setPointerCapture(e.pointerId);
  });
  box.addEventListener("pointermove", function (e) {
    if (!arrasto) return;
    var dx = e.clientX - arrasto.x;
    if (Math.abs(dx) > 4) { arrasto.moveu = true; box.classList.add("ef-arrastando"); }
    box.scrollLeft = arrasto.s - dx; normaliza(); arrasto.s = box.scrollLeft + dx;
  });
  var solta = function () { if (!arrasto) return; arrasto = null; box.classList.remove("ef-arrastando"); pausa(2500); };
  box.addEventListener("pointerup", solta); box.addEventListener("pointercancel", solta);
  // setas: passa um estilo por vez
  document.querySelectorAll(".ef-seta").forEach(function (b) {
    b.addEventListener("click", function () {
      pausa(4000);
      var passo = cards[0].offsetWidth + 14;
      normaliza();
      box.scrollBy({ left: +b.dataset.dir * passo, behavior: "smooth" });
    });
  });
})();

/* "O que você recebe": clicar num item troca o ícone do chip; anda sozinho até a pessoa clicar */
(function () {
  "use strict";
  var rec = document.getElementById("ef-rec");
  if (!rec) return;
  var itens = rec.querySelectorAll(".ef-rec__item"), sel = 1, mexeu = false, vis = false;
  var escolhe = function (n) {
    sel = n; rec.setAttribute("data-sel", n);
    itens.forEach(function (b) { b.setAttribute("aria-selected", String(+b.dataset.item === n)); });
  };
  itens.forEach(function (b) { b.addEventListener("click", function () { mexeu = true; escolhe(+b.dataset.item); }); });
  escolhe(1);
  if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { vis = es[0].isIntersecting; }, { threshold: .3 }).observe(rec);
  setInterval(function () { if (!mexeu && vis) escolhe(sel % itens.length + 1); }, 3200);
})();

/* Oferta: alterna à vista / parcelado */
(function () {
  "use strict";
  var bts = document.querySelectorAll(".ef-of__modo button"), precos = document.querySelectorAll(".ef-of__preco");
  bts.forEach(function (b) {
    b.addEventListener("click", function () {
      bts.forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
      precos.forEach(function (p) { p.hidden = p.dataset.mostra !== b.dataset.pag; });
    });
  });

  // Clipes da VSL 3: carregam e tocam só quando aparecem na tela
  var clipes = document.querySelectorAll(".ef-clipe__v");
  if (clipes.length) {
    var reduz = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var olho = "IntersectionObserver" in window ? new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        var v = e.target;
        if (e.isIntersecting) {
          if (!v.src) v.src = v.getAttribute("data-src");
          if (!reduz) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
        } else if (!v.paused) v.pause();
      });
    }, { rootMargin: "200px 0px" }) : null;
    clipes.forEach(function (v) { if (olho) olho.observe(v); else v.src = v.getAttribute("data-src"); });
  }
})();
