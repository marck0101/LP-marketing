// P-20: prova, conversão, medição, SEO e cabeçalhos. (Testes antigos continuam em lp.spec.js.)
const { test, expect } = require('@playwright/test');
const fs = require('node:fs');

const POST = 'https://blog.marck0101.com.br/blog/de-dev-a-gestor-de-trafego-como-o-codigo-virou-minha-maior-vantagem-no-marketing';

// Nada externo: bloqueia tudo que nao e a propria LP (o GTM so carrega apos aceite, entao nem seria pedido).
async function prepare(page) {
  await page.route(/^(?!http:\/\/127\.0\.0\.1)/, (r) => r.fulfill({ status: 200, contentType: 'text/html', body: 'ok' }));
}

test.describe('prova, conversão, medição e SEO', () => {
  // Secao Resultados oculta em 15/12/2026 (decisao do Marcos) ate haver um caso proprio aprovado.
  // Para religar: content/lp.json > resultados.ativo = true (HTML em scripts/parciais/resultados.html).
  test('Resultados oculta: sem a seção, sem card e sem link que leve a ela', async ({ page }) => {
    await prepare(page);
    await page.goto('/');
    await expect(page.locator('#resultados')).toHaveCount(0);
    await expect(page.locator('.res-card')).toHaveCount(0);
    await expect(page.locator('a[href="#resultados"]')).toHaveCount(0);
    await expect(page.locator('.nav')).not.toContainText('Resultados');
    const html = fs.readFileSync('dist/index.html', 'utf8');
    expect(html).not.toMatch(/id="resultados"|#resultados|O que já medi/);
  });

  test('sem ROAS nem "35x" sem fonte confirmada, sem valores em R$ do cliente; sem 18x, fidelidade ou certificação', async ({ page }) => {
    await prepare(page);
    await page.goto('/');
    const texto = (await page.locator('main').innerText()).replace(/ /g, ' ');
    expect(texto).not.toMatch(/35\s?x/i);
    expect(texto).not.toMatch(/ROAS/i);
    expect(texto).not.toMatch(/CPA médio|3,70/);
    expect(texto).not.toMatch(/18x|sem fidelidade|certificad|depoimento/i);
    const html = fs.readFileSync('dist/index.html', 'utf8');
    expect(html).not.toMatch(/35\s?x/i);
    expect(html).not.toMatch(/ROAS/i);
  });

  test('depoimentos, prazo e noindex desligados por padrão; entrega do 1º mês visível', async ({ page }) => {
    await prepare(page);
    await page.goto('/');
    await expect(page.locator('#depoimentos')).toHaveCount(0);
    await expect(page.locator('.prova strong')).toHaveCount(0);
    await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
    await expect(page.locator('#primeiro-mes')).toBeVisible();
  });

  test('2º caminho: pré-diagnóstico pelo blog com ref=lp e evento pre_diagnostico_cta', async ({ page }) => {
    await prepare(page);
    await page.goto('/');
    await page.getByRole('button', { name: 'Recusar' }).click();
    const l = page.locator('a[data-pre-blog="final"]');
    expect(await l.getAttribute('href')).toBe('https://blog.marck0101.com.br/pre-diagnostico?ref=lp');
    await l.click();
    const e = await page.evaluate(() => window.dataLayer.filter((x) => x && x.event));
    expect(e).toContainEqual({ event: 'pre_diagnostico_cta', link_location: 'final', channel: 'blog_form', page_type: 'lp_trafego', ref: 'lp' });
  });

  test('variante ?v= desligada mantém o padrão; ligada em memória troca H1 e subtítulo', async ({ page }) => {
    await prepare(page);
    await page.goto('/?v=google');
    const padrao = await page.locator('#hero-h1').innerText();
    expect(padrao).toContain('Anúncio que você consegue medir');
    await page.evaluate(() => {
      window.LP_CONFIG.variantes.ativas = true;
      window.LP_CONFIG.variantes.google.aprovada = true;
      window.LPVariantes.aplicarNaPagina();
    });
    expect(await page.locator('#hero-h1').innerText()).not.toBe(padrao);
    expect(await page.locator('#hero-h1 em').count()).toBe(1);
  });

  test('section_view e faq_open entram no dataLayer', async ({ page }) => {
    await prepare(page);
    await page.goto('/');
    await page.getByRole('button', { name: 'Recusar' }).click();
    await page.evaluate(() => document.getElementById('oferta').scrollIntoView());
    await expect.poll(() => page.evaluate(() => window.dataLayer.some((x) => x && x.event === 'section_view' && x.section_id === 'oferta'))).toBe(true);
    await page.locator('#faq summary').first().scrollIntoViewIfNeeded();
    await page.locator('#faq summary').first().click();
    await expect.poll(() => page.evaluate(() => window.dataLayer.some((x) => x && x.event === 'faq_open'))).toBe(true);
  });

  test('todo CTA de WhatsApp tem cta_id e plano no whatsapp_click', async ({ page }) => {
    await prepare(page);
    await page.goto('/');
    await page.getByRole('button', { name: 'Recusar' }).click();
    const chaves = await page.locator('a[data-wa]').evaluateAll((els) => els.map((e) => e.getAttribute('data-wa')));
    for (const k of chaves) {
      await page.evaluate((key) => {
        const a = document.querySelector(`a[data-wa="${key}"]`);
        a.addEventListener('click', (ev) => ev.preventDefault(), { once: true });
        a.click();
      }, k);
    }
    const e = await page.evaluate(() => window.dataLayer.filter((x) => x && x.event === 'whatsapp_click'));
    expect(e).toHaveLength(chaves.length);
    for (const x of e) {
      expect(x.cta_id).toMatch(/^lp-(hero|oferta-0[1-4]|final|flutuante|rodape)$/);
      expect(x.plano).toBeTruthy();
      expect(x.ref).toMatch(/^lp-/);
    }
  });

  test('mobile: banner aberto não cobre o 1º CTA e o botão flutuante some sobre os CTAs', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'só no projeto mobile');
    await prepare(page);
    await page.goto('/');
    const banner = await page.locator('#cookies').boundingBox();
    const box = await page.locator('a[data-wa="hero"]').boundingBox();
    expect(box.y + box.height).toBeLessThanOrEqual(banner.y);
    await page.getByRole('button', { name: 'Recusar' }).click();
    for (const k of ['hero', 'pre-diagnostico', 'gestao']) {
      await page.evaluate((key) => document.querySelector(`a[data-wa="${key}"]`).scrollIntoView({ block: 'center' }), k);
      await expect(page.locator('#wa-flutuante')).toBeHidden();
    }
  });
});

test.describe('cabeçalhos de segurança e fontes', () => {
  const toml = fs.readFileSync('netlify.toml', 'utf8');
  test('HSTS, nosniff, Referrer-Policy, COOP e CSP com os domínios de medição', () => {
    for (const h of ['Strict-Transport-Security', 'X-Content-Type-Options = "nosniff"', 'Referrer-Policy', 'Cross-Origin-Opener-Policy = "same-origin"']) expect(toml).toContain(h);
    const csp = toml.match(/Content-Security-Policy = "([^"]+)"/)[1];
    for (const d of ['googletagmanager.com', 'google-analytics.com', 'clarity.ms', 'connect.facebook.net', 'googleadservices.com', 'doubleclick.net']) expect(csp).toContain(d);
    expect(csp).toContain("font-src 'self'");
    expect(csp).not.toContain('fonts.googleapis.com');
    expect(csp).not.toContain('unsafe-inline');
    const pp = toml.match(/Permissions-Policy = "([^"]+)"/)[1];
    expect(pp).not.toContain('interest-cohort');
  });
  test('fontes servidas do próprio domínio com font-display: swap', async ({ request }) => {
    const css = await (await request.get('/css/fonts.css')).text();
    expect(css).toContain('font-display: swap');
    expect(css).not.toMatch(/https?:\/\//);
    expect((await request.get('/fonts/fraunces-600.woff2')).status()).toBe(200);
  });
  // T4 (25/12/2026): /pre-diagnostico no blog só tem WhatsApp e e-mail. Não prometa formulário
  // até ele existir; quando existir, troque o texto e este teste juntos.
  test('link para o pré-diagnóstico do blog não promete formulário', async ({ page }) => {
    await prepare(page);
    await page.goto('/');
    await expect(page.locator('main')).not.toContainText(/formulário do blog/i);
    const final = page.locator('a[data-pre-blog="final"]');
    await expect(final).toHaveText('Pedir por e-mail, pelo blog');
    await expect(final).toHaveAttribute('href', 'https://blog.marck0101.com.br/pre-diagnostico?ref=lp');
  });
});
