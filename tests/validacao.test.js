import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validarNumeroPonto } from '../js/validacao.js';

test('aceita algarismos e remove espaços das pontas', () => {
  assert.deepEqual(validarNumeroPonto('954'), { ok: true, valor: '954' });
  assert.deepEqual(validarNumeroPonto('  954 '), { ok: true, valor: '954' });
  assert.deepEqual(validarNumeroPonto('0954'), { ok: true, valor: '0954' });
});

test('recusa vazio', () => {
  for (const t of ['', '   ', null, undefined]) {
    const r = validarNumeroPonto(t);
    assert.equal(r.ok, false);
    assert.match(r.motivo, /Digite o número/);
  }
});

test('recusa letras, símbolos e espaços internos', () => {
  for (const t of ['abc', '95a', '9 54', '-954', '95.4', '٣٤']) {
    const r = validarNumeroPonto(t);
    assert.equal(r.ok, false, t);
    assert.match(r.motivo, /apenas algarismos/, t);
  }
});

test('recusa mais de 10 algarismos', () => {
  assert.equal(validarNumeroPonto('1234567890').ok, true);
  const r = validarNumeroPonto('12345678901');
  assert.equal(r.ok, false);
  assert.match(r.motivo, /mais de 10/);
});
