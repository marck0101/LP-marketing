// Entidade única de marck0101 (P-20261201-09, item 2): o mesmo negócio, a mesma pessoa e o mesmo
// telefone nos 4 sites (blog, portfólio, catálogo e LP). Mexeu aqui? Replique nos outros 3 repos
// (cada um tem o seu módulo de entidade) e rode o teste de entidade de cada um.
// Decisão do Marcos (01/12/2026): Perfil da Empresa só com área de atendimento, SEM endereço
// público. Por isso o negócio não tem address; a localização vai em areaServed.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const wa = JSON.parse(readFileSync(join(raiz, 'content/whatsapp.json'), 'utf8'));

export const PORTFOLIO_URL = 'https://marck0101.com.br/';
export const SERVICES_SITE_URL = 'https://servicos.marck0101.com.br/';
export const BLOG_URL = 'https://blog.marck0101.com.br/';

export const PERSON_ID = PORTFOLIO_URL + '#person';
export const NEGOCIO_ID = PORTFOLIO_URL + '#negocio';

export const NEGOCIO_NOME = 'marck0101';
// Mesmo número do WhatsApp da página (content/whatsapp.json), em formato E.164
export const NEGOCIO_TELEFONE = '+' + wa.numero;
// Texto exato do Perfil da Empresa para a área de atuação (rodapé)
export const AREA_ATUACAO_TEXTO = 'Santa Rosa/RS e região noroeste, atendimento em todo o Brasil';

export const AREA_SERVIDA = [
  { '@type': 'City', name: 'Santa Rosa', containedInPlace: { '@type': 'State', name: 'Rio Grande do Sul' } },
  { '@type': 'AdministrativeArea', name: 'Região noroeste do Rio Grande do Sul' },
  { '@type': 'Country', name: 'Brasil' }
];

// Link público do Perfil da Empresa (Google). AINDA NÃO CHEGOU: vazio, não entra no sameAs.
// Quando o Marcos mandar, é só preencher esta linha (ex.: 'https://g.page/...') nos 4 repos.
export const PERFIL_EMPRESA_URL = '';
const perfil = PERFIL_EMPRESA_URL ? [PERFIL_EMPRESA_URL] : [];

// Mesma lista nos 4 sites, na mesma ordem
export const PESSOA_SAME_AS = [
  'https://www.linkedin.com/in/marcos-henrique-corr%C3%AAa-618392209/',
  'https://github.com/marck0101',
  PORTFOLIO_URL,
  BLOG_URL,
  SERVICES_SITE_URL,
  ...perfil
];

export const NEGOCIO = {
  '@type': 'ProfessionalService',
  '@id': NEGOCIO_ID,
  name: NEGOCIO_NOME,
  url: SERVICES_SITE_URL,
  telephone: NEGOCIO_TELEFONE,
  areaServed: AREA_SERVIDA,
  founder: { '@id': PERSON_ID },
  ...(perfil.length ? { sameAs: perfil } : {})
};

// Pessoa na LP: campos essenciais iguais aos dos outros sites (a pessoa completa mora no portfólio)
export const pessoa = (imagem) => ({
  '@type': 'Person',
  '@id': PERSON_ID,
  name: 'Marcos Henrique Corrêa',
  url: PORTFOLIO_URL,
  image: imagem,
  sameAs: PESSOA_SAME_AS
});
