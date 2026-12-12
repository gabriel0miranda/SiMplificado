import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lerRota, linkBusca, linkPrevisoes, linkMapa } from '../js/rotas.js';

test('tela de busca', () => {
  const cases = ['']
    .concat(['#', '#/'])
    .concat([undefined]);
  for (const h of cases) {
    assert.deepEqual(lerRota(h), { tela: 'busca' }, String(h));
  }
});

test('tela de previsões', () => {
  assert.deepEqual(lerRota('#/ponto/954'), { tela: 'previsoes', ponto: '954' });
  assert.deepEqual(lerRota('#/ponto/954/'), { tela: 'previsoes', ponto: '954' });
});

test('tela do mapa', () => {
  assert.deepEqual(lerRota('#/ponto/954/onibus/50500'), { tela: 'mapa', ponto: '954', onibus: '50500' });
});

test('rotas desconhecidas', () => {
  const cases = ['#/ponto/abc']
    .concat(['#/ponto'])
    .concat(['#/onibus/1'])
    .concat(['#/ponto/954/onibus/x'])
    .concat(['#/qualquer/coisa/aqui']);
  for (const h of cases) {
    assert.deepEqual(lerRota(h), { tela: 'desconhecida', hash: h }, h);
  }
});

test('links geram rotas que lerRota entende', () => {
  assert.equal(linkBusca(), '#/');
  assert.equal(linkPrevisoes('954'), '#/ponto/954');
  assert.equal(linkMapa('954', '50500'), '#/ponto/954/onibus/50500');
  assert.deepEqual(lerRota(linkMapa('954', '50500')), { tela: 'mapa', ponto: '954', onibus: '50500' });
});
