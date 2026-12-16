/* Interacoes da LP: banner de cookies, links de WhatsApp (campanha) e eventos do dataLayer. */
(function () {
  'use strict';

  // URL do catalogo (dominio final desde 27/11/2026).
  // Os links com data-catalogo no HTML tem o mesmo valor como fallback sem JS (ver README).
  var CATALOG_URL = 'https://servicos.marck0101.com.br';
  var PAGE_TYPE = 'lp_trafego';

  function push(obj) { (window.dataLayer = window.dataLayer || []).push(obj); }

  // ---- Catalogo: reaponta links a partir da constante
  document.querySelectorAll('a[data-catalogo]').forEach(function (a) {
    a.setAttribute('href', CATALOG_URL + (a.getAttribute('data-catalogo') || ''));
  });

  // ---- WhatsApp: anexa a campanha (utm_campaign) e emite whatsapp_click
  var params = new URLSearchParams(window.location.search);
  var campaign = params.get('utm_campaign');
  if (campaign) campaign = campaign.replace(/[^\w.\- ]/g, '').slice(0, 60) || null;

  // ---- Variante de mensagem por anuncio (?v=...): so troca H1/subtitulo; padrao e o fallback
  var variante = window.LPVariantes ? window.LPVariantes.aplicarNaPagina() : null;

  // cta_id e plano de cada CTA de WhatsApp (medicao de campanha)
  var CTAS = {
    'hero': ['lp-hero', 'geral'],
    'pre-diagnostico': ['lp-oferta-01', 'pre-diagnostico'],
    'diagnostico': ['lp-oferta-02', 'diagnostico'],
    'implantacao': ['lp-oferta-03', 'implantacao'],
    'gestao': ['lp-oferta-04', 'gestao'],
    'auditoria': ['lp-oferta-05', 'auditoria-tracking'],
    'cta-final': ['lp-final', 'pre-diagnostico'],
    'flutuante': ['lp-flutuante', 'geral'],
    'rodape': ['lp-rodape', 'geral']
  };

  // Ofertas com identificador proprio no whatsapp_click (parametro offer_id)
  var OFERTAS = { 'auditoria': 'auditoria-tracking' };

  document.querySelectorAll('a[data-wa]').forEach(function (a) {
    if (campaign) {
      var url = new URL(a.href);
      var text = url.searchParams.get('text') || '';
      url.searchParams.set('text', text + ' (campanha: ' + campaign + ')');
      a.href = url.toString();
    }
    a.addEventListener('click', function () {
      var key = a.getAttribute('data-wa');
      var ev = {
        event: 'whatsapp_click',
        link_location: key.replace(/-/g, '_'),
        page_type: PAGE_TYPE,
        ref: 'lp-' + key,
        cta_id: (CTAS[key] || ['lp-' + key])[0],
        plano: (CTAS[key] || [0, 'geral'])[1]
      };
      if (variante) ev.variante = variante;
      // Oferta com identificador (offer_id): so entra no dataLayer apos o aceite de analise (readConsent, de consent.js).
      if (OFERTAS[key]) {
        var c = window.readConsent();
        if (!(c && c.analytics === true)) return;
        ev.offer_id = OFERTAS[key];
      }
      push(ev);
      if (key === 'pre-diagnostico') {
        push({ event: 'pre_diagnostico_cta', link_location: ev.link_location, page_type: PAGE_TYPE, ref: ev.ref });
      }
    });
  });

  // ---- Pre-diagnostico pelo formulario do blog (2o caminho). O lead e concluido no blog (sem API aberta
  // para POST cruzado), entao aqui so registramos a intencao; generate_lead fica para o blog/GTM de la.
  document.querySelectorAll('a[data-pre-blog]').forEach(function (a) {
    a.addEventListener('click', function () {
      push({ event: 'pre_diagnostico_cta', link_location: a.getAttribute('data-pre-blog'), channel: 'blog_form', page_type: PAGE_TYPE, ref: 'lp' });
    });
  });

  // ---- Secoes vistas (uma vez por secao) e FAQ aberta
  if ('IntersectionObserver' in window) {
    var visto = {};
    var so = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting && !visto[e.target.id]) {
          visto[e.target.id] = true;
          push({ event: 'section_view', section_id: e.target.id, page_type: PAGE_TYPE });
          so.unobserve(e.target);
        }
      });
    }, { threshold: 0, rootMargin: '0px 0px -40% 0px' });
    ['resultados', 'oferta', 'como', 'faq', 'final'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) so.observe(el);
    });
  }
  document.querySelectorAll('#faq details').forEach(function (d) {
    d.addEventListener('toggle', function () {
      if (d.open) push({ event: 'faq_open', faq_pergunta: d.querySelector('summary').textContent.trim(), page_type: PAGE_TYPE });
    });
  });

  // ---- Catalogo/blog: select_content
  document.querySelectorAll('a[data-select]').forEach(function (a) {
    a.addEventListener('click', function () {
      push({
        event: 'select_content',
        content_type: a.getAttribute('data-select'),
        item_id: a.getAttribute('data-item'),
        link_location: a.getAttribute('data-loc')
      });
    });
  });

  // ---- Banner de cookies
  var banner = document.getElementById('cookies');
  var title = document.getElementById('cookies-titulo');
  function setBanner(open, focus) {
    banner.hidden = !open;
    document.body.toggleAttribute('data-aviso-cookies', open);
    if (open && focus) title.focus();
  }
  function choose(analytics) {
    window.saveConsent(analytics);
    window.applyConsent(analytics);
    setBanner(false);
  }
  document.getElementById('cookies-aceitar').addEventListener('click', function () { choose(true); });
  document.getElementById('cookies-recusar').addEventListener('click', function () { choose(false); });
  var reopen = document.getElementById('cookies-preferencias');
  if (reopen) reopen.addEventListener('click', function () { setBanner(true, true); });
  if (!window.readConsent()) setBanner(true, false);

  // ---- Botao flutuante some enquanto um CTA de WhatsApp da pagina esta visivel
  var fab = document.getElementById('wa-flutuante');
  var targets = document.querySelectorAll('[data-cta-whatsapp]');
  if (fab && targets.length && 'IntersectionObserver' in window) {
    var visible = new Set();
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) visible.add(e.target); else visible.delete(e.target);
      });
      fab.hidden = visible.size > 0;
    });
    targets.forEach(function (t) { io.observe(t); });
  }
})();
