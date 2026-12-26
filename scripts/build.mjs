// Gera dist/ (o que a Netlify publica): index.html e privacidade.html a partir dos templates em scripts/
// (rodapé + banner de cookies compartilhados em scripts/parciais/rodape.html) +
// content/whatsapp.json, mais css/, js/, img/, robots.txt, sitemap.xml e llms.txt. Nada além disso vai ao ar.
// Fonte unica de: links de WhatsApp (com ref), FAQ (HTML + JSON-LD) e ofertas (JSON-LD).
import { readFileSync, writeFileSync, rmSync, mkdirSync, cpSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { AREA_ATUACAO_TEXTO, AREA_SERVIDA, NEGOCIO, NEGOCIO_ID, pessoa } from './entidade.mjs';
import { consentJs, ligadoPeloAmbiente, marcadores } from './aceite-unico.mjs';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const wa = JSON.parse(readFileSync(join(raiz, 'content/whatsapp.json'), 'utf8'));
const cfg = JSON.parse(readFileSync(join(raiz, 'content/lp.json'), 'utf8'));
const SITE = 'https://lp.marck0101.com.br/';

export function mensagem(chave) {
  const i = wa.itens[chave];
  return `${wa.prefixo} (ref: ${i.ref}). ${i.pedido}`;
}
const link = (chave) => `https://wa.me/${wa.numero}?text=${encodeURIComponent(mensagem(chave))}`;

const faq = [
  ['A verba dos anúncios está inclusa?', 'Não. A verba é o que você paga às plataformas (Meta, Google, LinkedIn) para os anúncios rodarem, e vai direto para elas, no seu cartão ou conta. O valor da gestão é só o meu trabalho. Assim você vê cada real investido.'],
  ['Tem contrato ou fidelidade?', 'Prazo, forma de pagamento e eventual período mínimo são combinados na proposta, por escrito, antes de começar. Nada é decidido às pressas pelo WhatsApp.'],
  ['Em quanto tempo eu vejo resultado?', 'O prazo depende dos dados. Em geral só depois de alguns ciclos dá para tirar conclusões confiáveis, e eu mostro os números todo mês.'],
  ['Preciso ter site para anunciar?', 'Não necessariamente. Em alguns casos um perfil bem cuidado no Google ou uma landing page simples bastam. No pré-diagnóstico eu digo o que faz sentido no seu caso, inclusive se vale a pena começar por outra coisa que não anúncio.'],
  ['Como eu acompanho o que está acontecendo?', 'Na gestão mensal você recebe um relatório curto e uma reunião para decidir os próximos passos. Os resultados são medidos com tagueamento próprio, então os números do relatório podem ser conferidos.'],
  ['O que é o pré-diagnóstico gratuito?', 'É uma análise rápida da sua presença no Google, dos seus anúncios (se houver) e do seu site, entregue em PDF. Você pode usar sozinho ou com outra pessoa; não é obrigatório contratar nada depois.']
];

const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const faqHtml = faq.map(([q, a]) => `      <details>\n        <summary>${esc(q)}</summary>\n        <div class="resp"><p>${esc(a)}</p></div>\n      </details>`).join('\n');

const ldFaq = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } }))
};

const oferta = (name, description, spec) => ({
  '@type': 'Offer',
  priceCurrency: 'BRL',
  itemOffered: { '@type': 'Service', name, description },
  priceSpecification: { priceCurrency: 'BRL', ...spec }
});
// A LP não cria outro negócio: o serviço dela aponta para o #negocio único (scripts/entidade.mjs)
const servicoLp = {
  '@type': 'Service',
  '@id': SITE + '#servico',
  name: 'Gestão de tráfego pago',
  description: 'Gestão de tráfego pago medida para negócios locais (Meta, Google e LinkedIn), com tagueamento e relatório mensal.',
  url: SITE,
  image: SITE + 'img/og.png',
  provider: { '@id': NEGOCIO_ID },
  areaServed: AREA_SERVIDA,
  hasOfferCatalog: {
    '@type': 'OfferCatalog',
    name: 'Escada de ofertas de tráfego pago',
    itemListElement: [
      oferta('Gestão mensal de tráfego', 'Meta, Google e LinkedIn; otimização contínua, relatório mensal e reunião. Verba de anúncios paga direto às plataformas e não inclusa.', { '@type': 'UnitPriceSpecification', minPrice: 4200, unitCode: 'MON', unitText: 'mês' }),
      oferta('Diagnóstico de tráfego e medição', 'Auditoria de contas, tagueamento, funil e plano de ação.', { '@type': 'PriceSpecification', minPrice: 1250, maxPrice: 2000 }),
      oferta('Implantação', 'Tagueamento GA4/GTM/Pixel com consentimento, estrutura de campanhas, landing page e ajustes, painel.', { '@type': 'PriceSpecification', minPrice: 3500 }),
      oferta('Pré-diagnóstico gratuito', 'Análise rápida da presença no Google, anúncios e site, entregue em PDF.', { '@type': 'PriceSpecification', minPrice: 0, maxPrice: 0 })
    ]
  }
};
const ldServico = {
  '@context': 'https://schema.org',
  '@graph': [NEGOCIO, pessoa(SITE + 'img/marcos-henrique-correa.webp'), servicoLp]
};

// ---- Config (content/lp.json): variantes de H1, prazo, depoimentos, noindex
const marcaH1 = (t) => esc(t).replace(/\*([^*]+)\*/g, (_, t) => `<em>${t}</em>`);
function htmlDepoimentos() {
  const d = cfg.depoimentos;
  if (!d.ativo) return '';
  if (!d.itens.length) throw new Error('depoimentos.ativo=true sem itens');
  for (const i of d.itens) {
    if (!i.texto || !i.nicho || i.autorizado !== true) throw new Error('depoimento sem texto, nicho ou autorizado:true');
  }
  const cards = d.itens.map((i) => `        <figure class="depoimento"><blockquote><p>${esc(i.texto)}</p></blockquote><figcaption>${esc(i.nicho)}${i.nome ? ' · ' + esc(i.nome) : ''}</figcaption></figure>`).join('\n');
  return `  <section id="depoimentos" aria-labelledby="t-depoimentos">
    <div class="wrap">
      <div class="sec-head"><span class="label">Depoimentos</span><h2 id="t-depoimentos">O que dizem os clientes</h2></div>
      <div class="depoimentos">
${cards}
      </div>
    </div>
  </section>`;
}
const heroProva = () => cfg.prazoPreDiagnostico.ativo
  ? `<p class="prova"><strong>${esc(cfg.prazoPreDiagnostico.texto)}</strong></p>
      `
  : '';
const configCliente = `window.LP_CONFIG = ${JSON.stringify({ variantes: cfg.variantes })};
`;

const ATUALIZADA = '27/11/2026'; // data da política de privacidade (mudar junto com o texto)
const rodape = readFileSync(join(raiz, 'scripts/parciais/rodape.html'), 'utf8');
// Secao Resultados: desligada ate haver um caso proprio aprovado (content/lp.json > resultados.ativo).
const resultadosLigado = cfg.resultados?.ativo === true;
const secaoResultados = resultadosLigado ? readFileSync(join(raiz, 'scripts/parciais/resultados.html'), 'utf8') : '';
const navResultados = resultadosLigado ? '      <a href="#resultados">Resultados</a>\r\n' : '';

// Aceite unico dos quatro sites: so com CONSENT_SHARED=1 no build (scripts/aceite-unico.mjs)
const aceiteUnico = ligadoPeloAmbiente();
const marcasAceite = marcadores(aceiteUnico);

function montar(arquivo) {
  let html = readFileSync(join(raiz, 'scripts', arquivo), 'utf8').replace('{{RODAPE}}', rodape);
  for (const [marca, valor] of Object.entries(marcasAceite)) html = html.replaceAll(marca, () => valor);
  html = html.replace(/\{\{wa:([\w-]+)\}\}/g, (_, k) => {
    if (!wa.itens[k]) throw new Error('ref desconhecido: ' + k);
    return link(k).replace(/&/g, '&amp;');
  });
  return html
    .replace('{{FAQ_HTML}}', () => faqHtml)
    .replace('{{H1_PADRAO}}', () => marcaH1(cfg.variantes.padrao.h1))
    .replace('{{SUB_PADRAO}}', () => esc(cfg.variantes.padrao.sub))
    .replace('{{HERO_PRAZO}}', () => heroProva())
    .replace('{{DEPOIMENTOS}}', () => htmlDepoimentos())
    .replace('{{RESULTADOS}}', () => secaoResultados)
    .replace('{{NAV_RESULTADOS}}', () => navResultados)
    .replace('{{ROBOTS_META}}', () => cfg.noindex ? '<meta name="robots" content="noindex, follow">' : '')
    .replace('{{LD_SERVICO}}', JSON.stringify(ldServico, null, 2).replace(/</g, '<'))
    .replace('{{LD_FAQ}}', JSON.stringify(ldFaq, null, 2).replace(/</g, '<'))
    .replaceAll('{{AREA_ATUACAO}}', AREA_ATUACAO_TEXTO)
    .replaceAll('{{ATUALIZADA}}', ATUALIZADA)
    .replaceAll('{{WA_NUMERO}}', wa.numero)
    .replaceAll('{{WA_EXIBICAO}}', wa.exibicao);
}

// LP_DIST: pasta de saída do build de teste do aceite único (scripts/build-unico.mjs); o publicado é sempre dist/
const dist = join(raiz, process.env.LP_DIST || 'dist');
rmSync(dist, { recursive: true, force: true });
mkdirSync(dist);
writeFileSync(join(dist, 'index.html'), montar('index.template.html'));
writeFileSync(join(dist, 'privacidade.html'), montar('privacidade.template.html'));
for (const f of ['index.html', 'privacidade.html']) {
  const resto = readFileSync(join(dist, f), 'utf8').match(/\{\{[^}]+\}\}/);
  if (resto) throw new Error(`marcador sem valor em ${f}: ${resto[0]}`);
}
for (const item of ['css', 'fonts', 'js', 'img', 'robots.txt', 'sitemap.xml', 'llms.txt']) {
  cpSync(join(raiz, item), join(dist, item), { recursive: true });
}
writeFileSync(join(dist, 'js/config.js'), configCliente);
writeFileSync(join(dist, 'js/consent.js'), consentJs(readFileSync(join(raiz, 'js/consent.js'), 'utf8'), aceiteUnico));
console.log('dist/ gerado' + (cfg.noindex ? ' (noindex LIGADO)' : '') + (aceiteUnico ? ' (aceite unico LIGADO)' : ''));
