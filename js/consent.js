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

// Aceite unico dos quatro sites (cookie m0101_consent em .marck0101.com.br; formato documentado no README,
// igual no blog, no catalogo e no site principal). Desligado por padrao: o build troca a linha abaixo para
// true so com CONSENT_SHARED=1 (scripts/aceite-unico.mjs). Desligado = localStorage da LP, como sempre.
var CONSENT_SHARED = false;
// Bloco "Aceite unico" (ES5, igual ao do catalogo e do site principal): window.m0101Consent = { parse, read, attrs, write }
var m0101Consent=(function(){var N='m0101_consent',V='v1',D='.marck0101.com.br',MAX=15552000,DIA=864e5;
function ymd(d){return d.toISOString().slice(0,10);}
function parse(raw,now){if(typeof raw!=='string')return null;var p=raw.split('|');if(p.length!==3||p[0]!==V)return null;
if(!/^\d{4}-\d{2}-\d{2}$/.test(p[1]))return null;var q=Date.parse(p[1]+'T00:00:00Z');if(isNaN(q)||ymd(new Date(q))!==p[1])return null;
var idade=(now||new Date()).getTime()-q;if(idade<-DIA||idade>MAX*1000)return null;if(!/^([a-z][01])+$/.test(p[2]))return null;
var pares=p[2].match(/../g);return {analytics:pares.indexOf('a1')>-1,ads:pares.indexOf('d1')>-1,date:p[1]};}
function read(str,now){var best=null,parts=String(str==null?'':str).split(';');for(var i=0;i<parts.length;i++){var j=parts[i].indexOf('=');
if(j<0||parts[i].slice(0,j).replace(/^\s+|\s+$/g,'')!==N)continue;var c=parse(parts[i].slice(j+1).replace(/^\s+|\s+$/g,''),now);if(!c)continue;
if(!best||c.date>best.date||(c.date===best.date&&!c.analytics))best=c;}return best;}
function attrs(h,pr){h=String(h);var dom=h==='marck0101.com.br'||h.slice(-17)==='.marck0101.com.br';
return '; Path=/; Max-Age='+MAX+'; SameSite=Lax'+(dom?'; Domain='+D:'')+(pr==='https:'?'; Secure':'');}
function write(analytics,doc,loc,now){now=now||new Date();var v=V+'|'+ymd(now)+'|a'+(analytics?1:0)+'d0';
try{doc.cookie=N+'='+v+attrs(loc.hostname,loc.protocol);}catch(e){}return parse(v,now);}
return {parse:parse,read:read,attrs:attrs,write:write};})();
window.m0101Consent=m0101Consent;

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
  // Aceite unico: so o cookie novo vale (escolha de qualquer um dos quatro sites); a chave antiga nao vira aceite
  if (CONSENT_SHARED) {
    var u = window.m0101Consent.read(document.cookie);
    return u ? { analytics: u.analytics, at: Date.parse(u.date + 'T00:00:00Z') } : null;
  }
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
  // Aceite unico: vale para os quatro sites; recusar = revogar (analise = nao)
  if (CONSENT_SHARED) { window.m0101Consent.write(analytics, document, window.location); return; }
  try { localStorage.setItem(CONSENT_KEY, JSON.stringify({ analytics: analytics, at: Date.now() })); } catch (e) {}
};

(function () {
  var c = window.readConsent();
  if (c) window.applyConsent(c.analytics);
})();
