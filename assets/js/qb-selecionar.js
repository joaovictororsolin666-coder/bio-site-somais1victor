/* ==========================================================================
   Selecionar um elemento na prévia: descobre qual campo do quiz gerou o que foi tocado.
   O quiz.js não marca os elementos, então a ligação é feita pelo texto ou pela imagem.
   ========================================================================== */
(function () {
  "use strict";

  var QB = (window.QB = window.QB || {});
  var S = (QB.S = {});
  var NIVEIS = 5;

  function norma(s) {
    return String(s).replace(/<[^>]*>/g, "").replace(/\*\*|\[\[|\]\]|==/g, "").replace(/&quot;/g, '"').replace(/&amp;/g, "&")
      .normalize("NFKC").toLowerCase().replace(/\s+/g, "");
  }

  // Todos os textos, números e imagens de uma tela, com o caminho de cada um
  S.folhas = function (obj, caminho, saida) {
    saida = saida || [];
    Object.keys(obj || {}).forEach(function (k) {
      if (!Array.isArray(obj) && QB.F.oculto(obj, k)) return;
      var v = obj[k], c = caminho + "." + k;
      if (v && typeof v === "object") return S.folhas(v, c, saida);
      if (typeof v === "string" && v || typeof v === "number") saida.push({ caminho: c, valor: v, dono: obj });
    });
    return saida;
  };

  // Entre textos iguais (ex.: o mesmo emoji), fica o que tem os "irmãos" mais perto do elemento tocado
  function desempatar(lista, el) {
    if (lista.length < 2) return lista[0];
    function distancia(f) {
      var irmaos = Object.keys(f.dono).map(function (k) { return f.dono[k]; })
        .filter(function (v) { return typeof v === "string" && v !== f.valor && norma(v).length > 3; }).map(norma);
      for (var n = el, i = 0; n && i < 7; n = n.parentElement, i++) {
        var t = norma(n.textContent);
        if (irmaos.some(function (s) { return t.indexOf(s) > -1; })) return i;
      }
      return 99;
    }
    return lista.slice().sort(function (a, b) { return distancia(a) - distancia(b); })[0];
  }

  function subindo(el) {
    var saida = [];
    for (var n = el; n && n.tagName !== "BODY" && saida.length < NIVEIS; n = n.parentElement) saida.push(n);
    return saida;
  }

  function imagem(el, folhas) {
    var img = el.tagName === "IMG" ? el : !el.textContent.trim() && el.querySelectorAll("img").length === 1 ? el.querySelector("img") : null;
    if (!img) return null;
    var src = img.getAttribute("src") || "";
    return desempatar(folhas.filter(function (f) {
      return typeof f.valor === "string" && (f.valor === src || f.valor.length > 8 && src.slice(-f.valor.length) === f.valor);
    }), el);
  }

  function igual(texto, f) {
    if (typeof f.valor === "number") return texto === String(f.valor) || texto === f.valor + "%";
    var v = norma(f.valor);
    if (!v) return false;
    if (v === texto) return true;
    if (v.indexOf("{") < 0 || v.replace(/\{\w+\}/g, "").length < 4) return false;
    // textos com {meta}, {preco}... são comparados como molde
    var molde = v.split(/\{\w+\}/).map(function (p) { return p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }).join(".*?");
    return new RegExp("^" + molde + "$").test(texto);
  }

  // exato = true: só o texto inteiro; false: aceita um pedaço
  S.achar = function (el, folhas, exato) {
    while (el.parentElement && /^(SPAN|STRONG|B|EM|S|MARK|BR)$/.test(el.tagName) && (el.className === "hl" || !el.className)) el = el.parentElement;
    var foto = imagem(el, folhas);
    if (foto) return foto;
    var nos = subindo(el);
    for (var i = 0; i < nos.length; i++) {
      var t = norma(nos[i].textContent);
      if (!t) continue;
      var achados;
      if (exato) achados = folhas.filter(function (f) { return igual(t, f); });
      else {
        var textos = folhas.filter(function (f) { return typeof f.valor === "string" && norma(f.valor).length > 3; });
        // o elemento é um pedaço do campo (menor campo primeiro)...
        achados = t.length > 2 ? textos.filter(function (f) { return norma(f.valor).indexOf(t) > -1; })
          .sort(function (a, b) { return norma(a.valor).length - norma(b.valor).length; }) : [];
        // ...ou o elemento junta vários campos (maior campo primeiro)
        if (!achados.length) achados = textos.filter(function (f) { return t.indexOf(norma(f.valor)) > -1; })
          .sort(function (a, b) { return norma(b.valor).length - norma(a.valor).length; });
        // textos repetidos continuam na lista, para o desempate escolher o certo
        achados = achados.filter(function (f) { return norma(f.valor) === norma(achados[0].valor); });
      }
      if (achados.length) return desempatar(achados, nos[i]);
    }
    return null;
  };

  // "precoVista", "precoDe" ou "parcelas" quando o elemento mostra o preço do quiz
  S.preco = function (el, valores) {
    var t = norma(el.textContent);
    if (!t || t.length > 40) return "";
    return ["parcelas", "precoDe", "precoVista"].filter(function (k) {
      var n = norma(valores[k] || "").replace(/^r\$/, "");
      return n && t.indexOf(n) > -1;
    })[0] || "";
  };
})();
