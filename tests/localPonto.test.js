import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  encontrarPonto, distanciaEmMetros, formatarDistancia, lerPontoGuardado, guardarPonto,
} from '../js/localPonto.js';

function armazenamentoFalso(inicial = {}) {
  const dados = { ...inicial };
  return {
    dados,
    getItem: (c) => (c in dados ? dados[c] : null),
    setItem: (c, v) => { dados[c] = String(v); },
    removeItem: (c) => { delete dados[c]; },
  };
}

const ponto954 = { numeroPonto: '954', endereco: 'Avenida 24 De Outubro', latitude: -16.669711, longitude: -49.289261 };

test('encontrarPonto compara o número como texto', () => {
  const lista = [{ numeroPonto: '953' }, ponto954];
  assert.equal(encontrarPonto(lista, 954), ponto954);
  assert.equal(encontrarPonto(lista, '954'), ponto954);
  assert.equal(encontrarPonto(lista, '1'), null);
  assert.equal(encontrarPonto([], '954'), null);
});

test('distanciaEmMetros entre o ônibus 50500 gravado e o ponto 954', () => {
  const metros = distanciaEmMetros(-16.67078968, -49.29376015, -16.669711, -49.289261);
  assert.ok(metros > 480 && metros < 500, `distância calculada: ${metros}`);
  assert.equal(distanciaEmMetros(-16.6, -49.2, -16.6, -49.2), 0);
});

test('formatarDistancia', () => {
  assert.equal(formatarDistancia(0), '0 m');
  assert.equal(formatarDistancia(486.4), '490 m');
  assert.equal(formatarDistancia(999), '1000 m');
  assert.equal(formatarDistancia(1000), '1,0 km');
  assert.equal(formatarDistancia(1234), '1,2 km');
  assert.equal(formatarDistancia(Number.NaN), 'distância desconhecida');
  assert.equal(formatarDistancia(-1), 'distância desconhecida');
});

test('guardarPonto e lerPontoGuardado', () => {
  const a = armazenamentoFalso();
  assert.equal(lerPontoGuardado(a, '954'), null);
  guardarPonto(a, { ...ponto954, Linhas: ['não deve ser guardado'] });
  assert.deepEqual(JSON.parse(a.dados['simplificado:ponto:954']), ponto954);
  assert.deepEqual(lerPontoGuardado(a, '954'), ponto954);
  assert.equal(lerPontoGuardado(a, '953'), null);
});

test('lerPontoGuardado apaga registro corrompido ou de outro ponto', () => {
  const a = armazenamentoFalso({
    'simplificado:ponto:1': '{quebrado',
    'simplificado:ponto:2': JSON.stringify({ ...ponto954 }),
    'simplificado:ponto:3': JSON.stringify({ numeroPonto: '3', latitude: 'x', longitude: 1 }),
  });
  assert.equal(lerPontoGuardado(a, '1'), null);
  assert.equal(lerPontoGuardado(a, '2'), null);
  assert.equal(lerPontoGuardado(a, '3'), null);
  assert.deepEqual(a.dados, {});
});
