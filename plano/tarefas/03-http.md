# Tarefa 03 — Cliente HTTP com erros explicados

## Objetivo

Criar `js/http.js` com a função `postarFormulario(url, campos, opcoes)`, que faz um POST no formato `application/x-www-form-urlencoded` (o formato que a API do SiMapp exige) e transforma **toda** falha de rede num `ErroApp` do catálogo.

## Pré-requisitos

- Tarefa 02 concluída (`js/config.js` e `js/erros.js` existem).

## Especificação

Assinatura: `async postarFormulario(url, campos, opcoes = {})`.

Opções aceitas (todas opcionais; existem para os testes poderem simular a rede):

- `fetchFn` — função usada no lugar de `fetch`.
- `tempoLimiteMs` — padrão `TEMPO_LIMITE_MS` de `config.js`.
- `estaOnline` — função que devolve `false` quando o aparelho está sem internet. Padrão: lê `navigator.onLine`.
- `operacao` — texto que identifica a chamada nos detalhes técnicos (`'previsoes'` ou `'posicao'`).

Comportamento, nesta ordem:

1. Se `estaOnline()` devolver `false`, lança `SEM_CONEXAO` sem chamar a rede.
2. Faz o POST com `cache: 'no-store'` e um `AbortController` que cancela após `tempoLimiteMs`.
3. Erro com `name === 'AbortError'` vira `TEMPO_ESGOTADO`. Qualquer outro erro de `fetch` vira `SEM_CONEXAO`, guardando a mensagem original em `detalhes.motivo`.
4. Status HTTP fora de 200–299 vira `HTTP_ERRO` com `detalhes.statusHttp`.
5. Corpo que não é JSON, ou JSON que não é objeto, vira `RESPOSTA_INVALIDA` com os primeiros 200 caracteres em `detalhes.inicioResposta`.
6. Caso contrário, devolve o objeto JSON.

O temporizador é sempre limpo no `finally`.

## Arquivos desta tarefa

### Arquivo: `js/http.js` (criar)

```js
import { criarErro } from './erros.js';
import { TEMPO_LIMITE_MS } from './config.js';

function estaOnlinePadrao() {
  return !(typeof navigator !== 'undefined' && navigator.onLine === false);
}

export async function postarFormulario(url, campos, opcoes = {}) {
  const fetchFn = opcoes.fetchFn || globalThis.fetch;
  const tempoLimiteMs = opcoes.tempoLimiteMs || TEMPO_LIMITE_MS;
  const estaOnline = opcoes.estaOnline || estaOnlinePadrao;
  const operacao = opcoes.operacao || 'desconhecida';

  if (!estaOnline()) {
    throw criarErro('SEM_CONEXAO', { operacao, url, motivo: 'o navegador informa que está sem internet (navigator.onLine = false)' });
  }

  const controlador = new AbortController();
  const temporizador = setTimeout(() => controlador.abort(), tempoLimiteMs);
  try {
    let resposta;
    try {
      resposta = await fetchFn(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams(campos).toString(),
        signal: controlador.signal,
        cache: 'no-store',
      });
    } catch (erro) {
      if (erro && erro.name === 'AbortError') {
        throw criarErro('TEMPO_ESGOTADO', { operacao, url, tempoLimiteMs });
      }
      throw criarErro('SEM_CONEXAO', { operacao, url, motivo: erro && erro.message ? erro.message : String(erro) });
    }

    if (!resposta.ok) {
      throw criarErro('HTTP_ERRO', { operacao, url, statusHttp: resposta.status });
    }

    let texto;
    try {
      texto = await resposta.text();
    } catch (erro) {
      if (erro && erro.name === 'AbortError') {
        throw criarErro('TEMPO_ESGOTADO', { operacao, url, tempoLimiteMs });
      }
      throw criarErro('SEM_CONEXAO', { operacao, url, motivo: erro && erro.message ? erro.message : String(erro) });
    }

    let json;
    try {
      json = JSON.parse(texto);
    } catch {
      throw criarErro('RESPOSTA_INVALIDA', { operacao, url, motivo: 'a resposta não é JSON', inicioResposta: texto.slice(0, 200) });
    }
    if (json === null || typeof json !== 'object' || Array.isArray(json)) {
      throw criarErro('RESPOSTA_INVALIDA', { operacao, url, motivo: 'a resposta não é um objeto JSON', inicioResposta: texto.slice(0, 200) });
    }
    return json;
  } finally {
    clearTimeout(temporizador);
  }
}
```

### Arquivo: `tests/http.test.js` (criar)

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { postarFormulario } from '../js/http.js';
import { ErroApp } from '../js/erros.js';

function respostaFalsa(status, corpo) {
  return {
    ok: status >= 200 && status < 300,
    status,
    text: async () => corpo,
  };
}

const online = () => true;

test('envia POST com corpo form-urlencoded e devolve o JSON', async () => {
  let chamada;
  const fetchFn = async (url, init) => {
    chamada = { url, init };
    return respostaFalsa(200, '{"status":"true","data":[]}');
  };
  const json = await postarFormulario('https://exemplo/rota', { qryIdPontoParada: '954' }, { fetchFn, estaOnline: online });
  assert.deepEqual(json, { status: 'true', data: [] });
  assert.equal(chamada.url, 'https://exemplo/rota');
  assert.equal(chamada.init.method, 'POST');
  assert.equal(chamada.init.headers['Content-Type'], 'application/x-www-form-urlencoded');
  assert.equal(chamada.init.body, 'qryIdPontoParada=954');
  assert.equal(chamada.init.cache, 'no-store');
  assert.ok(chamada.init.signal);
});

test('sem internet: SEM_CONEXAO sem chamar o fetch', async () => {
  let chamou = false;
  const fetchFn = async () => { chamou = true; return respostaFalsa(200, '{}'); };
  await assert.rejects(
    postarFormulario('https://exemplo/rota', {}, { fetchFn, estaOnline: () => false }),
    (e) => e instanceof ErroApp && e.codigo === 'SEM_CONEXAO',
  );
  assert.equal(chamou, false);
});

test('falha de rede: SEM_CONEXAO com o motivo original', async () => {
  const fetchFn = async () => { throw new TypeError('Failed to fetch'); };
  await assert.rejects(
    postarFormulario('https://exemplo/rota', {}, { fetchFn, estaOnline: online, operacao: 'teste' }),
    (e) => e.codigo === 'SEM_CONEXAO' && e.detalhes.motivo === 'Failed to fetch' && e.detalhes.operacao === 'teste',
  );
});

test('demora além do limite: TEMPO_ESGOTADO', async () => {
  const fetchFn = (url, init) => new Promise((resolve, reject) => {
    init.signal.addEventListener('abort', () => {
      const erro = new Error('aborted');
      erro.name = 'AbortError';
      reject(erro);
    });
  });
  await assert.rejects(
    postarFormulario('https://exemplo/rota', {}, { fetchFn, estaOnline: online, tempoLimiteMs: 20 }),
    (e) => e.codigo === 'TEMPO_ESGOTADO' && e.detalhes.tempoLimiteMs === 20,
  );
});

test('HTTP 503: HTTP_ERRO com o status', async () => {
  const fetchFn = async () => respostaFalsa(503, 'Service Unavailable');
  await assert.rejects(
    postarFormulario('https://exemplo/rota', {}, { fetchFn, estaOnline: online }),
    (e) => e.codigo === 'HTTP_ERRO' && e.detalhes.statusHttp === 503,
  );
});

test('corpo que não é JSON: RESPOSTA_INVALIDA', async () => {
  const fetchFn = async () => respostaFalsa(200, '<html>manutenção</html>');
  await assert.rejects(
    postarFormulario('https://exemplo/rota', {}, { fetchFn, estaOnline: online }),
    (e) => e.codigo === 'RESPOSTA_INVALIDA' && e.detalhes.inicioResposta === '<html>manutenção</html>',
  );
});

test('JSON que não é objeto: RESPOSTA_INVALIDA', async () => {
  for (const corpo of ['null', '[1,2]', '"texto"', '42']) {
    const fetchFn = async () => respostaFalsa(200, corpo);
    await assert.rejects(
      postarFormulario('https://exemplo/rota', {}, { fetchFn, estaOnline: online }),
      (e) => e.codigo === 'RESPOSTA_INVALIDA',
      corpo,
    );
  }
});
```

## Verificação

```sh
npm test
```

Resultado esperado: `ℹ fail 0`.

## Critérios de aceite

- [ ] Nenhum `catch` engole o erro: todo `catch` lança um `ErroApp`.
- [ ] `npm test` termina sem falhas.

## Ao terminar

1. Rode `npm test` uma última vez e confirme que nenhum teste falha.
2. Marque esta tarefa como concluída em `plano/PROGRESSO.md`, trocando `[ ]` por `[x]` na linha dela.
3. Responda com um resumo curto: arquivos criados ou alterados e o resultado da verificação.
