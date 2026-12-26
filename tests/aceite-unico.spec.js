// @ts-check
// Aceite unico entre dois enderecos de verdade: build de teste com CONSENT_SHARED=1 (dist-unico/, npm run
// build:unico), servido na porta 4174 e aberto como lp.marck0101.com.br e servicos.marck0101.com.br (os dois
// apontam para 127.0.0.1 so dentro do Chromium dos testes). Prova que o cookie em .marck0101.com.br gravado
// num host vale no outro, e que revogar num vale no outro. O GTM e interceptado: nada sai.
const { test, expect } = require('@playwright/test');
const { existsSync } = require('node:fs');
const { join } = require('node:path');

const LP = 'http://lp.marck0101.com.br:4174/';
const OUTRO = 'http://servicos.marck0101.com.br:4174/';

test.skip(!existsSync(join(__dirname, '..', 'dist-unico', 'index.html')), 'rode npm run build:unico antes');

async function espiar(page) {
  const gtm = [];
  await page.route('**/www.googletagmanager.com/**', (route) => {
    gtm.push(route.request().url());
    return route.fulfill({ contentType: 'text/javascript', body: '/* gtm falso */' });
  });
  return gtm;
}

test('aceitar na LP vale no outro endereço; revogar no outro vale na LP', async ({ page, context }) => {
  let gtm = await espiar(page);
  await page.goto(LP);
  const banner = page.locator('#cookies');
  await expect(banner).toBeVisible();
  await expect(banner).toContainText('A escolha vale para os quatro endereços');
  // Recusar e Aceitar com o mesmo peso visual
  expect(await page.locator('#cookies-recusar').getAttribute('class')).toBe(await page.locator('#cookies-aceitar').getAttribute('class'));
  expect(gtm).toEqual([]);

  await page.locator('#cookies-aceitar').click();
  await expect(banner).toBeHidden();
  await expect.poll(() => gtm.length).toBeGreaterThan(0);
  const [cookie] = (await context.cookies()).filter((c) => c.name === 'm0101_consent');
  expect(cookie.domain).toBe('.marck0101.com.br');
  expect(cookie.path).toBe('/');
  expect(cookie.sameSite).toBe('Lax');
  expect(cookie.value).toMatch(/^v1\|\d{4}-\d{2}-\d{2}\|a1d0$/);
  expect(cookie.expires * 1000 - Date.now()).toBeGreaterThan(179 * 864e5);
  // A chave antiga da LP não é usada
  expect(await page.evaluate(() => localStorage.getItem('marck0101:lp:consent:v1'))).toBeNull();

  // Outro host do mesmo domínio: o banner não volta (o aceite veio no cookie)
  await page.goto(OUTRO);
  await expect(page.locator('#cookies')).toBeHidden();
  expect(await page.evaluate(() => window.readConsent())).toMatchObject({ analytics: true });

  // Revogar no outro host
  await page.getByRole('button', { name: 'Preferências de cookies' }).click();
  await page.locator('#cookies-recusar').click();
  expect((await context.cookies()).find((c) => c.name === 'm0101_consent').value).toMatch(/\|a0d0$/);

  // De volta à LP: sem banner, sem GTM
  const page2 = await context.newPage();
  gtm = await espiar(page2);
  await page2.goto(LP);
  await expect(page2.locator('#cookies')).toBeHidden();
  await page2.waitForTimeout(300);
  expect(gtm).toEqual([]);
  const dl = await page2.evaluate(() => window.dataLayer.filter((x) => x && x.event === 'cookie_consent_update'));
  expect(dl).toEqual([{ event: 'cookie_consent_update', analytics_storage: 'denied', ad_storage: 'denied' }]);
});

test('aceite antigo só no localStorage da LP não vira aceite único', async ({ page }) => {
  await page.goto(LP);
  await page.evaluate(() => localStorage.setItem('marck0101:lp:consent:v1', JSON.stringify({ analytics: true, at: Date.now() })));
  const gtm = await espiar(page);
  await page.reload();
  await expect(page.locator('#cookies')).toBeVisible();
  await page.waitForTimeout(300);
  expect(gtm).toEqual([]);
});

test('a política mostra a seção do aceite único', async ({ page }) => {
  await page.goto(LP + 'privacidade');
  await expect(page.locator('#aceite-unico')).toHaveText('Aceite único nos quatro endereços');
});
