// Entidade única (P-20261201-09): o JSON-LD gerado da LP precisa trazer a mesma pessoa e o mesmo
// negócio dos outros 3 sites. Lê o dist/ (o `npm test` roda o build antes dos testes de unidade).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { AREA_ATUACAO_TEXTO, AREA_SERVIDA, NEGOCIO_ID, NEGOCIO_TELEFONE, PERFIL_EMPRESA_URL, PERSON_ID } from '../../scripts/entidade.mjs';

const raiz = new URL('../../', import.meta.url);
const wa = JSON.parse(readFileSync(new URL('content/whatsapp.json', raiz), 'utf8'));

function nosDe(arquivo) {
  const html = readFileSync(new URL('dist/' + arquivo, raiz), 'utf8');
  const blocos = [...html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)];
  return blocos.flatMap((b) => {
    const json = JSON.parse(b[1]); // JSON inválido quebra aqui
    return json['@graph'] || [json];
  });
}

test('constantes: @ids no domínio raiz, telefone do WhatsApp e texto de área exato', () => {
  assert.equal(PERSON_ID, 'https://marck0101.com.br/#person');
  assert.equal(NEGOCIO_ID, 'https://marck0101.com.br/#negocio');
  assert.equal(NEGOCIO_TELEFONE, '+' + wa.numero);
  assert.equal(NEGOCIO_TELEFONE, '+5555996337049');
  assert.equal(AREA_ATUACAO_TEXTO, 'Santa Rosa/RS e região noroeste, atendimento em todo o Brasil');
});

test('dist/index.html: um único negócio #negocio, sem address, com telefone e areaServed de 3 itens', () => {
  const nos = nosDe('index.html');
  const negocios = nos.filter((n) => n['@type'] === 'ProfessionalService');
  assert.equal(negocios.length, 1, 'a LP não pode criar outro negócio (lp#servico)');
  const n = negocios[0];
  assert.equal(n['@id'], NEGOCIO_ID);
  assert.ok(!('address' in n), 'negócio sem address');
  assert.equal(n.telephone, NEGOCIO_TELEFONE);
  assert.deepEqual(n.areaServed, AREA_SERVIDA);
  assert.equal(n.areaServed.length, 3);
  assert.deepEqual(n.founder, { '@id': PERSON_ID });
  assert.ok(!JSON.stringify(nos).includes('PostalAddress'), 'nenhum PostalAddress na página');
});

test('dist/index.html: pessoa com o @id e o sameAs padrão; todo Service com provider #negocio', () => {
  const nos = nosDe('index.html');
  const p = nos.find((n) => n['@type'] === 'Person');
  assert.equal(p['@id'], PERSON_ID);
  assert.ok(p.sameAs.includes('https://marck0101.com.br/'));
  assert.ok(p.sameAs.every(Boolean));
  const servicos = nos.filter((n) => n['@type'] === 'Service');
  assert.ok(servicos.length >= 1);
  for (const s of servicos) assert.deepEqual(s.provider, { '@id': NEGOCIO_ID });
});

test('Perfil da Empresa vazio não entra no sameAs', () => {
  if (PERFIL_EMPRESA_URL === '') {
    const n = nosDe('index.html').find((x) => x['@type'] === 'ProfessionalService');
    assert.ok(!('sameAs' in n));
  }
});

test('rodapé mostra o texto exato da área de atuação', () => {
  const html = readFileSync(new URL('dist/index.html', raiz), 'utf8');
  assert.ok(html.includes(AREA_ATUACAO_TEXTO));
});
