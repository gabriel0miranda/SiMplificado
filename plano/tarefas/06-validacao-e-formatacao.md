# Tarefa 06 — Validação do número do ponto e formatação de textos

## Objetivo

Criar dois módulos puros (sem navegador):

1. `js/validacao.js` — verifica o que o usuário digitou no campo do ponto e explica o problema quando o valor é inválido.
2. `js/formatar.js` — transforma números e horários em textos para a tela.

## Pré-requisitos

- Nenhuma dependência de outras tarefas além da 01.

## Especificação

`validarNumeroPonto(texto)` remove espaços das pontas e devolve `{ ok: true, valor }` ou `{ ok: false, motivo }`. Regras: vazio é inválido; só algarismos 0–9; no máximo 10 algarismos. Zeros à esquerda são mantidos, porque não sabemos se a API os ignora.

`formatarMinutos(minutos)`: `0` → `"chegando"`; menos de 60 → `"N min"`; 60 ou mais → `"H h"` ou `"H h M min"`; valor que não é número, negativo ou `NaN` → `"sem previsão"`.

`formatarHoraDoServidor(textoIso)`: devolve `"HH:MM"` lido diretamente do texto ISO (o horário de Goiânia escrito pela API), sem converter fuso. Texto inválido → `null`.

`formatarHoraLocal(data)`: `"HH:MM:SS"` no relógio do aparelho; data inválida → `"??:??:??"`.

`descreverQualidade(qualidade, qualidadeTexto)`: frase que explica ao usuário de onde vem a previsão.

## Arquivos desta tarefa

### Arquivo: `js/validacao.js` (criar)

```js
export const MAXIMO_ALGARISMOS = 10;

export function validarNumeroPonto(texto) {
  const limpo = String(texto ?? '').trim();
  if (limpo === '') {
    return { ok: false, motivo: 'Digite o número do ponto de ônibus.' };
  }
  if (!/^[0-9]+$/.test(limpo)) {
    return { ok: false, motivo: 'O número do ponto deve ter apenas algarismos (0 a 9), sem letras, espaços ou símbolos.' };
  }
  if (limpo.length > MAXIMO_ALGARISMOS) {
    return { ok: false, motivo: `O número do ponto tem mais de ${MAXIMO_ALGARISMOS} algarismos. Confira se digitou certo.` };
  }
  return { ok: true, valor: limpo };
}
```

### Arquivo: `js/formatar.js` (criar)

```js
export function formatarMinutos(minutos) {
  if (typeof minutos !== 'number' || !Number.isFinite(minutos) || minutos < 0) return 'sem previsão';
  const m = Math.round(minutos);
  if (m === 0) return 'chegando';
  if (m < 60) return `${m} min`;
  const horas = Math.floor(m / 60);
  const resto = m % 60;
  return resto === 0 ? `${horas} h` : `${horas} h ${resto} min`;
}

export function formatarHoraDoServidor(textoIso) {
  if (typeof textoIso !== 'string') return null;
  const achado = /T(\d{2}):(\d{2})/.exec(textoIso);
  return achado ? `${achado[1]}:${achado[2]}` : null;
}

export function formatarHoraLocal(data) {
  if (!(data instanceof Date) || Number.isNaN(data.getTime())) return '??:??:??';
  const p = (n) => String(n).padStart(2, '0');
  return `${p(data.getHours())}:${p(data.getMinutes())}:${p(data.getSeconds())}`;
}

export function descreverQualidade(qualidade, qualidadeTexto) {
  if (qualidade === 'tempo-real') return 'Tempo real: estimativa calculada a partir da posição atual do ônibus.';
  if (qualidade === 'tabela-horaria') return 'Tabela horária: estimativa pelo horário programado, sem localização do ônibus.';
  const texto = qualidadeTexto && String(qualidadeTexto).trim() !== '' ? `"${qualidadeTexto}"` : 'nenhum';
  return `Tipo de previsão não reconhecido (o servidor informou: ${texto}).`;
}
```

### Arquivo: `tests/validacao.test.js` (criar)

```js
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
```

### Arquivo: `tests/formatar.test.js` (criar)

```js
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
```

## Verificação

```sh
npm test
```

Resultado esperado: `ℹ fail 0`.

## Critérios de aceite

- [ ] `npm test` termina sem falhas.

## Ao terminar

1. Rode `npm test` uma última vez e confirme que nenhum teste falha.
2. Marque esta tarefa como concluída em `plano/PROGRESSO.md`, trocando `[ ]` por `[x]` na linha dela.
3. Responda com um resumo curto: arquivos criados ou alterados e o resultado da verificação.
