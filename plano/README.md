# Plano de implementação do SiMplificado

## O que é

O SiMplificado é um aplicativo web instalável (*Progressive Web App*, PWA) para consultar quando o ônibus chega. O usuário digita o número do ponto e vê, para cada linha, a próxima chegada e a seguinte. Ao tocar num ônibus, vê a posição dele num mapa. Não há login, cadastro nem configuração.

## Requisitos

1. **Uma tela de entrada só**, com o campo do número do ponto.
2. **Lista de previsões** por linha, com tempo em minutos, horário previsto e o tipo de previsão (tempo real ou tabela horária).
3. **Mapa** com a posição do ônibus escolhido, por latitude e longitude.
4. **Honestidade:** nenhum erro é escondido e todo erro é explicado (ver `docs/politica-de-erros.md`).
5. **Fonte de dados:** API do SiMapp (`https://simapp.rmtcgoiania.com.br`), rotas `pontoparada/previsaochegada` e `veiculo/recuperarposicao` (ver `docs/api-simapp.md`).

## Como o plano foi feito para modelos pequenos

As tarefas foram escritas para um agente com modelo local pequeno (Qwen 3.5 de 4B ou 9B parâmetros, pelo `kit`):

- **Uma tarefa por sessão**, cada uma com 1 a 4 arquivos.
- **Código completo em cada tarefa.** O agente transcreve e verifica; não precisa projetar nada.
- **Testes prontos como especificação.** Cada módulo sem interface vem com seu arquivo de teste.
- **Verificação automática das telas** com `ferramentas/ver-tela.py`, que abre o aplicativo no Chromium sem interface e procura textos esperados.
- **Plano testado:** todas as 17 tarefas foram executadas em ordem, a partir de uma pasta vazia, e todas as verificações passaram (61 testes unitários e 27 verificações de tela, duas delas contra a API real).

## Ordem das tarefas

| # | Arquivo | Entrega | Tamanho |
|---|---|---|---|
| 01 | `tarefas/01-esqueleto.md` | `package.json`, `index.html`, provisórios | médio |
| 02 | `tarefas/02-config-e-erros.md` | constantes e catálogo de erros | médio |
| 03 | `tarefas/03-http.md` | POST com tempo limite e erros de rede | médio |
| 04 | `tarefas/04-api-previsoes.md` | consulta e validação das previsões | médio |
| 05 | `tarefas/05-api-posicao.md` | consulta e validação da posição | pequeno |
| 06 | `tarefas/06-validacao-e-formatacao.md` | validação do número, textos de tempo | pequeno |
| 07 | `tarefas/07-rotas.md` | rotas por hash | pequeno |
| 08 | `tarefas/08-modelos-de-tela.md` | preparação dos dados das telas | médio |
| 09 | `tarefas/09-ferramentas-de-teste.md` | servidor falso e verificador de telas | médio |
| 10 | `tarefas/10-painel-de-erro-e-atualizador.md` | painel de erro, repetição periódica | pequeno |
| 11 | `tarefas/11-tela-de-busca-e-roteamento.md` | tela de busca e `app.js` final | médio |
| 12 | `tarefas/12-tela-de-previsoes.md` | tela de previsões | grande |
| 13 | `tarefas/13-leaflet.md` | cópia local do Leaflet (só comandos) | pequeno |
| 14 | `tarefas/14-tela-do-mapa.md` | tela do mapa | grande |
| 15 | `tarefas/15-estilo.md` | CSS final | médio |
| 16 | `tarefas/16-pwa.md` | ícones, manifesto, service worker | médio |
| 17 | `tarefas/17-verificacao-final.md` | verificação completa | — |

Recomendação: use o modelo de 9B nas tarefas marcadas como "grande" (12 e 14) e onde o de 4B errar a transcrição. As outras cabem no de 4B.

## Como executar com o kit

Antes de começar, crie um repositório git para poder desfazer erros do agente:

```fish
cd ~/Documentos/hox/SiMplificado
git init
git add -A
git commit -m "Plano e fixtures"
```

Execute uma tarefa por vez. O `kit` carrega o `AGENTS.md` sozinho; passe o arquivo da tarefa com `@`. O nome do modelo abaixo é um exemplo: confira o nome exato com `kit models`.

```fish
kit -m ollama/qwen3.5:9b @plano/tarefas/01-esqueleto.md "Execute a tarefa descrita neste arquivo, seguindo o AGENTS.md."
```

Depois de cada tarefa:

1. Confira o resumo do agente e rode `npm test`.
2. Se estiver certo, faça o commit: `git add -A; and git commit -m "Tarefa 01"`.
3. Se o agente errou e não se recuperou, descarte com `git checkout -- .; and git clean -fd`, e repita a tarefa (de preferência com o modelo de 9B).

Para rodar várias tarefas seguidas, parando na primeira falha:

```fish
for t in plano/tarefas/0{2,3,4,5}*.md
    kit -m ollama/qwen3.5:4b @$t "Execute a tarefa descrita neste arquivo, seguindo o AGENTS.md."
    or break
    npm test; or break
    git add -A; and git commit -m "Tarefa "(basename $t .md)
end
```

## Depois do plano

Para publicar, copie para qualquer hospedagem estática com HTTPS os arquivos `index.html`, `manifest.webmanifest`, `sw.js` e as pastas `css/`, `js/`, `icones/` e `vendor/`. As pastas `tests/`, `ferramentas/`, `plano/` e `docs/` não precisam ser publicadas.
