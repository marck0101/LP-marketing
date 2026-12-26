# Changelog

## 25/12/2026 · Botão do pré-diagnóstico sem prometer formulário

- O botão secundário do CTA final dizia "Pedir pelo formulário do blog", mas `/pre-diagnostico` no blog só oferece WhatsApp e e-mail. Passa a dizer "Pedir por e-mail, pelo blog". O link e o `data-pre-blog="final"` não mudam, então a medição continua igual. Volta a falar em formulário quando o formulário do blog existir (item T4 da fila de conversão). Teste em `tests/p20.spec.js`.

## 25/12/2026 · T6 · aceite único dos quatro sites, desligado por variável

- Pedido T6 da fila de conversão, empilhado sobre o PR #15 (T7). Fica **desligado** até a decisão D2 do Marcos: só liga com `CONSENT_SHARED=1` no build da Netlify, junto com os outros três sites.
- Cookie `m0101_consent` em `.marck0101.com.br` (`Path=/`, 180 dias, `SameSite=Lax`, `Secure`), valor `v1|AAAA-MM-DD|a1d0` (versão, data da escolha, análise sim/não, anúncios reservado e sempre `d0`). A escolha feita em qualquer um dos quatro sites vale para os outros; revogar num vale para todos.
- Ligado: sem cookie = "não" e banner aberto; Recusar com o mesmo destaque de Aceitar; texto do banner e da política igual nos quatro; só análise (`ad_storage`, `ad_user_data` e `ad_personalization` negados); a chave antiga não vira aceite; `?notrack=1` continua vencendo.
- Desligado (padrão), tudo igual a antes. Formato, como ligar e o que muda: README, "Aceite único dos quatro sites".
- Na LP, com a variável ligada: o build troca `CONSENT_SHARED` para `true` no `dist/js/consent.js`, o banner ganha o texto comum e "Aceitar" perde o destaque extra (as duas com `.btn`), e a política ganha a seção `#aceite-unico`. Desligado, `dist/index.html` e `dist/privacidade.html` saem iguais aos de antes.
- **Testes:** `tests/unit/aceite-unico.test.mjs` e `tests/aceite-unico.spec.js`: build de teste `dist-unico/` aberto no Chromium como `lp.marck0101.com.br` e `servicos.marck0101.com.br`; aceitar num host esconde o banner no outro, e revogar no outro desliga o GTM na LP.

## 25/12/2026 · T7 · navegador do autor e medição só no domínio de produção

- `?notrack=1` em qualquer página marca o navegador (localStorage `analytics-optout`, a mesma chave do blog): o GTM (e com ele GA4 e Clarity) não carrega nem com aceite, e `js/app.js` não empurra eventos para o `dataLayer`. Vale para todas as páginas até abrir uma com `?notrack=0`.
- O GTM só carrega em `lp.marck0101.com.br` (lista exata em `js/consent.js`, `PROD_HOSTS`). Antes carregava em qualquer domínio depois do aceite, inclusive na prévia da Netlify (`deploy-preview-N--*.netlify.app`) e em localhost.
- A regra de consentimento não mudou: sem aceite, nada carrega.
- Testes: `tests/lp.spec.js` ("onde mede"); o Playwright aponta `lp.marck0101.com.br` para o servidor local (`--host-resolver-rules`) para testar o caminho que mede.

## 15/12/2026 · Retirada do ROAS de cerca de 35x

- Seção "O que já medi, em números públicos" oculta por decisão do Marcos, com o card de hotelaria e o link "Resultados" do menu. Volta quando houver um caso próprio aprovado: `content/lp.json` > `resultados.ativo = true` (HTML guardado em `scripts/parciais/resultados.html`).
- Saem a frase de prova do hero e o card de turismo (ROAS de cerca de 35x) até confirmar de qual conta o número veio e se ele pode ser divulgado; o blog cita V4 e GH sem dizer qual. `tests/p20.spec.js` agora exige que não haja "35x" nem ROAS na página, nem a seção Resultados ou link para ela (ver item acima).

## 14/12/2026 · P-20261214-39 · aprovações da sprint sem freelancer

- Oferta, opção D: a gestão mensal vem em primeiro plano (escada de 3 degraus: gestão, diagnóstico, implantação); o pré-diagnóstico vira o link "Antes de decidir, peça o pré-diagnóstico". Valores mantidos. Ids de medição (`cta_id`, `plano`) não mudaram; no JSON-LD o pré-diagnóstico vai por último.
- "Sem compromisso" (card e CTA final) vira "Gratuito, em PDF, com o que eu vejo na sua conta e no seu site."; "Você não precisa contratar tudo de uma vez." vira "Cada etapa tem entrega própria. Você decide a seguinte depois de ver a anterior."
- Botões: "Pedir o pré-diagnóstico" (CTA final), "Solicitar diagnóstico", "Conversar sobre implantação", "Conversar sobre a gestão".
- FAQ de prazo: "O prazo depende dos dados. Em geral só depois de alguns ciclos dá para tirar conclusões confiáveis, e eu mostro os números todo mês."
- Caso de turismo sem valores em R$ (sai o CPA): fica o ROAS de cerca de 35x, com a fonte. O período (17 meses) fica para a decisão do Marcos.

## 29/11/2026 · P-25 · Permissions-Policy sem diretiva obsoleta

- Sai `interest-cohort=()` do `Permissions-Policy` (netlify.toml). O FLoC foi encerrado e o Chrome avisa sobre a diretiva desconhecida. Teste em `tests/p20.spec.js`.
- Lighthouse medido em 29/11, celular e desktop, sem e com consentimento:
  - sem consentimento, 100 em Boas práticas;
  - com consentimento, 79 e 78, só por causa dos cookies de terceiros do Clarity e do Bing. O detalhe está no PR e na ponte (P-25).

## 29/11/2026 · Número de WhatsApp corrigido

- O número certo é 5555996337049, exibido como (55) 99633-7049. Estava 5555963370494 / (55) 96337-0494 na LP, na política de privacidade e no rodapé.
- `content/whatsapp.json` é a fonte única: o build preenche `{{WA_NUMERO}}` e o novo `{{WA_EXIBICAO}}` (rodapé e privacidade, antes escritos à mão), além dos links `wa.me` e do telefone do JSON-LD.
- Teste novo em `tests/unit/whatsapp.test.mjs`: confere o JSON e que o HTML gerado tem `wa.me/5555996337049` e não tem `963370494`.

## 29/11/2026 · Subtítulo de Resultados

- O título da seção "Resultados" continua "O que já medi, em números públicos".
- O parágrafo abaixo dele passa a "Resultados que já contei no blog, por nicho e canal. Cada negócio tem o seu ponto de partida." (pedido do Marcos, corrigido depois da revisão do Cowork: a 1ª versão tinha trocado o título).
- Sai do texto visível "Sem valores de faturamento ou de verba".
- Teste em `tests/p20.spec.js` confere título, parágrafo e a frase removida.

## 28/11/2026 · P-20 · LP ao potencial: prova, conversão, medição e SEO

- Boas práticas: o 77 do Lighthouse com consentimento aceito vem só de 2 auditorias do Clarity (cookies de terceiros e aviso do painel Issues); sem consentimento já era 100. Mantido, ver PR.
- Fontes (Fraunces, IBM Plex Sans e Mono) hospedadas em `/fonts` com `font-display: swap`; Google Fonts removido da página e da CSP.
- Cabeçalhos no `netlify.toml`: COOP `same-origin`, CSP liberando GTM, GA4, Clarity, Meta e Google Ads, cache imutável de `/fonts`. HSTS, nosniff e Referrer-Policy já existiam.
- Seção "Resultados" (só as métricas do post publicado), faixa de confiança, "Ver projetos" para o portfólio, componente de depoimentos desligado e vazio.
- Hero com prova curta no lugar da frase repetida (prazo do pré-diagnóstico atrás de flag, desligado); oferta com o que vem no 1º mês e pré-diagnóstico em destaque; 2º caminho para o formulário do blog (`?ref=lp`).
- Variantes de H1/subtítulo por `?v=` (desligadas até o Marcos aprovar; padrão é o fallback). `noindex` por flag, desligado.
- dataLayer: `cta_id` e `plano` no `whatsapp_click`, `section_view`, `faq_open`, `pre_diagnostico_cta` (canal blog). Rascunho GTM (não publicado) em `docs/gtm/`.
- Home: link "Blog" trocado pelo post e pelo tema `trafego-pago-medido` (único post publicado do tema).
- Testes: unitário das variantes (`npm run test:unit`) e `tests/p20.spec.js`.
- Flags em `content/lp.json`.

## 2026-11-27 · llms.txt e Person

- `/llms.txt` (resumo da LP para assistentes de IA), copiado ao `dist/` pelo build e servido como text/plain. CSP intacta.
- JSON-LD: `founder` (Person) com `@id` do portfólio, `url` e `sameAs` padrão (LinkedIn, GitHub, blog, serviços).

## 2026-11-27 · v2.0.0 · LP de tráfego pago (marca marck0101)

- Reescrita completa: visual editorial da marca (papel/tinta/tijolo, Fraunces + IBM Plex), sem Tailwind, sem gradientes.
- Oferta em escada: pré-diagnóstico R$ 0, diagnóstico R$ 1.250 a R$ 2.000, implantação a partir de R$ 3.500, gestão a partir de R$ 4.200/mês (tabela revista pelo dono em 27/11/2026; a primeira versão tinha R$ 900–1.500, 3.000 e 2.500).
- Removidos preços antigos (R$ 250/400/1.200/600/900), "fidelidade de 3 meses" e alegações sem prova.
- WhatsApp corrigido para 5555963370494 (antes 555599923469); botão flutuante e CTAs com ref `lp-*` e `utm_campaign`.
- Consent Mode v2 + banner Aceitar/Recusar; GTM só após aceite; eventos unificados (removido `click_origin`).
- SEO: canonical, OG + imagem, JSON-LD (ProfessionalService com Offers, FAQPage), robots.txt, sitemap.xml.
- Política de privacidade própria em `/privacidade` (antes apontava para a do catálogo): anúncios e UTM, sem pixel de remarketing, GA4/Clarity só com aceite, WhatsApp, prazos, direitos e ANPD. Rodapé e banner viram parcial compartilhado (`scripts/parciais/rodape.html`).
- Texto: "negócios locais" sem qualificar o tamanho ("pequeno" pode incomodar o público); teste garante.
- Netlify publica só `dist/` (gerada no build): testes, scripts e `package.json` deixam de ficar acessíveis pela URL.
- LICENSE do template (Tailwind Toolbox) substituído: nada do template sobrou no código; todos os direitos reservados.
- Sem e-mail de contato na página por enquanto (contato só por WhatsApp).
- `netlify.toml` com HSTS, CSP, Permissions-Policy, cache. Testes Playwright + axe + html-validate. `hero.png` removido.
