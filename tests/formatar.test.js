import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatarMinutos, formatarHoraDoServidor, formatarHoraLocal, descreverQualidade } from '../js/formatar.js';

test('formatarMinutos', () => {
  assert.equal(formatarMinutos(0), 'chegando');
  assert.equal(formatarMinutos(1), '1 min');
  assert.equal(formatarMinutos(37), '37 min');
  assert.equal(formatarMinutos(60), '1 h');
  assert.equal(formatarMinutos(83), '1 h 23 min');
  assert.equal(formatarMinutos(null), 'sem previsão');
  assert.equal(formatarMinutos(undefined), 'sem previsão');
  assert.equal(formatarMinutos('5'), 'sem previsão');
  assert.equal(formatarMinutos(-2), 'sem previsão');
  assert.equal(formatarMinutos(NaN), 'sem previsão');
});

test('formatarHoraDoServidor usa o horário de Goiânia escrito na resposta', () => {
  assert.equal(formatarHoraDoServidor('2026-12-11T22:53:32-03:00'), '22:53');
  assert.equal(formatarHoraDoServidor('2026-12-12T00:05:00-03:00'), '00:05');
  assert.equal(formatarHoraDoServidor(null), null);
  assert.equal(formatarHoraDoServidor('ontem'), null);
});

test('formatarHoraLocal', () => {
  assert.equal(formatarHoraLocal(new Date(2026, 11, 12, 7, 5, 9)), '07:05:09');
  assert.equal(formatarHoraLocal(new Date('invalida')), '??:??:??');
  assert.equal(formatarHoraLocal(null), '??:??:??');
});

test('descreverQualidade', () => {
  assert.match(descreverQualidade('tempo-real', 'Tempo Real'), /^Tempo real/);
  assert.match(descreverQualidade('tabela-horaria', 'Tabela Horária'), /sem localização do ônibus/);
  assert.match(descreverQualidade('desconhecida', 'Estimada'), /"Estimada"/);
  assert.match(descreverQualidade('desconhecida', ''), /nenhum/);
});
