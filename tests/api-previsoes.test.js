import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  verificarEnvelope, normalizarChegada, normalizarPrevisoes, buscarPrevisoes,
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

test('verificarEnvelope aceita status "true" e true', () => {
  verificarEnvelope({ status: 'true' }, 'x');
  verificarEnvelope({ status: true }, 'x');
});

test('verificarEnvelope: status "erro" vira API_RECUSOU com a mensagem', () => {
  assert.throws(
    () => verificarEnvelope(fixture('previsoes-ponto-inexistente.json'), 'previsoes'),
    (e) => e.codigo === 'API_RECUSOU'
      && e.detalhes.statusServidor === 'erro'
      && e.detalhes.mensagemServidor === 'O ponto de parada informada não existe',
  );
});

test('verificarEnvelope: status "false" vira API_RECUSOU', () => {
  assert.throws(
    () => verificarEnvelope(fixture('posicao-indisponivel.json'), 'posicao'),
    (e) => e.codigo === 'API_RECUSOU' && /posição deste veículo/.test(e.explicacao),
  );
});

test('verificarEnvelope: sem status vira RESPOSTA_INVALIDA', () => {
  assert.throws(() => verificarEnvelope({ data: [] }, 'x'), (e) => e.codigo === 'RESPOSTA_INVALIDA');
});

test('normalizarChegada: tempo real', () => {
  const c = normalizarChegada({
    Qualidade: 'Tempo Real', NumeroOnibus: '50500',
    HoraChegadaPlanejada: '2026-12-11T22:21:33-03:00',
    HoraChegadaPrevista: '2026-12-11T22:30:18-03:00', PrevisaoChegada: 3,
  });
  assert.deepEqual(c, {
    qualidade: 'tempo-real', qualidadeTexto: 'Tempo Real', numeroOnibus: '50500',
    horaPlanejada: '2026-12-11T22:21:33-03:00', horaPrevista: '2026-12-11T22:30:18-03:00', minutos: 3,
  });
});

test('normalizarChegada: tabela horária com ônibus "0" fica sem número', () => {
  const c = normalizarChegada({ Qualidade: 'Tabela Horária', NumeroOnibus: '0', PrevisaoChegada: 83 });
  assert.equal(c.qualidade, 'tabela-horaria');
  assert.equal(c.numeroOnibus, null);
  assert.equal(c.minutos, 83);
  assert.equal(c.horaPrevista, null);
});

test('normalizarChegada: valores estranhos', () => {
  assert.equal(normalizarChegada(undefined), null);
  assert.equal(normalizarChegada(null), null);
  const c = normalizarChegada({ Qualidade: 'Outra', PrevisaoChegada: '5' });
  assert.equal(c.qualidade, 'desconhecida');
  assert.equal(c.qualidadeTexto, 'Outra');
  assert.equal(c.minutos, null);
  assert.equal(c.numeroOnibus, null);
});

test('normalizarPrevisoes com a resposta real do ponto 954', () => {
  const lista = normalizarPrevisoes(fixture('previsoes-ok.json'));
  assert.equal(lista.length, 7);
  assert.equal(lista[0].linha, '005');
  assert.equal(lista[0].destino, 'T GARAVELO');
  assert.equal(lista[0].proximo.numeroOnibus, '50462');
  assert.equal(lista[0].seguinte, null);
  const l014 = lista.find((p) => p.linha === '014');
  assert.equal(l014.seguinte.qualidade, 'tabela-horaria');
  assert.equal(l014.seguinte.numeroOnibus, null);
});

test('normalizarPrevisoes: lista vazia é válida', () => {
  assert.deepEqual(normalizarPrevisoes(fixture('previsoes-vazia.json')), []);
});

test('normalizarPrevisoes: data ausente ou item sem Linha é RESPOSTA_INVALIDA', () => {
  assert.throws(() => normalizarPrevisoes({ status: 'true' }), (e) => e.codigo === 'RESPOSTA_INVALIDA');
  assert.throws(
    () => normalizarPrevisoes({ status: 'true', data: [{ Destino: 'X' }] }),
    (e) => e.codigo === 'RESPOSTA_INVALIDA' && /Linha/.test(e.detalhes.motivo),
  );
});

test('buscarPrevisoes chama a rota certa com o número do ponto', async () => {
  const registro = [];
  const lista = await buscarPrevisoes('954', { fetchFn: fetchQueResponde(fixture('previsoes-ok.json'), registro), estaOnline: online });
  assert.equal(lista.length, 7);
  assert.equal(registro[0].url, 'https://simapp.rmtcgoiania.com.br/pontoparada/previsaochegada');
  assert.equal(registro[0].body, 'qryIdPontoParada=954');
});
