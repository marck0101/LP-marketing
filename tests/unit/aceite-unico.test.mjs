// Aceite unico (node --test): js/consent.js com a flag desligada (como sai hoje) e ligada (CONSENT_SHARED=1),
// rodado num window simulado, e os marcadores do build. Mesmos casos do blog, do catalogo e do site principal.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { consentJs, marcadores, ligadoPeloAmbiente, TEXTO_LOCAL } from '../../scripts/aceite-unico.mjs';

const fonte = readFileSync(new URL('../../js/consent.js', import.meta.url), 'utf8');
// Objetos criados dentro do vm vêm de outro realm: compara a cópia em JSON
const plano = (o) => JSON.parse(JSON.stringify(o));
const hoje = () => new Date().toISOString().slice(0, 10);

function abrir({ ligado = false, cookie = '', legacy, host = 'lp.marck0101.com.br', search = '' } = {}) {
  const store = {};
  if (legacy) store['marck0101:lp:consent:v1'] = legacy;
  const sets = [];
  const jar = new Map();
  for (const par of cookie.split(';').filter(Boolean)) {
    const i = par.indexOf('=');
    jar.set(par.slice(0, i).trim(), par.slice(i + 1).trim());
  }
  const scripts = [];
  const document = {
    get cookie() { return [...jar].map(([k, v]) => `${k}=${v}`).join('; '); },
    set cookie(raw) { sets.push(raw); const p = raw.split(';')[0]; const i = p.indexOf('='); jar.set(p.slice(0, i), p.slice(i + 1)); },
    createElement: () => ({}),
    head: { appendChild: (s) => scripts.push(s.src) }
  };
  const window = {
    location: { hostname: host, protocol: 'https:', search },
    dataLayer: undefined
  };
  const ctx = {
    window, document, URLSearchParams, Date, JSON, String, isNaN, encodeURIComponent,
    localStorage: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } }
  };
  vm.createContext(ctx);
  vm.runInContext(consentJs(fonte, ligado), ctx);
  const consent = () => window.dataLayer.map((a) => Array.from(a)).filter((a) => a[0] === 'consent');
  const gtm = () => scripts.some((u) => /gtm\.js\?id=GTM-MNHZG36Q/.test(u));
  return { window, sets, jar, store, consent, gtm };
}

test('flag: so CONSENT_SHARED=1 liga', () => {
  assert.equal(ligadoPeloAmbiente({}), false);
  assert.equal(ligadoPeloAmbiente({ CONSENT_SHARED: '0' }), false);
  assert.equal(ligadoPeloAmbiente({ CONSENT_SHARED: '1' }), true);
  assert.throws(() => consentJs('sem flag', true));
});

test('desligado: igual a hoje (localStorage da LP; cookie novo ignorado; nenhum cookie gravado)', () => {
  let r = abrir({ legacy: JSON.stringify({ analytics: true, at: Date.now() }) });
  assert.equal(r.gtm(), true);
  r = abrir({ cookie: `m0101_consent=v1|${hoje()}|a1d0` });
  assert.equal(r.window.readConsent(), null);
  assert.equal(r.gtm(), false);
  r.window.saveConsent(true);
  assert.deepEqual(r.sets, []);
  assert.equal(JSON.parse(r.store['marck0101:lp:consent:v1']).analytics, true);
  const m = marcadores(false);
  assert.equal(m['{{COOKIES_TEXTO}}'], TEXTO_LOCAL);
  assert.equal(m['{{COOKIES_ACEITAR_CLASSE}}'], 'btn btn-acao');
  assert.equal(m['{{PRIVACIDADE_ACEITE_UNICO}}'], '');
});

test('ligado, sem cookie: sem resposta e nada carrega', () => {
  const r = abrir({ ligado: true });
  assert.equal(r.window.readConsent(), null);
  assert.equal(r.gtm(), false);
});

test('ligado: aceitar grava m0101_consent no dominio certo; mede so analise', () => {
  const r = abrir({ ligado: true });
  r.window.saveConsent(true);
  r.window.applyConsent(true);
  assert.deepEqual(r.sets, [`m0101_consent=v1|${hoje()}|a1d0; Path=/; Max-Age=15552000; SameSite=Lax; Domain=.marck0101.com.br; Secure`]);
  assert.equal(r.store['marck0101:lp:consent:v1'], undefined);
  assert.equal(r.gtm(), true);
  assert.deepEqual(plano(r.consent().at(-1)[2]), { analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
});

test('ligado: recusar (ou revogar) grava a0d0 e nao mede', () => {
  const r = abrir({ ligado: true });
  r.window.saveConsent(false);
  r.window.applyConsent(false);
  assert.equal(r.jar.get('m0101_consent'), `v1|${hoje()}|a0d0`);
  assert.equal(r.window.readConsent().analytics, false);
  assert.equal(r.gtm(), false);
});

test('ligado: cookie com analise=sim vindo de outro site mede ao abrir', () => {
  const r = abrir({ ligado: true, cookie: `_ga=GA1.1.1.2; m0101_consent=v1|${hoje()}|a1d0` });
  assert.equal(r.gtm(), true);
});

test('ligado: a chave antiga sozinha nao vira aceite', () => {
  const r = abrir({ ligado: true, legacy: JSON.stringify({ analytics: true, at: Date.now() }) });
  assert.equal(r.window.readConsent(), null);
  assert.equal(r.gtm(), false);
});

test('ligado: ?notrack=1 vence o aceite', () => {
  const r = abrir({ ligado: true, cookie: `m0101_consent=v1|${hoje()}|a1d0`, search: '?notrack=1' });
  assert.equal(r.gtm(), false);
});

test('ligado: banner com o texto comum e Recusar/Aceitar com a mesma classe; politica com a secao', () => {
  const m = marcadores(true);
  assert.match(m['{{COOKIES_TEXTO}}'], /A escolha vale para os quatro endereços/);
  assert.match(m['{{COOKIES_TEXTO}}'], /sem anúncios/);
  assert.equal(m['{{COOKIES_ACEITAR_CLASSE}}'], 'btn');
  assert.match(m['{{PRIVACIDADE_ACEITE_UNICO}}'], /id="aceite-unico"/);
});

test('bloco ES5: mesmos casos do formato v1', () => {
  const api = abrir({ ligado: true }).window.m0101Consent;
  const NOW = new Date('2026-12-25T15:00:00Z');
  assert.deepEqual(plano(api.parse('v1|2026-12-25|a1d0', NOW)), { analytics: true, ads: false, date: '2026-12-25' });
  assert.deepEqual(plano(api.parse('v1|2026-12-25|a1', NOW)), { analytics: true, ads: false, date: '2026-12-25' });
  for (const raw of ['', 'v2|2026-12-25|a1d0', 'v1|2026-12-25|', 'v1|2026-13-40|a1d0', 'v1|2027-01-10|a1d0', 'v1|2026-06-20|a1d0', 'all', 'v1|2026-12-25|a1x']) {
    assert.equal(api.parse(raw, NOW), null, raw);
  }
  assert.equal(api.read('m0101_consent=v1|2026-12-20|a1d0; m0101_consent=v1|2026-12-20|a0d0', NOW).analytics, false);
  assert.equal(api.read('m0101_consent=v1|2026-12-01|a1d0; m0101_consent=v1|2026-12-20|a0d0', NOW).analytics, false);
  for (const h of ['marck0101.com.br', 'www.marck0101.com.br', 'blog.marck0101.com.br', 'servicos.marck0101.com.br']) assert.match(api.attrs(h, 'https:'), /; Domain=\.marck0101\.com\.br/);
  for (const h of ['localhost', 'x--lp.netlify.app', 'marck0101.com.br.evil.com', 'evilmarck0101.com.br']) assert.doesNotMatch(api.attrs(h, 'https:'), /Domain=/);
  assert.doesNotMatch(api.attrs('localhost', 'http:'), /Secure/);
});
