import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const raiz = new URL('../../', import.meta.url);
const ler = (p) => readFileSync(new URL(p, raiz), 'utf8');
const wa = JSON.parse(ler('content/whatsapp.json'));

test('whatsapp.json tem o número correto (fonte única)', () => {
  assert.equal(wa.numero, '5555996337049');
  assert.equal(wa.exibicao, '(55) 99633-7049');
});

for (const arquivo of ['index.html', 'privacidade.html']) {
  test(`dist/${arquivo} usa o número correto e nenhum resquício do antigo`, () => {
    const html = ler('dist/' + arquivo);
    assert.ok(html.includes('wa.me/5555996337049'), 'sem wa.me/5555996337049');
    assert.ok(html.includes('(55) 99633-7049'), 'sem a exibição correta');
    assert.ok(!html.includes('963370494'), 'número antigo presente');
    assert.ok(!html.includes('96337-0494'), 'exibição antiga presente');
  });
}
