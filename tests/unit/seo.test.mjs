// Limites de SEO (varredura de 06/12/2026): o Google corta o título em ~60 caracteres e a
// description em ~160. Lê o dist/ (o `npm test` roda o build antes dos testes de unidade).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const raiz = new URL('../../', import.meta.url);

for (const arquivo of ['index.html', 'privacidade.html']) {
  test(`dist/${arquivo}: um <title> de até 60 e uma description de até 160 caracteres`, () => {
    const html = readFileSync(new URL('dist/' + arquivo, raiz), 'utf8').replace(/<svg[\s\S]*?<\/svg>/gi, '');
    const titulos = [...html.matchAll(/<title>([^<]*)<\/title>/g)].map((m) => m[1].trim());
    const descricoes = [...html.matchAll(/<meta name="description" content="([^"]*)"/g)].map((m) => m[1]);
    assert.equal(titulos.length, 1);
    assert.equal(descricoes.length, 1);
    assert.ok(titulos[0].length > 0 && titulos[0].length <= 60, `title com ${titulos[0].length}`);
    assert.ok(descricoes[0].length > 0 && descricoes[0].length <= 160, `description com ${descricoes[0].length}`);
  });
}
