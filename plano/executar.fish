#!/usr/bin/env fish
# Executa as tarefas pendentes de plano/PROGRESSO.md, uma sessão do kit por tarefa.
#
# Uso (na raiz do projeto):
#   fish plano/executar.fish                  # todas as pendentes
#   fish plano/executar.fish --ate 08         # pendentes até a tarefa 08, inclusive
#
# Modelos: MODELO_PEQUENO nas tarefas comuns, MODELO_GRANDE nas listadas em TAREFAS_GRANDES.
# Para trocar sem editar o script: set -x MODELO_PEQUENO ollama/qwen3.5:9b
#
# Depois de cada tarefa, o script confere:
#   1. o kit terminou sem erro;
#   2. a tarefa foi marcada [x] em plano/PROGRESSO.md;
#   3. npm test passa.
# Se algo falhar, o script para e deixa os arquivos como estão para você revisar
# (git diff). Se tudo passar e o projeto for um repositório git, faz um commit.

set -q MODELO_PEQUENO; or set MODELO_PEQUENO ollama/qwen3.5:4b
set -q MODELO_GRANDE; or set MODELO_GRANDE ollama/qwen3.5:9b
set TAREFAS_GRANDES 12 14
set PROMPT "Execute a tarefa descrita neste arquivo, seguindo o AGENTS.md."

set ate 99
if test (count $argv) -ge 2; and test "$argv[1]" = --ate
    set ate (string replace -r '^0' '' -- $argv[2])
end

set raiz (path resolve (status dirname)/..)
cd $raiz; or exit 1

set usa_git 0
git rev-parse --is-inside-work-tree >/dev/null 2>&1; and set usa_git 1

while true
    # Próxima linha "- [ ] NN — ..." de PROGRESSO.md
    set linha (string match -r -- '^- \[ \] (\d\d) ' < plano/PROGRESSO.md)[1]
    if test -z "$linha"
        echo "Todas as tarefas estão marcadas em plano/PROGRESSO.md."
        exit 0
    end
    set numero (string match -r -- '\d\d' $linha)
    if test (string replace -r '^0' '' -- $numero) -gt $ate
        echo "Parando antes da tarefa $numero (limite --ate)."
        exit 0
    end

    set arquivo (path filter plano/tarefas/$numero-*.md)[1]
    if test -z "$arquivo"
        echo "ERRO: arquivo da tarefa $numero não encontrado em plano/tarefas/."
        exit 1
    end

    set modelo $MODELO_PEQUENO
    contains -- $numero $TAREFAS_GRANDES; and set modelo $MODELO_GRANDE

    echo
    echo "=================================================================="
    echo "Tarefa $numero — $arquivo — modelo $modelo"
    echo "=================================================================="

    kit --no-daemon -m $modelo --temperature 0.2 @$arquivo "$PROMPT"
    if test $status -ne 0
        echo "PARADO: o kit terminou com erro na tarefa $numero."
        exit 1
    end

    if not string match -rq -- "^- \[x\] $numero " < plano/PROGRESSO.md
        echo "PARADO: a tarefa $numero não foi marcada como concluída em plano/PROGRESSO.md."
        echo "Revise com 'git diff' e rode o script de novo para repetir a tarefa."
        exit 1
    end

    if not npm test --silent
        echo "PARADO: npm test falhou depois da tarefa $numero."
        echo "Desmarque a tarefa em plano/PROGRESSO.md antes de repetir."
        exit 1
    end

    if test $usa_git -eq 1
        git add -A; and git commit -q -m "Tarefa $numero: "(path basename -E $arquivo)
        and echo "Commit feito para a tarefa $numero."
    end
end
