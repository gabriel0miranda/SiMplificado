import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { normalizarPrevisoes } from '../js/api.js';
import { montarItensDaLista } from '../js/modeloPrevisoes.js';

const real = normalizarPrevisoes(JSON.parse(readFileSync(new URL('./fixtures/previsoes-ok.json', import.meta.url), 'utf8')));

test('ordena pela chegada mais próxima e desempata pela linha', () => {
  const itens = montarItensDaLista(real);
  assert.deepEqual(itens.map((i) => i.linha), ['022', '305', '005', '174', '010', '014', '938']);
});

test('não altera a lista recebida', () => {
  const copia = JSON.stringify(real);
  montarItensDaLista(real);
  assert.equal(JSON.stringify(real), copia);
});

test('monta as chegadas com textos prontos', () => {
  const itens = montarItensDaLista(real);
  const l022 = itens.find((i) => i.linha === '022');
  assert.equal(l022.destino, 'T GARAVELO');
  assert.equal(l022.chegadas.length, 2);
  assert.deepEqual(l022.chegadas[0], {
    rotulo: 'Próximo',
    tempoTexto: '3 min',
    horaTexto: '22:30',
    qualidade: 'tempo-real',
    qualidadeTexto: 'Tempo real: estimativa calculada a partir da posição atual do ônibus.',
    numeroOnibus: '50500',
    podeLocalizar: true,
    motivoSemLocalizacao: null,
  });
  assert.equal(l022.chegadas[1].rotulo, 'Seguinte');
});

test('tabela horária sem ônibus não pode ser localizada e explica o motivo', () => {
  const l014 = montarItensDaLista(real).find((i) => i.linha === '014');
  const seguinte = l014.chegadas[1];
  assert.equal(seguinte.podeLocalizar, false);
  assert.equal(seguinte.numeroOnibus, null);
  assert.match(seguinte.motivoSemLocalizacao, /tabela horária/);
  assert.equal(seguinte.tempoTexto, '1 h 23 min');
});

test('linha sem nenhuma chegada fica marcada e vai para o fim', () => {
  const itens = montarItensDaLista([
    { linha: '999', destino: 'X', proximo: null, seguinte: null },
    { linha: '001', destino: 'Y', proximo: { qualidade: 'tempo-real', qualidadeTexto: 'Tempo Real', numeroOnibus: '1', horaPlanejada: null, horaPrevista: null, minutos: 5 }, seguinte: null },
  ]);
  assert.deepEqual(itens.map((i) => i.linha), ['001', '999']);
  assert.equal(itens[1].semChegadas, true);
  assert.deepEqual(itens[1].chegadas, []);
});

test('lista vazia gera lista vazia', () => {
  assert.deepEqual(montarItensDaLista([]), []);
});
