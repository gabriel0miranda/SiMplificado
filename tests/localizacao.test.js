import { test } from 'node:test';
import assert from 'node:assert/strict';
import { obterLocalizacao, converterErroLocalizacao } from '../js/localizacao.js';
import { ErroApp } from '../js/erros.js';

test('obterLocalizacao devolve coordenadas, precisão e hora', async () => {
  let opcoesRecebidas = null;
  const geo = {
    getCurrentPosition: (ok, _falha, opcoes) => {
      opcoesRecebidas = opcoes;
      ok({ coords: { latitude: -16.67, longitude: -49.29, accuracy: 25 }, timestamp: Date.UTC(2026, 11, 29, 17, 0) });
    },
  };
  const l = await obterLocalizacao(geo);
  assert.equal(l.latitude, -16.67);
  assert.equal(l.longitude, -49.29);
  assert.equal(l.precisaoMetros, 25);
  assert.equal(l.obtidaEm.toISOString(), '2026-12-29T17:00:00.000Z');
  assert.equal(opcoesRecebidas.enableHighAccuracy, true);
  assert.equal(opcoesRecebidas.timeout, 20000);
});

test('obterLocalizacao sem suporte no navegador vira LOCALIZACAO_INDISPONIVEL', async () => {
  await assert.rejects(obterLocalizacao(null), (e) => e instanceof ErroApp && e.codigo === 'LOCALIZACAO_INDISPONIVEL');
});

test('obterLocalizacao converte a recusa do usuário', async () => {
  const geo = { getCurrentPosition: (_ok, falha) => falha({ code: 1, message: 'User denied Geolocation' }) };
  await assert.rejects(obterLocalizacao(geo), (e) => e.codigo === 'LOCALIZACAO_NEGADA' && e.detalhes.mensagemNavegador === 'User denied Geolocation');
});

test('converterErroLocalizacao: posição indisponível, tempo esgotado e código desconhecido', () => {
  assert.equal(converterErroLocalizacao({ code: 2 }).codigo, 'LOCALIZACAO_INDISPONIVEL');
  const tempo = converterErroLocalizacao({ code: 3, message: 'Timeout expired' });
  assert.equal(tempo.codigo, 'LOCALIZACAO_INDISPONIVEL');
  assert.match(tempo.explicacao, /20 segundos/);
  assert.match(converterErroLocalizacao({ code: 99, message: 'estranho' }).explicacao, /estranho/);
  assert.equal(converterErroLocalizacao(undefined).codigo, 'LOCALIZACAO_INDISPONIVEL');
});
