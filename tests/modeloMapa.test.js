import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { normalizarPosicao } from '../js/api.js';
import { montarResumoPosicao, linkOpenStreetMap } from '../js/modeloMapa.js';

const real = normalizarPosicao(JSON.parse(readFileSync(new URL('./fixtures/posicao-ok.json', import.meta.url), 'utf8')));

test('linkOpenStreetMap', () => {
  assert.equal(
    linkOpenStreetMap(-16.67078968, -49.29376015),
    'https://www.openstreetmap.org/?mlat=-16.67078968&mlon=-49.29376015#map=17/-16.67078968/-49.29376015',
  );
});

test('resumo da posição real', () => {
  const r = montarResumoPosicao(real);
  assert.equal(r.titulo, 'Ônibus 50500 — linha 022');
  assert.deepEqual(r.campos, [
    { rotulo: 'Destino', valor: 'T GARAVELO' },
    { rotulo: 'Itinerário', valor: 'Terminal Garavelo / T. Bandeiras / Campinas / Via Av. da Paz' },
    { rotulo: 'Chegada prevista no ponto', valor: '3 min (às 22:30)' },
    { rotulo: 'Situação informada pela RMTC', valor: 'Atrasado' },
    { rotulo: 'Acessível', valor: 'sim' },
    { rotulo: 'Coordenadas', valor: '-16.67078968, -49.29376015' },
  ]);
  assert.equal(r.linkMapaExterno, linkOpenStreetMap(-16.67078968, -49.29376015));
});

test('campos ausentes aparecem como não informados', () => {
  const r = montarResumoPosicao({
    numeroOnibus: null, linha: null, itinerario: null, destino: null,
    latitude: -16.6, longitude: -49.2, situacao: null, acessivel: null, horaPrevista: null, minutos: null,
  });
  assert.equal(r.titulo, 'Ônibus sem número — linha ?');
  assert.equal(r.campos[0].valor, 'não informado');
  assert.equal(r.campos[2].valor, 'sem previsão');
  assert.equal(r.campos[3].valor, 'não informada');
  assert.equal(r.campos[4].valor, 'não informado');
});
