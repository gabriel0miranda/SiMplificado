# Tarefa 08 — Modelos de exibição

## Objetivo

Criar dois módulos puros que preparam os dados para as telas, deixando o código de interface (tarefas 12 e 14) só com o trabalho de desenhar:

1. `js/modeloPrevisoes.js` — `montarItensDaLista(previsoes)` ordena as linhas pela chegada mais próxima e prepara os textos de cada chegada.
2. `js/modeloMapa.js` — `montarResumoPosicao(posicao)` prepara o título e a tabela de dados do ônibus; `linkOpenStreetMap(lat, lon)` gera um link externo para as coordenadas.

## Pré-requisitos

- Tarefas 04, 05 e 06 concluídas.

## Especificação

Cada item de `montarItensDaLista` tem `chave`, `linha`, `destino`, `semChegadas` e `chegadas`. Cada chegada tem `rotulo` (`'Próximo'` ou `'Seguinte'`), `tempoTexto`, `horaTexto`, `qualidade`, `qualidadeTexto`, `numeroOnibus`, `podeLocalizar` e `motivoSemLocalizacao`.

Regra de honestidade: uma chegada sem número de ônibus (`numeroOnibus === null`) não pode ser localizada no mapa, e `motivoSemLocalizacao` explica o porquê. Não esconda essa chegada.

Ordenação: menor `proximo.minutos` primeiro; linhas sem previsão vão para o fim; empate desempata pelo número da linha. A função não pode alterar a lista recebida.

## Arquivos desta tarefa

### Arquivo: `js/modeloPrevisoes.js` (criar)

```js
import { formatarMinutos, formatarHoraDoServidor, descreverQualidade } from './formatar.js';

function motivoSemLocalizacao(chegada) {
  if (chegada.numeroOnibus !== null) return null;
  if (chegada.qualidade === 'tabela-horaria') {
    return 'Previsão pela tabela horária: o servidor não indicou qual ônibus fará esta viagem, então não há o que localizar.';
  }
  return 'O servidor não informou o número do ônibus desta viagem, então não é possível localizá-lo.';
}

function montarChegada(rotulo, chegada) {
  return {
    rotulo,
    tempoTexto: formatarMinutos(chegada.minutos),
    horaTexto: formatarHoraDoServidor(chegada.horaPrevista),
    qualidade: chegada.qualidade,
    qualidadeTexto: descreverQualidade(chegada.qualidade, chegada.qualidadeTexto),
    numeroOnibus: chegada.numeroOnibus,
    podeLocalizar: chegada.numeroOnibus !== null,
    motivoSemLocalizacao: motivoSemLocalizacao(chegada),
  };
}

function minutosParaOrdenar(previsao) {
  const m = previsao.proximo ? previsao.proximo.minutos : null;
  return m === null ? Number.POSITIVE_INFINITY : m;
}

export function montarItensDaLista(previsoes) {
  const ordenadas = [...previsoes].sort((a, b) => {
    const diferenca = minutosParaOrdenar(a) - minutosParaOrdenar(b);
    if (diferenca !== 0 && !Number.isNaN(diferenca)) return diferenca;
    return a.linha.localeCompare(b.linha);
  });
  return ordenadas.map((p, indice) => {
    const chegadas = [];
    if (p.proximo) chegadas.push(montarChegada('Próximo', p.proximo));
    if (p.seguinte) chegadas.push(montarChegada('Seguinte', p.seguinte));
    return {
      chave: `${p.linha}-${indice}`,
      linha: p.linha,
      destino: p.destino,
      chegadas,
      semChegadas: chegadas.length === 0,
    };
  });
}
```

### Arquivo: `js/modeloMapa.js` (criar)

```js
import { formatarMinutos, formatarHoraDoServidor } from './formatar.js';

export function linkOpenStreetMap(latitude, longitude) {
  return `https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}#map=17/${latitude}/${longitude}`;
}

export function montarResumoPosicao(posicao) {
  let acessivel = 'não informado';
  if (posicao.acessivel === true) acessivel = 'sim';
  if (posicao.acessivel === false) acessivel = 'não';
  const hora = formatarHoraDoServidor(posicao.horaPrevista);
  const tempo = formatarMinutos(posicao.minutos);
  return {
    titulo: `Ônibus ${posicao.numeroOnibus || 'sem número'} — linha ${posicao.linha || '?'}`,
    campos: [
      { rotulo: 'Destino', valor: posicao.destino || 'não informado' },
      { rotulo: 'Itinerário', valor: posicao.itinerario || 'não informado' },
      { rotulo: 'Chegada prevista no ponto', valor: hora ? `${tempo} (às ${hora})` : tempo },
      { rotulo: 'Situação informada pela RMTC', valor: posicao.situacao || 'não informada' },
      { rotulo: 'Acessível', valor: acessivel },
      { rotulo: 'Coordenadas', valor: `${posicao.latitude}, ${posicao.longitude}` },
    ],
    linkMapaExterno: linkOpenStreetMap(posicao.latitude, posicao.longitude),
  };
}
```

### Arquivo: `tests/modeloPrevisoes.test.js` (criar)

```js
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
```

### Arquivo: `tests/modeloMapa.test.js` (criar)

```js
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
