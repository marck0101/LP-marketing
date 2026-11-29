// Teste de unidade da escolha de variante (node --test). O padrao e sempre o fallback.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { resolverVariante, chaveDaUrl } = createRequire(import.meta.url)('../../js/variantes.js');

const base = (extra = {}) => ({
  ativas: true,
  padrao: { h1: 'p', sub: 'ps' },
  google: { aprovada: true, h1: 'g *x*', sub: 'gs' },
  meta: { aprovada: false, h1: 'm', sub: 'ms' },
  whatsapp: null,
  ...extra
});

test('?v=google aplica a variante aprovada', () => {
  assert.deepEqual(resolverVariante('?v=google', base()), { chave: 'google', h1: 'g *x*', sub: 'gs' });
});
test('sem ?v= ou com valor desconhecido: padrao (null)', () => {
  for (const q of ['', '?v=', '?v=tiktok', '?v=padrao', '?v=__proto__', '?v=constructor']) assert.equal(resolverVariante(q, base()), null, q);
});
test('variante nao aprovada, nula ou com ativas=false: padrao', () => {
  assert.equal(resolverVariante('?v=meta', base()), null);
  assert.equal(resolverVariante('?v=whatsapp', base()), null);
  assert.equal(resolverVariante('?v=google', base({ ativas: false })), null);
  assert.equal(resolverVariante('?v=google', undefined), null);
});
test('utm_campaign com exatamente uma chave conhecida tambem escolhe a variante', () => {
  assert.equal(chaveDaUrl('?utm_campaign=lp_google-nov'), 'google');
  assert.equal(chaveDaUrl('?utm_campaign=google-meta'), '');
  assert.equal(chaveDaUrl('?v=Meta&utm_campaign=google'), 'meta');
});
