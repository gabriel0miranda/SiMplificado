# Tarefa 02 — Configuração e catálogo de erros

## Objetivo

Criar dois módulos sem dependência de navegador:

1. `js/config.js` — constantes do aplicativo (endereço da API, tempo limite, intervalos de atualização).
2. `js/erros.js` — o **catálogo de erros**: a lista fechada de erros que o aplicativo sabe explicar ao usuário.

## Por que importa

O requisito central do produto é nunca esconder um erro e sempre explicá-lo. Todo erro mostrado na tela sai deste catálogo, com quatro partes: título, explicação, o que fazer, e detalhes técnicos. Leia `docs/politica-de-erros.md` se precisar de contexto.

## Especificação

`js/config.js` exporta:

| Nome | Valor |
|---|---|
| `URL_BASE_API` | `https://simapp.rmtcgoiania.com.br`, exceto em `localhost`/`127.0.0.1` com `?api=...` na URL, quando usa o valor de `api` (para o servidor falso de testes) |
| `CAMINHO_PREVISOES` | `/pontoparada/previsaochegada` |
| `CAMINHO_POSICAO` | `/veiculo/recuperarposicao` |
| `TEMPO_LIMITE_MS` | `15000` |
| `INTERVALO_PREVISOES_MS` | `30000` |
| `INTERVALO_POSICAO_MS` | `15000` |

`js/erros.js` exporta:

- `CATALOGO_ERROS` — objeto com exatamente 10 códigos. Cada entrada tem `titulo` (texto), `explicacao` (função que recebe `detalhes` e devolve texto) e `oQueFazer` (texto ou função).
- `class ErroApp extends Error` — com os campos `codigo`, `titulo`, `explicacao`, `oQueFazer`, `detalhes`, `ocorridoEm` (um `Date`).
- `criarErro(codigo, detalhes = {})` — devolve um `ErroApp`. Código desconhecido vira `ERRO_INESPERADO`.
- `paraErroApp(erro)` — devolve o próprio erro se já for `ErroApp`; qualquer outra coisa vira `ERRO_INESPERADO` com a mensagem original.
- `textoDetalhesTecnicos(erro)` — texto com uma linha por informação: `Código: ...`, `Momento: ...` (ISO 8601) e uma linha `chave: valor` para cada item de `detalhes`.

## Arquivos desta tarefa

### Arquivo: `js/config.js` (criar)

```js
const URL_API_OFICIAL = 'https://simapp.rmtcgoiania.com.br';

function escolherUrlBaseApi() {
  if (typeof location === 'undefined') return URL_API_OFICIAL;
  const ehLocal = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
  const pedida = new URLSearchParams(location.search).get('api');
  return ehLocal && pedida ? pedida : URL_API_OFICIAL;
}

export const URL_BASE_API = escolherUrlBaseApi();
export const CAMINHO_PREVISOES = '/pontoparada/previsaochegada';
export const CAMINHO_POSICAO = '/veiculo/recuperarposicao';
export const TEMPO_LIMITE_MS = 15000;
export const INTERVALO_PREVISOES_MS = 30000;
export const INTERVALO_POSICAO_MS = 15000;
```

### Arquivo: `js/erros.js` (criar)

```js
export const CATALOGO_ERROS = {
  NUMERO_PONTO_INVALIDO: {
    titulo: 'Número do ponto inválido',
    explicacao: (d) => d.motivo || 'O número digitado não é um número de ponto válido.',
    oQueFazer: 'Confira o número na placa do ponto de ônibus e digite apenas os algarismos.',
  },
  SEM_CONEXAO: {
    titulo: 'Sem conexão com o servidor da RMTC',
    explicacao: () => 'O aplicativo não conseguiu falar com o servidor da RMTC. Pode ser falta de internet no seu aparelho ou o servidor pode estar fora do ar. Daqui não dá para saber qual dos dois.',
    oQueFazer: 'Verifique sua conexão com a internet e tente novamente.',
  },
  TEMPO_ESGOTADO: {
    titulo: 'O servidor demorou demais para responder',
    explicacao: (d) => `O servidor da RMTC não respondeu em ${Math.round((d.tempoLimiteMs || 0) / 1000)} segundos. Ele pode estar sobrecarregado ou a sua conexão pode estar lenta.`,
    oQueFazer: 'Aguarde um pouco e tente novamente.',
  },
  HTTP_ERRO: {
    titulo: 'O servidor da RMTC respondeu com erro',
    explicacao: (d) => `O servidor respondeu com o código HTTP ${d.statusHttp}, que indica falha. As informações não puderam ser obtidas.`,
    oQueFazer: 'Tente novamente em alguns minutos. Se o erro continuar, o serviço da RMTC pode estar com problemas.',
  },
  RESPOSTA_INVALIDA: {
    titulo: 'Resposta do servidor não reconhecida',
    explicacao: (d) => `O servidor respondeu, mas num formato que o aplicativo não entende (${d.motivo || 'motivo não identificado'}). Talvez a API da RMTC tenha mudado.`,
    oQueFazer: 'Tente novamente. Se o erro continuar, o aplicativo precisa ser atualizado.',
  },
  API_RECUSOU: {
    titulo: 'O servidor da RMTC não atendeu o pedido',
    explicacao: (d) => (d.mensagemServidor && String(d.mensagemServidor).trim() !== '')
      ? `O servidor da RMTC respondeu: "${String(d.mensagemServidor).trim()}"`
      : 'O servidor da RMTC recusou o pedido sem informar o motivo.',
    oQueFazer: (d) => (d.operacao === 'posicao'
      ? 'Espere alguns instantes e tente novamente. Se continuar, o ônibus pode estar sem sinal de localização.'
      : 'Confira o número do ponto na placa e tente novamente.'),
  },
  POSICAO_INVALIDA: {
    titulo: 'Posição do ônibus inválida',
    explicacao: (d) => `O servidor respondeu, mas a posição recebida não é uma coordenada válida (${d.motivo || 'motivo não identificado'}).`,
    oQueFazer: 'Tente atualizar a posição em alguns instantes.',
  },
  ROTA_DESCONHECIDA: {
    titulo: 'Endereço não reconhecido',
    explicacao: (d) => `O endereço "${d.hash || ''}" não corresponde a nenhuma tela do aplicativo.`,
    oQueFazer: 'Volte para a tela inicial e digite o número do ponto.',
  },
  MAPA_INDISPONIVEL: {
    titulo: 'O mapa não pôde ser exibido',
    explicacao: (d) => `O desenho do mapa não carregou (${d.motivo || 'motivo não identificado'}). A posição do ônibus continua válida e está escrita abaixo em latitude e longitude.`,
    oQueFazer: 'Verifique sua internet. Você também pode abrir as coordenadas no link do OpenStreetMap.',
  },
  ERRO_INESPERADO: {
    titulo: 'Erro inesperado no aplicativo',
    explicacao: (d) => `Aconteceu um erro que o aplicativo não previu: ${d.mensagemOriginal || 'sem mensagem'}.`,
    oQueFazer: 'Recarregue a página. Se o erro continuar, avise quem mantém o aplicativo, copiando os detalhes técnicos abaixo.',
  },
};

export class ErroApp extends Error {
  constructor(codigo, titulo, explicacao, oQueFazer, detalhes) {
    super(`${codigo}: ${explicacao}`);
    this.name = 'ErroApp';
    this.codigo = codigo;
    this.titulo = titulo;
    this.explicacao = explicacao;
    this.oQueFazer = oQueFazer;
    this.detalhes = detalhes;
    this.ocorridoEm = new Date();
  }
}

export function criarErro(codigo, detalhes = {}) {
  const entrada = CATALOGO_ERROS[codigo];
  if (!entrada) {
    return criarErro('ERRO_INESPERADO', { ...detalhes, mensagemOriginal: `código de erro desconhecido: ${codigo}` });
  }
  const oQueFazer = typeof entrada.oQueFazer === 'function' ? entrada.oQueFazer(detalhes) : entrada.oQueFazer;
  return new ErroApp(codigo, entrada.titulo, entrada.explicacao(detalhes), oQueFazer, detalhes);
}

export function paraErroApp(erro) {
  if (erro instanceof ErroApp) return erro;
  const mensagem = erro && erro.message ? erro.message : String(erro);
  return criarErro('ERRO_INESPERADO', { mensagemOriginal: mensagem });
}

export function textoDetalhesTecnicos(erro) {
  const linhas = [`Código: ${erro.codigo}`, `Momento: ${erro.ocorridoEm.toISOString()}`];
  for (const [chave, valor] of Object.entries(erro.detalhes || {})) {
    linhas.push(`${chave}: ${typeof valor === 'string' ? valor : JSON.stringify(valor)}`);
  }
  return linhas.join('\n');
}
```

### Arquivo: `tests/erros.test.js` (criar)

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CATALOGO_ERROS, ErroApp, criarErro, paraErroApp, textoDetalhesTecnicos } from '../js/erros.js';

const CODIGOS = [
  'NUMERO_PONTO_INVALIDO', 'SEM_CONEXAO', 'TEMPO_ESGOTADO', 'HTTP_ERRO',
  'RESPOSTA_INVALIDA', 'API_RECUSOU', 'POSICAO_INVALIDA', 'ROTA_DESCONHECIDA',
  'MAPA_INDISPONIVEL', 'ERRO_INESPERADO',
];

test('o catálogo tem todos os códigos e cada um tem textos', () => {
  for (const codigo of CODIGOS) {
    const e = criarErro(codigo, {});
    assert.ok(e instanceof ErroApp, codigo);
    assert.ok(e instanceof Error, codigo);
    assert.equal(e.codigo, codigo);
    assert.ok(e.titulo.length > 0, codigo);
    assert.ok(e.explicacao.length > 0, codigo);
    assert.ok(e.oQueFazer.length > 0, codigo);
    assert.ok(e.ocorridoEm instanceof Date, codigo);
  }
  assert.deepEqual(Object.keys(CATALOGO_ERROS).sort(), [...CODIGOS].sort());
});

test('API_RECUSOU repete a mensagem do servidor', () => {
  const e = criarErro('API_RECUSOU', { mensagemServidor: 'O ponto de parada informada não existe' });
  assert.match(e.explicacao, /O ponto de parada informada não existe/);
  assert.equal(e.detalhes.mensagemServidor, 'O ponto de parada informada não existe');
});

test('API_RECUSOU sem mensagem diz que o motivo não foi informado', () => {
  const e = criarErro('API_RECUSOU', { mensagemServidor: '  ' });
  assert.match(e.explicacao, /sem informar o motivo/);
});

test('API_RECUSOU orienta conforme a operação', () => {
  assert.match(criarErro('API_RECUSOU', { operacao: 'previsoes' }).oQueFazer, /número do ponto/);
  assert.match(criarErro('API_RECUSOU', { operacao: 'posicao' }).oQueFazer, /sem sinal de localização/);
});

test('HTTP_ERRO mostra o código HTTP', () => {
  const e = criarErro('HTTP_ERRO', { statusHttp: 503 });
  assert.match(e.explicacao, /503/);
});

test('TEMPO_ESGOTADO mostra o tempo limite em segundos', () => {
  const e = criarErro('TEMPO_ESGOTADO', { tempoLimiteMs: 15000 });
  assert.match(e.explicacao, /15 segundos/);
});

test('código desconhecido vira ERRO_INESPERADO', () => {
  const e = criarErro('NAO_EXISTE');
  assert.equal(e.codigo, 'ERRO_INESPERADO');
  assert.match(e.explicacao, /NAO_EXISTE/);
});

test('paraErroApp mantém ErroApp e converte outros erros', () => {
  const original = criarErro('SEM_CONEXAO');
  assert.equal(paraErroApp(original), original);
  const convertido = paraErroApp(new TypeError('x is not a function'));
  assert.equal(convertido.codigo, 'ERRO_INESPERADO');
  assert.match(convertido.explicacao, /x is not a function/);
  assert.equal(paraErroApp('texto solto').codigo, 'ERRO_INESPERADO');
});

test('textoDetalhesTecnicos lista código, momento e detalhes', () => {
  const e = criarErro('HTTP_ERRO', { operacao: 'previsoes', statusHttp: 503 });
  const texto = textoDetalhesTecnicos(e);
  const linhas = texto.split('\n');
  assert.equal(linhas[0], 'Código: HTTP_ERRO');
  assert.match(linhas[1], /^Momento: \d{4}-\d{2}-\d{2}T/);
  assert.ok(linhas.includes('operacao: previsoes'));
  assert.ok(linhas.includes('statusHttp: 503'));
});
```

## Verificação

```sh
npm test
```

Resultado esperado: `ℹ fail 0`. Os testes de `tests/erros.test.js` aparecem como aprovados.

## Critérios de aceite

- [ ] `CATALOGO_ERROS` tem exatamente os 10 códigos testados.
- [ ] Nenhum texto do catálogo foi encurtado ou reescrito.
- [ ] `npm test` termina sem falhas.

## Ao terminar

1. Rode `npm test` uma última vez e confirme que nenhum teste falha.
2. Marque esta tarefa como concluída em `plano/PROGRESSO.md`, trocando `[ ]` por `[x]` na linha dela.
3. Responda com um resumo curto: arquivos criados ou alterados e o resultado da verificação.
