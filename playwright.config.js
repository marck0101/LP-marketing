// @ts-check
const { defineConfig, devices } = require('@playwright/test');

module.exports = defineConfig({
  testDir: './tests',
  outputDir: './test-results',
  reporter: [['list']],
  use: {
    baseURL: 'http://127.0.0.1:4173',
    // O GTM só carrega no domínio de produção (js/consent.js). Para testar o caminho "mede",
    // o domínio real aponta para o servidor local só dentro do Chromium dos testes.
    // servicos.marck0101.com.br: segundo host do mesmo domínio, para o teste do aceite único (tests/aceite-unico.spec.js).
    launchOptions: { args: ['--host-resolver-rules=MAP lp.marck0101.com.br 127.0.0.1, MAP servicos.marck0101.com.br 127.0.0.1'] }
  },
  webServer: [
    {
      command: 'npx serve -l 4173 dist',
      url: 'http://127.0.0.1:4173',
      reuseExistingServer: true,
      timeout: 60000
    },
    {
      // Build de teste com o aceite único ligado (npm run build:unico); o publicado é só o dist/
      command: 'npx serve -l 4174 dist-unico',
      url: 'http://127.0.0.1:4174',
      reuseExistingServer: true,
      timeout: 60000
    }
  ],
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } }
  ]
});
