# LP tráfego pago · lp.marck0101.com.br

Landing page de destino das campanhas pagas (Meta, Google, LinkedIn) de **Gestão de tráfego pago medida**,
para negócios locais. Estática (HTML + CSS + JS puro), publicada pelo Netlify a partir da `main`.
Assinatura: "O básico, bem feito e medido."

## Estrutura

- `dist/`: **gerada** por `npm run build` (não versionada). Contém só o que vai ao ar: `index.html` (montado de `scripts/index.template.html` + `content/whatsapp.json`), `css/`, `js/`, `img/`, `robots.txt`, `sitemap.xml`, `llms.txt` (resumo para IAs; editar na raiz). Edite os templates (`scripts/index.template.html`, `scripts/privacidade.template.html`, rodapé + banner em `scripts/parciais/rodape.html`), nunca `dist/`. Ao mudar a política, atualize `ATUALIZADA` em `scripts/build.mjs`.
- Netlify: `command = "npm run build"`, `publish = "dist"` (`netlify.toml`). Testes, scripts e `package.json` não ficam acessíveis pela URL.
- `scripts/build.mjs`: fonte única de links de WhatsApp (com ref), FAQ (HTML + JSON-LD) e ofertas (JSON-LD).
- `content/lp.json`: flags e decisões pendentes (noindex, depoimentos, prazo do pré-diagnóstico, variantes de H1). Tudo desligado por padrão.
- `docs/gtm/`: rascunho de tags do GTM (não publicado).
- `content/whatsapp.json`: número, prefixo e pedido de cada CTA (espelha `content/whatsapp.json` do catálogo).
- `js/consent.js`: Consent Mode v2 (tudo negado) + carga do GTM só após aceite. `js/app.js`: banner, WhatsApp, eventos.
- `netlify.toml`: cabeçalhos de segurança (HSTS sem preload, CSP, etc.) e cache.

## Rodar e testar

```bash
npm install
npx playwright install chromium   # uma vez
npm test                           # build + testes unitários + html-validate + Playwright (desktop e mobile)
npm run serve                      # http://localhost:4173
```

Os testes cobrem: nenhum pedido a GTM/GA/Clarity antes do aceite, GTM após Aceitar, Recusar mantém desligado,
links `wa.me` (número e ref), UTM, eventos do dataLayer, botão flutuante, h1 único, JSON-LD x preços, console sem erros e axe.

## Trocar o contêiner GTM

`js/consent.js`, constante `GTM_ID` (no topo). Hoje `GTM-MNHZG36Q`; ver `plano-de-medicao.md` para o contêiner padrão.
Não há `<noscript>` do GTM de propósito (carregaria sem consentimento).

## Onde e para quem mede

- Só em `lp.marck0101.com.br` (`PROD_HOSTS` em `js/consent.js`). Prévia da Netlify e localhost não carregam o GTM, nem com aceite.
- Navegador do autor: abra qualquer página com `?notrack=1` (celular também). O GTM não carrega e nenhum evento vai para o `dataLayer`, em todas as páginas, até abrir uma com `?notrack=0`. Mesma chave do blog (`analytics-optout`), mas cada domínio tem o seu localStorage: marque cada site uma vez.

## Aceite único dos quatro sites (desligado até a decisão D2)

Um aceite de cookies só para `marck0101.com.br` (e `www`), `blog.`, `servicos.` e `lp.marck0101.com.br`. **Desligado por padrão**: sem a variável, cada site guarda a escolha como antes, na própria chave do `localStorage`. Os quatro precisam ser ligados **juntos** (mesmo dia, um deploy atrás do outro), senão quem aceitou num site ligado vê o banner antigo no outro.

| Site | Variável de build (Production) | Como ligar |
|---|---|---|
| blog-front | `VITE_CONSENT_SHARED=1` | Vercel > Settings > Environment Variables, novo deploy |
| catalog0101 | `NEXT_PUBLIC_CONSENT_SHARED=1` | Vercel > Settings > Environment Variables, novo deploy |
| personal-portfolio | `REACT_APP_CONSENT_SHARED=1` | Netlify > Site configuration > Environment variables, novo deploy |
| LP-marketing | `CONSENT_SHARED=1` | Netlify > Site configuration > Environment variables, novo deploy |

Qualquer outro valor (ou nenhum) = desligado. Para desligar, apague a variável e refaça o deploy.

**Cookie** `m0101_consent`, valor `v1|AAAA-MM-DD|a1d0`:
- `v1`: versão do formato. Versão desconhecida = sem resposta (o banner volta).
- `AAAA-MM-DD`: data da escolha (UTC). Mais de 180 dias, ou data no futuro = sem resposta.
- `a1`/`a0`: análise (GA4, Clarity) sim/não. `d1`/`d0`: anúncios, reservado. Na v1 os sites gravam sempre `d0` e ignoram `d1`.
- Atributos: `Domain=.marck0101.com.br; Path=/; Max-Age=15552000` (180 dias)`; SameSite=Lax; Secure` (em https). Fora de `*.marck0101.com.br` (localhost, prévias) o cookie fica só no host, sem `Domain`.
- Dois `m0101_consent` ao mesmo tempo (host e domínio): vale o mais recente; no empate, o "não".

**Com a variável ligada:**
- Sem cookie = sem resposta = "não": o banner aparece e nada de medição carrega.
- Recusar e Aceitar têm o mesmo peso visual. O texto do banner e a seção "Aceite único nos quatro endereços" da política são iguais nos quatro sites.
- Aceitar grava `a1d0` e libera só análise: `analytics_storage` granted, `ad_storage`, `ad_user_data` e `ad_personalization` denied. Nenhum site libera anúncio (o blog não carrega o Pixel da Meta; o site principal deixa de liberar `ad_*`).
- Recusar ou revogar ("Preferências de cookies" no rodapé, depois Recusar) grava `a0d0`, vale para os quatro e para a medição na página aberta.
- A chave antiga (`cookiesAccepted`, `cookieConsent`, `marck0101:consent:v1`, `marck0101:lp:consent:v1`) **não** vira aceite: quem só tem a chave antiga vê o banner de novo.
- `?notrack=1` (navegador do autor) continua vencendo o aceite.

A função (ler, gravar, revogar) é a mesma nos quatro repositórios, com os mesmos casos de teste: `blog-front/src/utils/consentimentoUnico.js`, `catalog0101/src/lib/consentimentoUnico.ts` (com a cópia ES5 do `<head>`), `personal-portfolio/src/utils/consentimentoUnico.js` + bloco ES5 no `public/index.html`, e `LP-marketing/js/consent.js` (bloco ES5). Mudou o formato? Mude nos quatro e suba para `v2`.

Na LP: `CONSENT_SHARED` em `js/consent.js` (o build troca para `true`, `scripts/aceite-unico.mjs`), texto do banner e seção da política pelos marcadores `{{COOKIES_TEXTO}}`, `{{COOKIES_ACEITAR_CLASSE}}` e `{{PRIVACIDADE_ACEITE_UNICO}}`. Com a variável desligada, `dist/index.html` e `dist/privacidade.html` saem iguais aos de antes. Testes: `tests/unit/aceite-unico.test.mjs` e `tests/aceite-unico.spec.js` (build de teste `npm run build:unico` em `dist-unico/`, aberto como `lp.` e `servicos.marck0101.com.br`: o cookie gravado num host vale no outro).

## Trocar o domínio do catálogo

Desde 27/11/2026: `https://servicos.marck0101.com.br` (o subdomínio diz ao Google o que há lá dentro; `catalog0101.vercel.app` redireciona para ele). Constante `CATALOG_URL` em `js/app.js`
(reaponta os links `data-catalogo` em tempo de execução). Fallback sem JS e JSON-LD/CSP: rode
`grep -rn catalog0101.vercel.app --exclude-dir=node_modules .` e troque também em `scripts/index.template.html`, depois `npm run build`.

## Códigos de origem (ref)

Mensagem: `Olá! Vim pela página de tráfego pago (ref: <ref>). <pedido>` e, se a URL tiver `utm_campaign`, `(campanha: <valor>)` no fim.

| CTA | ref | link_location (dataLayer) |
| --- | --- | --- |
| Botão flutuante | `lp-flutuante` | `flutuante` |
| Hero | `lp-hero` | `hero` |
| Pré-diagnóstico | `lp-pre-diagnostico` | `pre_diagnostico` |
| Diagnóstico | `lp-diagnostico` | `diagnostico` |
| Implantação | `lp-implantacao` | `implantacao` |
| Gestão mensal | `lp-gestao` | `gestao` |
| CTA final | `lp-cta-final` | `cta_final` |
| Rodapé | `lp-rodape` | `rodape` |

Eventos: `whatsapp_click {link_location, page_type:'lp_trafego', ref}`, `pre_diagnostico_cta` (no CTA do pré-diagnóstico),
`select_content {content_type, item_id, link_location}` (catálogo e blog), `cookie_consent_update`.

## Preços

Fonte: plano de receita (escada de ofertas). Pré-diagnóstico R$ 0; Diagnóstico R$ 1.250 a R$ 2.000; Implantação a partir de R$ 3.500;
Gestão mensal a partir de R$ 4.200/mês (atualizado em 27/11/2026; verba de anúncios não inclusa). Para mudar: `scripts/index.template.html` (texto + `data-min`/`data-max`)
e `scripts/build.mjs` (JSON-LD); o teste confere os dois lados.
