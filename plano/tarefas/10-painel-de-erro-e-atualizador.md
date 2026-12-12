# Tarefa 10 — Painel de erro e atualizador periódico

## Objetivo

Criar duas peças de interface reaproveitadas por todas as telas:

1. `js/ui/painelErro.js` — `mostrarErro(container, erro, opcoes)` desenha um `ErroApp` com título, explicação, "O que fazer", botão opcional "Tentar novamente", link opcional "Voltar ao início" e um bloco recolhível "Detalhes técnicos". `limparErro(container)` esvazia e esconde o container.
2. `js/atualizador.js` — `criarAtualizador(tarefa, intervaloMs)` devolve `{ iniciar, parar }`. Repete `tarefa` a cada intervalo, sem sobrepor execuções, e pula a execução enquanto a aba está escondida (`document.hidden`).

## Regra de segurança

Todo texto vindo do servidor ou do usuário entra na página por `textContent` ou `document.createTextNode`. **Nunca** use `innerHTML` com dados dinâmicos: isso abriria brecha para injeção de código.

## Pré-requisitos

- Tarefa 02 concluída.

## Arquivos desta tarefa

### Arquivo: `js/ui/painelErro.js` (criar)

```js
import { textoDetalhesTecnicos } from '../erros.js';

function criar(tag, texto, classe) {
  const elemento = document.createElement(tag);
  if (texto !== undefined) elemento.textContent = texto;
  if (classe) elemento.className = classe;
  return elemento;
}

export function mostrarErro(container, erro, opcoes = {}) {
  const caixa = criar('div', undefined, 'erro');
  caixa.append(criar('h2', erro.titulo));
  caixa.append(criar('p', erro.explicacao));

  const oQueFazer = criar('p');
  oQueFazer.append(criar('strong', 'O que fazer: '), document.createTextNode(erro.oQueFazer));
  caixa.append(oQueFazer);

  if (opcoes.aoTentarNovamente) {
    const botao = criar('button', 'Tentar novamente');
    botao.type = 'button';
    botao.addEventListener('click', opcoes.aoTentarNovamente);
    caixa.append(botao);
  }
  if (opcoes.linkInicio) {
    const link = criar('a', 'Voltar ao início');
    link.href = '#/';
    caixa.append(link);
  }

  const detalhes = criar('details');
  detalhes.append(criar('summary', 'Detalhes técnicos'), criar('pre', textoDetalhesTecnicos(erro)));
  caixa.append(detalhes);

  container.replaceChildren(caixa);
  container.hidden = false;
}

export function limparErro(container) {
  container.replaceChildren();
  container.hidden = true;
}
```

### Arquivo: `js/atualizador.js` (criar)

```js
export function criarAtualizador(tarefa, intervaloMs) {
  let ativo = false;
  let temporizador = null;

  function agendar() {
    if (ativo && temporizador === null) {
      temporizador = setTimeout(ciclo, intervaloMs);
    }
  }

  async function ciclo() {
    temporizador = null;
    if (!ativo) return;
    try {
      if (!document.hidden) {
        await tarefa();
      }
    } finally {
      agendar();
    }
  }

  return {
    iniciar() {
      ativo = true;
      agendar();
    },
    parar() {
      ativo = false;
      if (temporizador !== null) {
        clearTimeout(temporizador);
        temporizador = null;
      }
    },
  };
}
```

## Verificação

```sh
node --check js/ui/painelErro.js
node --check js/atualizador.js
npm test
```

Resultado esperado: os dois `node --check` não imprimem nada; `npm test` termina com `ℹ fail 0`. Estes módulos dependem do navegador; serão verificados de verdade na tarefa 11.

## Critérios de aceite

- [ ] Nenhum `innerHTML` nos dois arquivos.
- [ ] `npm test` termina sem falhas.

## Ao terminar

1. Rode `npm test` uma última vez e confirme que nenhum teste falha.
2. Marque esta tarefa como concluída em `plano/PROGRESSO.md`, trocando `[ ]` por `[x]` na linha dela.
3. Responda com um resumo curto: arquivos criados ou alterados e o resultado da verificação.
