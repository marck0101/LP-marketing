// Aceite unico dos quatro sites (cookie m0101_consent em .marck0101.com.br; formato no README).
// Desligado por padrao. Liga so com a variavel de build CONSENT_SHARED=1 (Netlify > Environment variables,
// junto com os outros tres sites). Desligado, o dist/ sai igual ao de antes.

export const ligadoPeloAmbiente = (env = process.env) => env.CONSENT_SHARED === '1';

// Texto de hoje (desligado) e o texto comum aos quatro sites (ligado).
export const TEXTO_LOCAL = '<p>Uso Google Analytics e Microsoft Clarity para entender quais partes desta página ajudam. Só ligo depois do seu aceite; a página funciona igual sem eles. Detalhes na <a href="/privacidade">política de privacidade</a>.</p>';
export const TEXTO_UNICO = '<p><strong>Posso medir as visitas?</strong> Uso Google Analytics e Microsoft Clarity só para análise, sem anúncios. A escolha vale para os quatro endereços: marck0101.com.br, blog.marck0101.com.br, servicos.marck0101.com.br e lp.marck0101.com.br. Para mudar depois, use &ldquo;Preferências de cookies&rdquo; no rodapé de qualquer um deles. Detalhes na <a href="/privacidade">política de privacidade</a>.</p>';

// Secao da politica (so com o aceite unico ligado). Texto igual ao do blog, do catalogo e do site principal;
// o ultimo paragrafo e so da LP.
export const POLITICA_UNICO = `
    <h2 id="aceite-unico">Aceite único nos quatro endereços</h2>
    <p>Os quatro endereços de Marcos Henrique Corrêa usam um aceite só: <strong>marck0101.com.br</strong> (e www), <strong>blog.marck0101.com.br</strong>, <strong>servicos.marck0101.com.br</strong> e <strong>lp.marck0101.com.br</strong>. A escolha feita no aviso de cookies de qualquer um deles vale para todos.</p>
    <p><strong>O que é medido com o seu aceite:</strong> visitas, páginas vistas, de onde você veio e cliques nos botões, pelo Google Analytics 4; cliques, rolagem e gravações da navegação (mapas de calor), pelo Microsoft Clarity. É só análise: nenhum cookie de anúncio é liberado, nem com o aceite. Sem resposta ou se você recusar, nada disso é carregado.</p>
    <p><strong>Como a escolha é guardada:</strong> no cookie <code>m0101_consent</code>, do domínio <code>.marck0101.com.br</code>, por até 6 meses. Ele guarda só a versão, a data da escolha e sim ou não para análise, nada que identifique você. Depois de 6 meses o aviso aparece de novo.</p>
    <p><strong>Como revogar:</strong> use <em>Preferências de cookies</em> no rodapé de qualquer um dos quatro endereços e escolha Recusar. A recusa vale para todos e a medição para na hora. Para apagar cookies já criados (como <code>_ga</code>), limpe os dados do site nas configurações do navegador.</p>
    <p>Nesta página, com o aceite único, a escolha fica nesse cookie, e não mais só no armazenamento deste navegador.</p>
`;

const LINHA_FLAG = 'var CONSENT_SHARED = false;';

/** Marcadores do banner e da politica. */
export function marcadores(ligado) {
  return {
    '{{COOKIES_TEXTO}}': ligado ? TEXTO_UNICO : TEXTO_LOCAL,
    // Ligado: Recusar e Aceitar com o mesmo peso visual (as duas com a classe .btn)
    '{{COOKIES_ACEITAR_CLASSE}}': ligado ? 'btn' : 'btn btn-acao',
    '{{PRIVACIDADE_ACEITE_UNICO}}': ligado ? POLITICA_UNICO : ''
  };
}

/** js/consent.js do dist: ligado, a linha da flag vira true. */
export function consentJs(fonte, ligado) {
  if (!fonte.includes(LINHA_FLAG)) throw new Error('js/consent.js sem a linha ' + LINHA_FLAG);
  return ligado ? fonte.replace(LINHA_FLAG, 'var CONSENT_SHARED = true;') : fonte;
}
