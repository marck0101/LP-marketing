/*
 * Variantes de H1/subtitulo por anuncio (?v=google|meta|whatsapp ou utm_campaign).
 * Funcao pura: sem DOM. O padrao SEMPRE e o fallback (variante desligada, inexistente, nula ou nao aprovada).
 * Textos e a chave "ativas" ficam em content/lp.json (injetado em js/config.js pelo build).
 */
(function (root) {
  'use strict';

  function chaveDaUrl(search) {
    var p = new URLSearchParams(search || '');
    var v = (p.get('v') || '').toLowerCase().trim();
    if (v) return v;
    var c = (p.get('utm_campaign') || '').toLowerCase();
    var partes = c.split(/[^a-z0-9]+/);
    var achadas = ['google', 'meta', 'whatsapp'].filter(function (k) { return partes.indexOf(k) !== -1; });
    return achadas.length === 1 ? achadas[0] : '';
  }

  // Retorna { chave, h1, sub } da variante a aplicar, ou null (= deixar o texto padrao).
  function resolverVariante(search, variantes) {
    if (!variantes || variantes.ativas !== true) return null;
    var chave = chaveDaUrl(search);
    if (!chave || chave === 'padrao' || !Object.prototype.hasOwnProperty.call(variantes, chave)) return null;
    var v = variantes[chave];
    if (!v || v.aprovada !== true || !v.h1 || !v.sub) return null;
    return { chave: chave, h1: v.h1, sub: v.sub };
  }

  // "texto *destaque* texto" -> nos do DOM (sem innerHTML)
  function aplicarH1(el, texto) {
    while (el.firstChild) el.removeChild(el.firstChild);
    texto.split('*').forEach(function (parte, i) {
      if (!parte) return;
      if (i % 2) { var em = document.createElement('em'); em.textContent = parte; el.appendChild(em); }
      else el.appendChild(document.createTextNode(parte));
    });
  }

  function aplicarNaPagina() {
    var cfg = root.LP_CONFIG && root.LP_CONFIG.variantes;
    var r = resolverVariante(root.location.search, cfg);
    if (!r) return null;
    var h1 = document.getElementById('hero-h1'), sub = document.getElementById('hero-sub');
    if (!h1 || !sub) return null;
    aplicarH1(h1, r.h1);
    sub.textContent = r.sub;
    return r.chave;
  }

  var api = { chaveDaUrl: chaveDaUrl, resolverVariante: resolverVariante, aplicarNaPagina: aplicarNaPagina };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.LPVariantes = api;
})(typeof window !== 'undefined' ? window : globalThis);
