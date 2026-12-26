/*
 * Consentimento + carregamento do GTM. Carrega SINCRONO no <head>, antes de qualquer outro script.
 * Ordem: dataLayer/gtag -> Consent Mode v2 NEGADO -> funcao que carrega o GTM (so apos aceite).
 * Sem aceite: nenhuma requisicao ao Google/Microsoft.
 */
// TODO: trocar pelo contêiner padrão quando o dono decidir (ver plano-de-medicao.md)
var GTM_ID = 'GTM-MNHZG36Q';

var CONSENT_KEY = 'marck0101:lp:consent:v1';

// Medicao so no dominio de producao (lista exata). Previa da Netlify (deploy-preview-N--*.netlify.app),
// *.netlify.app e localhost nao carregam o GTM, nem com aceite.
var PROD_HOSTS = ['lp.marck0101.com.br'];

// Navegador do autor (mesmo recurso do blog): abrir qualquer pagina com ?notrack=1 marca este navegador
// e ele deixa de carregar o GTM e de empurrar eventos, de forma persistente; ?notrack=0 desfaz.
var OPTOUT_KEY = 'analytics-optout';
var CONSENT_TTL_MS = 182 * 24 * 60 * 60 * 1000; // 6 meses

window.dataLayer = window.dataLayer || [];
function gtag() { window.dataLayer.push(arguments); }
gtag('consent', 'default', {
  ad_storage: 'denied',
  ad_user_data: 'denied',
  ad_personalization: 'denied',
  analytics_storage: 'denied',
  wait_for_update: 500
});

window.isAuthorBrowser = function () {
  try {
    var param = new URLSearchParams(window.location.search).get('notrack');
    if (param === '1') localStorage.setItem(OPTOUT_KEY, '1');
    else if (param === '0') localStorage.removeItem(OPTOUT_KEY);
    return localStorage.getItem(OPTOUT_KEY) === '1';
  } catch (e) {
    return false;
  }
};
window.isProdHost = function () { return PROD_HOSTS.indexOf(window.location.hostname) !== -1; };
// Lido uma vez por pagina (o ?notrack e aplicado aqui, no <head>)
var AUTHOR = window.isAuthorBrowser();
// Medir ou nao: dominio de producao e fora do navegador do autor. O consentimento continua decidindo depois.
window.measurementAllowed = function () { return window.isProdHost() && !AUTHOR; };
window.isAuthorBrowserMarked = function () { return AUTHOR; };

window.loadGtm = function () {
  if (window.__gtmLoaded || !GTM_ID || !window.measurementAllowed()) return;
  window.__gtmLoaded = true;
  window.dataLayer.push({ 'gtm.start': new Date().getTime(), event: 'gtm.js' });
  var s = document.createElement('script');
  s.async = true;
  s.src = 'https://www.googletagmanager.com/gtm.js?id=' + encodeURIComponent(GTM_ID);
  document.head.appendChild(s);
};

window.readConsent = function () {
  try {
    var c = JSON.parse(localStorage.getItem(CONSENT_KEY) || 'null');
    if (c && typeof c.analytics === 'boolean' && typeof c.at === 'number' && Date.now() - c.at <= CONSENT_TTL_MS) return c;
  } catch (e) {}
  return null;
};

window.applyConsent = function (analytics) {
  gtag('consent', 'update', {
    analytics_storage: analytics ? 'granted' : 'denied',
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied'
  });
  window.dataLayer.push({
    event: 'cookie_consent_update',
    analytics_storage: analytics ? 'granted' : 'denied',
    ad_storage: 'denied'
  });
  if (analytics) window.loadGtm();
};

window.saveConsent = function (analytics) {
  try { localStorage.setItem(CONSENT_KEY, JSON.stringify({ analytics: analytics, at: Date.now() })); } catch (e) {}
};

(function () {
  var c = window.readConsent();
  if (c) window.applyConsent(c.analytics);
})();
