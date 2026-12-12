# Regras para agentes de código — SiMplificado

O SiMplificado é um aplicativo web instalável (PWA) que mostra a previsão de chegada dos ônibus de Goiânia a partir do número do ponto. Ele usa a API pública do SiMapp (RMTC). O projeto é construído por tarefas pequenas, uma por vez, descritas em `plano/tarefas/`.

## Como trabalhar numa tarefa

1. Leia **só** o arquivo da tarefa que você recebeu. Leia outros arquivos apenas se a tarefa mandar.
2. Confira os pré-requisitos da tarefa em `plano/PROGRESSO.md`. Se uma tarefa anterior não estiver marcada `[x]`, pare e avise.
3. Cada título "### Arquivo: caminho (modo)" seguido de um bloco de código indica um arquivo e o que fazer com ele:
   - `criar` — crie o arquivo com exatamente o conteúdo do bloco;
   - `substituir todo o conteúdo` — apague o conteúdo atual e escreva o do bloco;
   - `acrescentar ao final do arquivo` — mantenha o conteúdo atual e adicione o bloco depois da última linha.
4. Copie o código **exatamente** como está no bloco: mesmos nomes, mesmos textos em português, mesma indentação. O código já foi testado; "melhorar" ou "simplificar" quebra os testes.
5. Execute os comandos das seções "Comandos" e "Verificação", na ordem.
6. Se uma verificação falhar, compare o arquivo criado com o bloco da tarefa e corrija a diferença. Depois de 3 tentativas sem sucesso, pare e relate o comando, a saída esperada e a saída obtida.
7. Ao terminar, marque a tarefa em `plano/PROGRESSO.md` e responda com um resumo curto.

## O que nunca fazer

- Não crie, altere ou apague arquivos fora da lista da tarefa.
- Não altere arquivos em `tests/` para fazer um teste passar. Os testes são a especificação.
- Não altere `tests/fixtures/`: são respostas reais gravadas da API.
- Não instale pacotes (`npm install`, `pip install`). O projeto não tem dependências.
- Não use frameworks, TypeScript, bundlers ou etapa de build.
- Não use `innerHTML` com dados vindos da API ou do usuário; use `textContent`.
- Não escreva `catch` vazio, nem `catch` que só faz `console.log`. Todo erro vira um `ErroApp` e aparece na tela.
- Não faça commits no git; a pessoa responsável revisa e commita.

## Convenções

- JavaScript moderno com módulos ES (`import`/`export`), ponto e vírgula no fim das instruções, indentação de 2 espaços, aspas simples.
- Nomes de variáveis, funções e textos da interface em português do Brasil.
- Testes com o executor nativo do Node: `npm test` (equivale a `node --test tests/`).
- Servidor local: `npm run servir` (porta 8000). Servidor falso da API: `python3 ferramentas/servidor-falso.py` (porta 8124).

## Onde está cada coisa

- `plano/README.md` — visão geral e ordem das tarefas.
- `docs/api-simapp.md` — referência das duas rotas da API.
- `docs/arquitetura.md` — módulos e fluxo de dados.
- `docs/politica-de-erros.md` — regras de honestidade e catálogo de erros.
