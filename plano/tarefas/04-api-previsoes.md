# Tarefa 04 — API: previsões de chegada

## Objetivo

Criar `js/api.js` com a consulta de previsões de um ponto e a **normalização** da resposta. Normalizar significa converter o JSON da RMTC (campos em português com iniciais maiúsculas, valores às vezes estranhos) num formato interno previsível, validando cada campo.

## Pré-requisitos

- Tarefas 02 e 03 concluídas.
- Leia a seção "previsaochegada" de `docs/api-simapp.md` para entender os campos.

## Especificação

`verificarEnvelope(json, operacao)`: toda resposta da API tem `status` e `mensagem`. Se `status` for `"true"` (ou `true`), retorna sem fazer nada. Qualquer outro valor lança `API_RECUSOU`, guardando `statusServidor` e `mensagemServidor`. Sem o campo `status`, lança `RESPOSTA_INVALIDA`.

`normalizarChegada(bruta)` devolve `null` se `bruta` não for objeto; senão devolve:

```js
{
  qualidade: 'tempo-real' | 'tabela-horaria' | 'desconhecida',
  qualidadeTexto: string,        // texto original, ex.: "Tabela Horária"
  numeroOnibus: string | null,   // "0" ou vazio viram null
  horaPlanejada: string | null,  // ISO 8601 como veio da API
  horaPrevista: string | null,
  minutos: number | null,        // PrevisaoChegada; null se não for número
}
```

`normalizarPrevisoes(json)` verifica o envelope, exige que `data` seja lista e devolve uma lista de `{ linha, destino, proximo, seguinte }`. Item sem `Linha` lança `RESPOSTA_INVALIDA`. Lista vazia é válida e devolve `[]`.

`buscarPrevisoes(numeroPonto, opcoes)` chama `postarFormulario` com o campo `qryIdPontoParada` e devolve `normalizarPrevisoes(...)`.

## Arquivos desta tarefa

### Arquivo: `js/api.js` (criar)

```js
import { criarErro } from './erros.js';
import { postarFormulario } from './http.js';
import { URL_BASE_API, CAMINHO_PREVISOES, CAMINHO_POSICAO } from './config.js';

export function verificarEnvelope(json, operacao) {
  if (typeof json.status !== 'string' && typeof json.status !== 'boolean') {
    throw criarErro('RESPOSTA_INVALIDA', { operacao, motivo: 'campo "status" ausente' });
  }
  if (json.status === 'true' || json.status === true) return;
  throw criarErro('API_RECUSOU', {
    operacao,
    statusServidor: String(json.status),
    mensagemServidor: typeof json.mensagem === 'string' ? json.mensagem : '',
  });
}

function textoOuNulo(valor) {
  if (valor === null || valor === undefined) return null;
  const texto = String(valor).trim();
  return texto === '' ? null : texto;
}

function numeroOuNulo(valor) {
  return typeof valor === 'number' && Number.isFinite(valor) ? valor : null;
}

function classificarQualidade(texto) {
  if (texto === 'Tempo Real') return 'tempo-real';
  if (texto === 'Tabela Horária') return 'tabela-horaria';
  return 'desconhecida';
}

export function normalizarChegada(bruta) {
  if (bruta === null || typeof bruta !== 'object' || Array.isArray(bruta)) return null;
  const qualidadeTexto = textoOuNulo(bruta.Qualidade) || '';
  const numero = textoOuNulo(bruta.NumeroOnibus);
  return {
    qualidade: classificarQualidade(qualidadeTexto),
    qualidadeTexto,
    numeroOnibus: numero === '0' ? null : numero,
    horaPlanejada: textoOuNulo(bruta.HoraChegadaPlanejada),
    horaPrevista: textoOuNulo(bruta.HoraChegadaPrevista),
    minutos: numeroOuNulo(bruta.PrevisaoChegada),
  };
}

export function normalizarPrevisoes(json) {
  verificarEnvelope(json, 'previsoes');
  if (!Array.isArray(json.data)) {
    throw criarErro('RESPOSTA_INVALIDA', { operacao: 'previsoes', motivo: 'campo "data" não é uma lista' });
  }
  return json.data.map((item, indice) => {
    if (item === null || typeof item !== 'object') {
      throw criarErro('RESPOSTA_INVALIDA', { operacao: 'previsoes', motivo: `item ${indice} não é um objeto` });
    }
    const linha = textoOuNulo(item.Linha);
    if (linha === null) {
      throw criarErro('RESPOSTA_INVALIDA', { operacao: 'previsoes', motivo: `item ${indice} sem o campo "Linha"` });
    }
    return {
      linha,
      destino: textoOuNulo(item.Destino) || 'destino não informado',
      proximo: normalizarChegada(item.Proximo),
      seguinte: normalizarChegada(item.Seguinte),
    };
  });
}

export async function buscarPrevisoes(numeroPonto, opcoes = {}) {
  const json = await postarFormulario(
    URL_BASE_API + CAMINHO_PREVISOES,
    { qryIdPontoParada: numeroPonto },
    { ...opcoes, operacao: 'previsoes' },
  );
  return normalizarPrevisoes(json);
}
```

A importação de `CAMINHO_POSICAO` ainda não é usada; ela será usada na tarefa 05. Mantenha-a.

### Arquivo: `tests/api-previsoes.test.js` (criar)

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  verificarEnvelope, normalizarChegada, normalizarPrevisoes, buscarPrevisoes,
} from '../js/api.js';

function fixture(nome) {
  return JSON.parse(readFileSync(new URL(`./fixtures/${nome}`, import.meta.url), 'utf8'));
}

function fetchQueResponde(objeto, registro) {
  return async (url, init) => {
    if (registro) registro.push({ url, body: init.body });
    return { ok: true, status: 200, text: async () => JSON.stringify(objeto) };
  };
}

const online = () => true;

test('verificarEnvelope aceita status "true" e true', () => {
  verificarEnvelope({ status: 'true' }, 'x');
  verificarEnvelope({ status: true }, 'x');
});

test('verificarEnvelope: status "erro" vira API_RECUSOU com a mensagem', () => {
  assert.throws(
    () => verificarEnvelope(fixture('previsoes-ponto-inexistente.json'), 'previsoes'),
    (e) => e.codigo === 'API_RECUSOU'
      && e.detalhes.statusServidor === 'erro'
      && e.detalhes.mensagemServidor === 'O ponto de parada informada não existe',
  );
});

test('verificarEnvelope: status "false" vira API_RECUSOU', () => {
  assert.throws(
    () => verificarEnvelope(fixture('posicao-indisponivel.json'), 'posicao'),
    (e) => e.codigo === 'API_RECUSOU' && /posição deste veículo/.test(e.explicacao),
  );
});

test('verificarEnvelope: sem status vira RESPOSTA_INVALIDA', () => {
  assert.throws(() => verificarEnvelope({ data: [] }, 'x'), (e) => e.codigo === 'RESPOSTA_INVALIDA');
});

test('normalizarChegada: tempo real', () => {
  const c = normalizarChegada({
    Qualidade: 'Tempo Real', NumeroOnibus: '50500',
    HoraChegadaPlanejada: '2026-12-11T22:21:33-03:00',
    HoraChegadaPrevista: '2026-12-11T22:30:18-03:00', PrevisaoChegada: 3,
  });
  assert.deepEqual(c, {
    qualidade: 'tempo-real', qualidadeTexto: 'Tempo Real', numeroOnibus: '50500',
    horaPlanejada: '2026-12-11T22:21:33-03:00', horaPrevista: '2026-12-11T22:30:18-03:00', minutos: 3,
  });
});

test('normalizarChegada: tabela horária com ônibus "0" fica sem número', () => {
  const c = normalizarChegada({ Qualidade: 'Tabela Horária', NumeroOnibus: '0', PrevisaoChegada: 83 });
  assert.equal(c.qualidade, 'tabela-horaria');
  assert.equal(c.numeroOnibus, null);
  assert.equal(c.minutos, 83);
  assert.equal(c.horaPrevista, null);
});

test('normalizarChegada: valores estranhos', () => {
  assert.equal(normalizarChegada(undefined), null);
  assert.equal(normalizarChegada(null), null);
  const c = normalizarChegada({ Qualidade: 'Outra', PrevisaoChegada: '5' });
  assert.equal(c.qualidade, 'desconhecida');
  assert.equal(c.qualidadeTexto, 'Outra');
  assert.equal(c.minutos, null);
  assert.equal(c.numeroOnibus, null);
});

test('normalizarPrevisoes com a resposta real do ponto 954', () => {
  const lista = normalizarPrevisoes(fixture('previsoes-ok.json'));
  assert.equal(lista.length, 7);
  assert.equal(lista[0].linha, '005');
  assert.equal(lista[0].destino, 'T GARAVELO');
  assert.equal(lista[0].proximo.numeroOnibus, '50462');
  assert.equal(lista[0].seguinte, null);
  const l014 = lista.find((p) => p.linha === '014');
  assert.equal(l014.seguinte.qualidade, 'tabela-horaria');
  assert.equal(l014.seguinte.numeroOnibus, null);
});

test('normalizarPrevisoes: lista vazia é válida', () => {
  assert.deepEqual(normalizarPrevisoes(fixture('previsoes-vazia.json')), []);
});

test('normalizarPrevisoes: data ausente ou item sem Linha é RESPOSTA_INVALIDA', () => {
  assert.throws(() => normalizarPrevisoes({ status: 'true' }), (e) => e.codigo === 'RESPOSTA_INVALIDA');
  assert.throws(
    () => normalizarPrevisoes({ status: 'true', data: [{ Destino: 'X' }] }),
    (e) => e.codigo === 'RESPOSTA_INVALIDA' && /Linha/.test(e.detalhes.motivo),
  );
});

test('buscarPrevisoes chama a rota certa com o número do ponto', async () => {
  const registro = [];
  const lista = await buscarPrevisoes('954', { fetchFn: fetchQueResponde(fixture('previsoes-ok.json'), registro), estaOnline: online });
  assert.equal(lista.length, 7);
  assert.equal(registro[0].url, 'https://simapp.rmtcgoiania.com.br/pontoparada/previsaochegada');
  assert.equal(registro[0].body, 'qryIdPontoParada=954');
});
```

## Verificação

```sh
npm test
```

Resultado esperado: `ℹ fail 0`.

## Critérios de aceite

- [ ] `js/api.js` não contém `normalizarPosicao` nem `buscarPosicao` (são da tarefa 05).
- [ ] `npm test` termina sem falhas.

## Ao terminar

1. Rode `npm test` uma última vez e confirme que nenhum teste falha.
2. Marque esta tarefa como concluída em `plano/PROGRESSO.md`, trocando `[ ]` por `[x]` na linha dela.
3. Responda com um resumo curto: arquivos criados ou alterados e o resultado da verificação.
