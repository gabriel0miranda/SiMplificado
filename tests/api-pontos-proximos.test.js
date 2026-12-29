import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { normalizarPontosProximos, buscarPontosProximos } from '../js/api.js';
import { ErroApp } from '../js/erros.js';

function fixture(nome) {
  return JSON.parse(readFileSync(new URL(`./fixtures/${nome}`, import.meta.url), 'utf8'));
}

const online = () => true;

test('normalizarPontosProximos com a resposta real em volta do ponto 954', () => {
  const pontos = normalizarPontosProximos(fixture('pontos-proximos-ok.json'));
  assert.ok(pontos.length > 100);
  assert.deepEqual(pontos.find((p) => p.numeroPonto === '954'), {
    numeroPonto: '954',
    endereco: 'Avenida 24 De Outubro, St. Campinas - Goiania',
    latitude: -16.669711,
    longitude: -49.289261,
  });
});

test('normalizarPontosProximos: lista vazia (fora da região) é válida', () => {
  assert.deepEqual(normalizarPontosProximos({ status: 'true', mensagem: '', data: [] }), []);
});

test('normalizarPontosProximos: itens sem coordenada válida são descartados', () => {
  const pontos = normalizarPontosProximos({
    status: 'true', mensagem: '', data: [
      { IdPontoParada: '1', Latitude: '', Longitude: '-49.2' },
      { IdPontoParada: '2', Latitude: 'abc', Longitude: '-49.2' },
      { IdPontoParada: '3', Latitude: '0', Longitude: '0' },
      { IdPontoParada: '4', Latitude: '-95', Longitude: '-49.2' },
      { Latitude: '-16.6', Longitude: '-49.2' },
      null,
      { IdPontoParada: '5', Latitude: '-16.6', Longitude: '-49.2' },
    ],
  });
  assert.deepEqual(pontos, [{ numeroPonto: '5', endereco: null, latitude: -16.6, longitude: -49.2 }]);
});

test('normalizarPontosProximos: status "false" vira API_RECUSOU com a mensagem do servidor', () => {
  assert.throws(
    () => normalizarPontosProximos({ status: 'false', mensagem: 'É necessário informar uma Latitude e uma Longitude válida para pesquisa' }),
    (e) => e instanceof ErroApp && e.codigo === 'API_RECUSOU' && e.explicacao.includes('Latitude e uma Longitude')
      && e.oQueFazer.includes('acompanhado normalmente'),
  );
});

test('normalizarPontosProximos: "data" que não é lista vira RESPOSTA_INVALIDA', () => {
  assert.throws(() => normalizarPontosProximos({ status: 'true', data: {} }), (e) => e.codigo === 'RESPOSTA_INVALIDA');
});

test('buscarPontosProximos envia as coordenadas com 6 casas decimais', async () => {
  const registro = [];
  const fetchFn = async (url, init) => {
    registro.push({ url, body: init.body });
    return { ok: true, status: 200, text: async () => JSON.stringify({ status: 'true', mensagem: '', data: [] }) };
  };
  const pontos = await buscarPontosProximos(-16.66971123456, -49.2892, { fetchFn, estaOnline: online });
  assert.deepEqual(pontos, []);
  assert.ok(registro[0].url.endsWith('/pontoparada/proximos'));
  assert.equal(registro[0].body, 'qryLatitude=-16.669711&qryLongitude=-49.289200');
});

test('buscarPontosProximos recusa coordenada que não é número, sem chamar o servidor', async () => {
  let chamou = false;
  const fetchFn = async () => { chamou = true; };
  await assert.rejects(buscarPontosProximos(Number.NaN, -49.2, { fetchFn, estaOnline: online }), (e) => e instanceof ErroApp);
  assert.equal(chamou, false);
});
