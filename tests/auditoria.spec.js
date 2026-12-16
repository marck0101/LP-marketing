// Oferta "Auditoria de tracking": conteúdo, preços antigos, WhatsApp e medição com consentimento.
const { test, expect } = require('@playwright/test');
const wa = require('../content/whatsapp.json');

async function prepare(page) {
  await page.route(/^(?!http:\/\/127\.0\.0\.1)/, (r) => r.fulfill({ status: 200, contentType: 'text/html', body: 'ok' }));
}
// Evita abrir a aba do WhatsApp: o clique só dispara o handler da LP.
const clicar = (page) => page.evaluate(() => {
  const a = document.querySelector('a[data-wa="auditoria"]');
  a.addEventListener('click', (e) => e.preventDefault(), { once: true });
  a.click();
});
const eventos = (page) => page.evaluate(() => window.dataLayer.filter((x) => x && x.event));

test.describe('oferta Auditoria de tracking', () => {
  test('mostra preço, prazo, escopo, o que não inclui e o crédito', async ({ page }) => {
    await prepare(page);
    await page.goto('/');
    const c = page.locator('#auditoria');
    await expect(c.locator('h3')).toHaveText('Auditoria de tracking');
    await expect(c.locator('.preco')).toContainText('R$ 590');
    await expect(c.locator('.preco')).toContainText('5 dias úteis depois dos acessos');
    await expect(c).toContainText('1 site, 1 contêiner GTM, 1 propriedade GA4 e até 2 plataformas de anúncio');
    for (const t of ['GTM e GA4', 'Meta Pixel e API de Conversões', 'Conversões do Google Ads', 'Consentimento e UTMs', 'O caminho até o WhatsApp', 'PDF com resumo, achados e plano de 30 dias', 'Conversa de 30 minutos']) {
      await expect(c).toContainText(t);
    }
    await expect(c).toContainText('Não inclui');
    for (const t of ['Corrigir as falhas', 'Criar painel', 'Gerir campanhas']) await expect(c).toContainText(t);
    await expect(c.locator('.aud-credito')).toContainText('implantação em até 30 dias');
    await expect(c.locator('.aud-credito')).toContainText('vira crédito');
  });

  test('preços antigos seguem intactos e o JSON-LD traz a auditoria com R$ 590', async ({ page }) => {
    await prepare(page);
    await page.goto('/');
    const txt = (await page.locator('.escada').innerText()).replace(/\s+/g, ' ');
    for (const p of ['R$ 4.200', 'R$ 1.250', 'R$ 2.000', 'R$ 3.500']) expect(txt).toContain(p);
    const lds = await page.locator('script[type="application/ld+json"]').evaluateAll((s) => s.map((x) => JSON.parse(x.textContent)));
    const svc = lds.flatMap((l) => l['@graph'] || []).find((n) => n['@type'] === 'Service');
    const o = svc.hasOfferCatalog.itemListElement.find((i) => i.itemOffered.name === 'Auditoria de tracking');
    expect(o.priceSpecification).toMatchObject({ priceCurrency: 'BRL', price: 590 });
    const ant = svc.hasOfferCatalog.itemListElement.filter((i) => i.itemOffered.name !== 'Auditoria de tracking' && i.itemOffered.name !== 'Pré-diagnóstico gratuito').map((i) => i.priceSpecification.minPrice);
    expect(ant).toEqual([4200, 1250, 3500]);
    const llms = await (await page.request.get('/llms.txt')).text();
    expect(llms).toContain('Auditoria de tracking (R$ 590');
  });

  test('link do WhatsApp cita a auditoria, com número e ref certos', async ({ page }) => {
    await prepare(page);
    await page.goto('/');
    const href = await page.locator('a[data-wa="auditoria"]').getAttribute('href');
    const u = new URL(href);
    expect(u.pathname).toBe('/' + wa.numero);
    expect(u.searchParams.get('text')).toBe('Olá! Vim pela página de tráfego pago (ref: lp-auditoria). Quero saber mais sobre a Auditoria de tracking.');
  });

  test('nenhum evento antes do consentimento nem após recusar', async ({ page }) => {
    await prepare(page);
    await page.goto('/');
    await clicar(page); // banner ainda aberto
    expect((await eventos(page)).filter((e) => e.offer_id || e.ref === 'lp-auditoria')).toEqual([]);
    await page.getByRole('button', { name: 'Recusar' }).click();
    await clicar(page);
    expect((await eventos(page)).filter((e) => e.offer_id || e.ref === 'lp-auditoria')).toEqual([]);
  });

  test('após o aceite, whatsapp_click leva offer_id=auditoria-tracking', async ({ page }) => {
    await prepare(page);
    await page.goto('/');
    await page.getByRole('button', { name: 'Aceitar' }).click();
    await clicar(page);
    expect(await eventos(page)).toContainEqual({ event: 'whatsapp_click', link_location: 'auditoria', page_type: 'lp_trafego', ref: 'lp-auditoria', cta_id: 'lp-oferta-05', plano: 'auditoria-tracking', offer_id: 'auditoria-tracking' });
  });
});
