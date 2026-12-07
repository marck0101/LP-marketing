// Desempenho (Lighthouse celular, 06/12/2026): trava regressões baratas de evitar.
// Lê o dist/ (o `npm test` roda o build antes dos testes de unidade).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const raiz = new URL('../../', import.meta.url);
const ler = (p) => readFileSync(new URL(p, raiz), 'utf8');

for (const arquivo of ['index.html', 'privacidade.html']) {
  const html = ler('dist/' + arquivo);

  test(`dist/${arquivo}: fontes servidas daqui, com preload (sem Google Fonts, que o CSP bloqueia)`, () => {
    assert.doesNotMatch(html, /fonts\.(googleapis|gstatic)\.com/);
    assert.match(html, /<link rel="stylesheet" href="\/css\/fonts\.css">/);
    const preloads = [...html.matchAll(/<link rel="preload" href="(\/fonts\/[^"]+\.woff2)" as="font" type="font\/woff2" crossorigin>/g)];
    assert.ok(preloads.length >= 1, 'falta preload da fonte principal');
    for (const [, href] of preloads) assert.ok(existsSync(new URL('dist' + href, raiz)), `${href} não existe no dist/`);
  });

  test(`dist/${arquivo}: toda <img> tem width e height (sem salto de layout)`, () => {
    for (const [tag] of html.matchAll(/<img\b[^>]*>/g)) {
      assert.match(tag, /\swidth="\d+"/, tag);
      assert.match(tag, /\sheight="\d+"/, tag);
    }
  });
}

test('css/fonts.css: toda @font-face usa font-display: swap', () => {
  const css = ler('css/fonts.css');
  const faces = css.match(/@font-face\s*{[^}]*}/g) || [];
  assert.ok(faces.length > 0);
  for (const f of faces) assert.match(f, /font-display:\s*swap/, f);
});
