/* ==========================================================================
   Menu lateral dos painéis (/painel, /painel-quiz, /vicchat, /aplicacoes).
   Para adicionar um painel novo: uma linha em ITENS e o <script> na página dele.
   No computador fica na lateral esquerda; no celular, numa barra embaixo.
   ========================================================================== */
(function () {
  "use strict";

  var ITENS = [
    // [endereço, nome, desenho do ícone]
    ["/painel", "Funil", '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'],
    ["/painel-quiz", "Quiz", '<rect x="4" y="3" width="16" height="18" rx="3"/><path d="M8 8h8M8 12h8M8 16h4"/>'],
    ["/vicchat", "VicChat", '<path d="M21 12a8 8 0 0 1-8 8H4l2-3a8 8 0 1 1 15-5z"/><path d="M9 12h.01M13 12h.01M17 12h.01"/>'],
    ["/aplicacoes", "Aplicações", '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>']
  ];

  var css =
    ".mp{position:fixed;z-index:60;top:0;left:0;bottom:0;width:88px;display:flex;flex-direction:column;align-items:stretch;gap:6px;padding:12px 8px;overflow-y:auto;background:#0d0f12;border-right:1px solid #23272e;font-family:Manrope,system-ui,sans-serif}" +
    ".mp__marca{display:grid;place-items:center;width:42px;height:42px;margin:0 auto 10px;border-radius:13px;background:#34d98a;color:#06130c;font-size:19px;font-weight:800}" +
    ".mp a.mp__item{display:flex;flex-direction:column;align-items:center;gap:5px;padding:11px 2px 9px;border-radius:13px;color:#9aa0a8;font-size:11px;font-weight:700;line-height:1.2;text-align:center;text-decoration:none}" +
    ".mp a.mp__item:hover{background:#171a1f;color:#fff}" +
    ".mp a.mp__item.is-on{background:rgba(52,217,138,.13);color:#34d98a}" +
    ".mp svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}" +
    "body.tem-menu{padding-left:88px}" +
    "@media (max-width:900px){" +
      ".mp{top:auto;right:0;width:auto;height:calc(62px + env(safe-area-inset-bottom));flex-direction:row;gap:4px;padding:5px 6px env(safe-area-inset-bottom);border-right:0;border-top:1px solid #23272e}" +
      ".mp__marca{display:none}" +
      ".mp a.mp__item{flex:1;gap:2px;padding:6px 2px}" +
      "body.tem-menu{padding-left:0;padding-bottom:calc(62px + env(safe-area-inset-bottom))}" +
      "body.tem-menu .vc-salvar{bottom:62px}" +
    "}";

  var atual = location.pathname.replace(/\.html$/, "").replace(/\/$/, "");

  var estilo = document.createElement("style");
  estilo.textContent = css;
  document.head.appendChild(estilo);

  var nav = document.createElement("nav");
  nav.className = "mp";
  nav.setAttribute("aria-label", "Painéis");
  nav.innerHTML = '<span class="mp__marca" aria-hidden="true">V</span>' + ITENS.map(function (i) {
    var on = atual === i[0];
    return '<a class="mp__item' + (on ? " is-on" : "") + '" href="' + i[0] + '"' + (on ? ' aria-current="page"' : "") +
      '><svg viewBox="0 0 24 24" aria-hidden="true">' + i[2] + "</svg><span>" + i[1] + "</span></a>";
  }).join("");
  document.body.classList.add("tem-menu");
  document.body.appendChild(nav);
})();
