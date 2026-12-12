# Tarefa 07 — Rotas por hash

## Objetivo

Criar `js/rotas.js`, que traduz o trecho da URL depois do `#` (o *hash*) na tela que deve aparecer. Usar o hash permite que o botão "voltar" do celular funcione e que o usuário salve o link de um ponto, sem precisar de servidor.

## Especificação

| Hash | Resultado de `lerRota(hash)` |
|---|---|
| vazio, `#` ou `#/` | `{ tela: 'busca' }` |
| `#/ponto/954` | `{ tela: 'previsoes', ponto: '954' }` |
| `#/ponto/954/onibus/50500` | `{ tela: 'mapa', ponto: '954', onibus: '50500' }` |
| qualquer outro | `{ tela: 'desconhecida', hash }` |

Números de ponto e de ônibus precisam ser só algarismos. Também exporta `linkBusca()`, `linkPrevisoes(ponto)` e `linkMapa(ponto, onibus)`, que fazem o caminho inverso.

## Arquivos desta tarefa

### Arquivo: `js/rotas.js` (criar)

```js
const SO_ALGARISMOS = /^[0-9]+$/;

export function lerRota(hash) {
  const texto = String(hash ?? '');
  if (texto === '' || texto === '#' || texto === '#/') return { tela: 'busca' };
  const partes = texto.replace(/^#\/?/, '').split('/').filter((p) => p !== '');
  if (partes.length === 2 && partes[0] === 'ponto' && SO_ALGARISMOS.test(partes[1])) {
    return { tela: 'previsoes', ponto: partes[1] };
  }
  if (partes.length === 4 && partes[0] === 'ponto' && SO_ALGARISMOS.test(partes[1])
    && partes[2] === 'onibus' && SO_ALGARISMOS.test(partes[3])) {
    return { tela: 'mapa', ponto: partes[1], onibus: partes[3] };
  }
  return { tela: 'desconhecida', hash: texto };
}

export function linkBusca() {
  return '#/';
}

export function linkPrevisoes(ponto) {
  return `#/ponto/${encodeURIComponent(ponto)}`;
}

export function linkMapa(ponto, onibus) {
  return `#/ponto/${encodeURIComponent(ponto)}/onibus/${encodeURIComponent(onibus)}`;
}
```

### Arquivo: `tests/rotas.test.js` (criar)

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lerRota, linkBusca, linkPrevisoes, linkMapa } from '../js/rotas.js';

test('tela de busca', () => {
  for (const h of ['', '#', '#/', undefined]) {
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
  for (const h of ['#/ponto/abc', '#/ponto', '#/onibus/1', '#/ponto/954/onibus/x', '#/qualquer/coisa/aqui']) {
    assert.deepEqual(lerRota(h), { tela: 'desconhecida', hash: h }, h);
  }
});

test('links geram rotas que lerRota entende', () => {
  assert.equal(linkBusca(), '#/');
  assert.equal(linkPrevisoes('954'), '#/ponto/954');
  assert.equal(linkMapa('954', '50500'), '#/ponto/954/onibus/50500');
  assert.deepEqual(lerRota(linkMapa('954', '50500')), { tela: 'mapa', ponto: '954', onibus: '50500' });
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
