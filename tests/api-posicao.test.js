import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  normalizarPosicao, buscarPosicao,
} from '../js/api.js';

function fixture(nome) {
  return JSON.parse(readFileSync(new URL(`./fixtures/${nome}`, import.meta.url), 'utf8'));
}

function fetchQueResponde(objeto, registro) {
  return async (url, init) => {
    if (registro) registro.push({ url, body: init.body });
    return { ok: true, status: 200, text: async () => JSON.stringify(objeto) };
  };
}

const online = () => true;
test('normalizarPosicao com a resposta real do ônibus 50500', () => {
  const p = normalizarPosicao(fixture('posicao-ok.json'));
  assert.deepEqual(p, {
    numeroOnibus: '50500',
    linha: '022',
    itinerario: 'Terminal Garavelo / T. Bandeiras / Campinas / Via Av. da Paz',
    destino: 'T GARAVELO',
    latitude: -16.67078968,
    longitude: -49.29376015,
    situacao: 'Atrasado',
    acessivel: true,
    horaPrevista: '2026-12-11T22:30:18-03:00',
    minutos: 3,
  });
});

test('normalizarPosicao: coordenadas inválidas viram POSICAO_INVALIDA', () => {
  const base = fixture('posicao-ok.json');
  const casos = [{}, { Latitude: 0, Longitude: 0 }, { Latitude: -95, Longitude: -49 }, { Latitude: '-16.6', Longitude: '-49.2' }];
  function testarCaso(Posicao) {
    const json = { ...base, data: [{ ...base.data[0], Posicao }] };
    assert.throws(() => normalizarPosicao(json), (e) => e.codigo === 'POSICAO_INVALIDA');
  }
  for (const Posicao of casos) {
    testarCaso(Posicao);
  }
});

test('normalizarPosicao: data vazia é RESPOSTA_INVALIDA', () => {
  assert.throws(() => normalizarPosicao({ status: 'true', data: [] }), (e) => e.codigo === 'RESPOSTA_INVALIDA');
});

test('buscarPosicao chama a rota certa com ponto e ônibus', async () => {
  const registro = [];
  const p = await buscarPosicao('954', '50500', { fetchFn: fetchQueResponde(fixture('posicao-ok.json'), registro), estaOnline: online });
  assert.equal(p.numeroOnibus, '50500');
  assert.equal(registro[0].url, 'https://simapp.rmtcgoiania.com.br/veiculo/recuperarposicao');
  assert.equal(registro[0].body, 'qryIdPontoParada=954&qryIdVeiculo=50500');
});

test('buscarPosicao: ônibus sem posição propaga API_RECUSOU', async () => {
  await assert.rejects(
    buscarPosicao('954', '20660', { fetchFn: fetchQueResponde(fixture('posicao-indisponivel.json')), estaOnline: online }),
    (e) => e.codigo === 'API_RECUSOU' && e.detalhes.operacao === 'posicao',
  );
});
