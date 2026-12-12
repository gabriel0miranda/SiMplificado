# Tarefa 05 — API: posição do ônibus

## Objetivo

Acrescentar a `js/api.js` a consulta da posição de um ônibus (latitude e longitude), com validação das coordenadas.

## Pré-requisitos

- Tarefa 04 concluída.
- Leia a seção "recuperarposicao" de `docs/api-simapp.md`.

## Especificação

`normalizarPosicao(json)` verifica o envelope, exige `data` com pelo menos um item, lê o primeiro item e devolve:

```js
{
  numeroOnibus: string | null,
  linha: string | null,
  itinerario: string | null,
  destino: string | null,
  latitude: number,
  longitude: number,
  situacao: string | null,   // ex.: "Atrasado", exatamente como veio
  acessivel: boolean | null, // 1 → true, 0 → false, outro → null
  horaPrevista: string | null,
  minutos: number | null,
}
```

Coordenadas são inválidas, e lançam `POSICAO_INVALIDA`, quando: não são números; estão fora de −90..90 (latitude) ou −180..180 (longitude); ou são exatamente `0, 0`.

`buscarPosicao(numeroPonto, numeroOnibus, opcoes)` envia `qryIdPontoParada` e `qryIdVeiculo` (a API exige os dois).

## Arquivos desta tarefa

### Arquivo: `js/api.js` (acrescentar ao final do arquivo)

```js

export function normalizarPosicao(json) {
  verificarEnvelope(json, 'posicao');
  if (!Array.isArray(json.data) || json.data.length === 0) {
    throw criarErro('RESPOSTA_INVALIDA', { operacao: 'posicao', motivo: 'campo "data" vazio ou ausente' });
  }
  const v = json.data[0] || {};
  const posicao = v.Posicao || {};
  const latitude = numeroOuNulo(posicao.Latitude);
  const longitude = numeroOuNulo(posicao.Longitude);
  if (latitude === null || longitude === null) {
    throw criarErro('POSICAO_INVALIDA', { operacao: 'posicao', motivo: 'latitude ou longitude ausente' });
  }
  if (latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
    throw criarErro('POSICAO_INVALIDA', { operacao: 'posicao', motivo: `coordenada fora do intervalo: ${latitude}, ${longitude}` });
  }
  if (latitude === 0 && longitude === 0) {
    throw criarErro('POSICAO_INVALIDA', { operacao: 'posicao', motivo: 'coordenada 0, 0' });
  }
  const linha = v.Linha || {};
  const destino = v.Destino || {};
  const previsao = v.Previsao || {};
  let acessivel = null;
  if (v.Acessivel === 1 || v.Acessivel === true) acessivel = true;
  if (v.Acessivel === 0 || v.Acessivel === false) acessivel = false;
  return {
    numeroOnibus: textoOuNulo(v.Numero),
    linha: textoOuNulo(linha.LinhaNumero),
    itinerario: textoOuNulo(linha.LinhaItinerario),
    destino: textoOuNulo(destino.DestinoNome),
    latitude,
    longitude,
    situacao: textoOuNulo(v.Situacao),
    acessivel,
    horaPrevista: textoOuNulo(previsao.HoraChegadaPrevista),
    minutos: numeroOuNulo(previsao.PrevisaoChegada),
  };
}

export async function buscarPosicao(numeroPonto, numeroOnibus, opcoes = {}) {
  const json = await postarFormulario(
    URL_BASE_API + CAMINHO_POSICAO,
    { qryIdPontoParada: numeroPonto, qryIdVeiculo: numeroOnibus },
    { ...opcoes, operacao: 'posicao' },
  );
  return normalizarPosicao(json);
}
```

Não altere nada do que já existe em `js/api.js`; apenas acrescente o bloco acima depois da última linha.

### Arquivo: `tests/api-posicao.test.js` (criar)

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  normalizarPosicao, buscarPosicao,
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
test('normalizarPosicao com a resposta real do ônibus 50500', () => {
  const p = normalizarPosicao(fixture('posicao-ok.json'));
  assert.deepEqual(p, {
    numeroOnibus: '50500',
    linha: '022',
    itinerario: 'Terminal Garavelo / T. Bandeiras / Campinas / Via Av. da Paz',
    destino: 'T GARAVELO',
    latitude: -16.67078968,
    longitude: -49.29376015,
    situacao: 'Atrasado',
    acessivel: true,
    horaPrevista: '2026-12-11T22:30:18-03:00',
    minutos: 3,
  });
});

test('normalizarPosicao: coordenadas inválidas viram POSICAO_INVALIDA', () => {
  const base = fixture('posicao-ok.json');
  const casos = [{}, { Latitude: 0, Longitude: 0 }, { Latitude: -95, Longitude: -49 }, { Latitude: '-16.6', Longitude: '-49.2' }];
  for (const Posicao of casos) {
    const json = { ...base, data: [{ ...base.data[0], Posicao }] };
    assert.throws(() => normalizarPosicao(json), (e) => e.codigo === 'POSICAO_INVALIDA', JSON.stringify(Posicao));
  }
});

test('normalizarPosicao: data vazia é RESPOSTA_INVALIDA', () => {
  assert.throws(() => normalizarPosicao({ status: 'true', data: [] }), (e) => e.codigo === 'RESPOSTA_INVALIDA');
});

test('buscarPosicao chama a rota certa com ponto e ônibus', async () => {
  const registro = [];
  const p = await buscarPosicao('954', '50500', { fetchFn: fetchQueResponde(fixture('posicao-ok.json'), registro), estaOnline: online });
  assert.equal(p.numeroOnibus, '50500');
  assert.equal(registro[0].url, 'https://simapp.rmtcgoiania.com.br/veiculo/recuperarposicao');
  assert.equal(registro[0].body, 'qryIdPontoParada=954&qryIdVeiculo=50500');
});

test('buscarPosicao: ônibus sem posição propaga API_RECUSOU', async () => {
  await assert.rejects(
    buscarPosicao('954', '20660', { fetchFn: fetchQueResponde(fixture('posicao-indisponivel.json')), estaOnline: online }),
    (e) => e.codigo === 'API_RECUSOU' && e.detalhes.operacao === 'posicao',
  );
});
```

## Verificação

```sh
npm test
```

Resultado esperado: `ℹ fail 0`.

## Critérios de aceite

- [ ] O conteúdo anterior de `js/api.js` continua igual.
- [ ] `npm test` termina sem falhas.

## Ao terminar

1. Rode `npm test` uma última vez e confirme que nenhum teste falha.
2. Marque esta tarefa como concluída em `plano/PROGRESSO.md`, trocando `[ ]` por `[x]` na linha dela.
3. Responda com um resumo curto: arquivos criados ou alterados e o resultado da verificação.
