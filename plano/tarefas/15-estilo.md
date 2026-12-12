# Tarefa 15 — Estilo visual

## Objetivo

Substituir o CSS provisório pelo definitivo. O estilo é pensado primeiro para celular: botões com pelo menos 44 px de altura, fonte grande no campo do ponto, contraste alto e erros em destaque vermelho.

## Pré-requisitos

- Tarefa 14 concluída.

## Arquivos desta tarefa

### Arquivo: `css/app.css` (substituir todo o conteúdo)

```css
:root {
  --cor-fundo: #f6f7f5;
  --cor-texto: #1b1f1d;
  --cor-suave: #55605b;
  --cor-marca: #0f3d3e;
  --cor-destaque: #c2410c;
  --cor-erro-fundo: #fdecea;
  --cor-erro-borda: #b42318;
  --cor-cartao: #ffffff;
  --cor-borda: #d5dad7;
  --raio: 10px;
  font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  color: var(--cor-texto);
  background: var(--cor-fundo);
}

* { box-sizing: border-box; }
body { margin: 0; min-height: 100vh; display: flex; flex-direction: column; }
main { flex: 1; width: 100%; max-width: 40rem; margin: 0 auto; padding: 1rem; }
[hidden] { display: none !important; }

.topo { background: var(--cor-marca); padding: 0.75rem 1rem; }
.marca { color: #fff; font-weight: 700; font-size: 1.2rem; text-decoration: none; }

h1 { font-size: 1.5rem; margin: 0.5rem 0 0.75rem; }

label { display: block; font-weight: 600; margin-bottom: 0.4rem; }
input {
  width: 100%; font-size: 1.6rem; padding: 0.6rem 0.75rem;
  border: 2px solid var(--cor-borda); border-radius: var(--raio);
}
input[aria-invalid="true"] { border-color: var(--cor-erro-borda); }

button, .botao {
  display: inline-block; font-size: 1rem; font-weight: 600; text-decoration: none;
  min-height: 44px; padding: 0.6rem 1rem; margin: 0.5rem 0;
  color: #fff; background: var(--cor-marca); border: 0; border-radius: var(--raio); cursor: pointer;
}
button:disabled { opacity: 0.6; cursor: progress; }
#formulario-busca button { width: 100%; font-size: 1.15rem; }

.dica, .estado { color: var(--cor-suave); font-size: 0.95rem; }
.erro-campo { color: var(--cor-erro-borda); font-weight: 600; }
.voltar { display: inline-block; margin: 0.25rem 0; color: var(--cor-marca); }

.erro {
  background: var(--cor-erro-fundo); border-left: 6px solid var(--cor-erro-borda);
  border-radius: var(--raio); padding: 0.75rem 1rem; margin: 0.75rem 0;
}
.erro h2 { font-size: 1.15rem; margin: 0 0 0.4rem; color: var(--cor-erro-borda); }
.erro pre { white-space: pre-wrap; word-break: break-word; font-size: 0.8rem; }
.erro a { margin-left: 0.75rem; }

.lista-previsoes, .chegadas { list-style: none; padding: 0; margin: 0; }
.linha {
  background: var(--cor-cartao); border: 1px solid var(--cor-borda);
  border-radius: var(--raio); padding: 0.75rem; margin: 0.75rem 0;
}
.cabecalho-linha { display: flex; gap: 0.6rem; align-items: baseline; }
.numero-linha {
  font-weight: 800; font-size: 1.2rem; color: #fff; background: var(--cor-marca);
  padding: 0.1rem 0.5rem; border-radius: 6px;
}
.destino { font-weight: 600; }
.chegada { border-top: 1px solid var(--cor-borda); margin-top: 0.6rem; padding-top: 0.5rem; }
.chegada p { margin: 0.2rem 0; }
.tempo strong { font-size: 1.3rem; }
.qualidade { font-size: 0.85rem; color: var(--cor-suave); }
.qualidade-tabela-horaria .qualidade, .qualidade-desconhecida .qualidade { color: #8a4b00; }
.aviso { font-size: 0.9rem; color: #8a4b00; }
.vazio { background: var(--cor-cartao); border: 1px dashed var(--cor-borda); border-radius: var(--raio); padding: 1rem; }

.desatualizado .lista-previsoes { opacity: 0.55; }

#mapa { height: 55vh; min-height: 260px; border-radius: var(--raio); border: 1px solid var(--cor-borda); }
.dados-posicao { display: grid; grid-template-columns: minmax(6rem, 40%) 1fr; gap: 0.3rem 0.75rem; }
.dados-posicao dt { font-weight: 600; }
.dados-posicao dd { margin: 0; }

.rodape { font-size: 0.8rem; color: var(--cor-suave); text-align: center; padding: 1rem; }
```

## Verificação

```sh
npm test
python3 ferramentas/ver-tela.py '#/ponto/1' --deve-conter 'Atualizado às'
```

Depois, verificação visual feita por uma pessoa (o agente pode pular este passo e avisar que ele ficou pendente): rodar `npm run servir`, abrir `http://127.0.0.1:8000/?api=http://127.0.0.1:8124#/ponto/1` com `python3 ferramentas/servidor-falso.py` rodando em outro terminal, e conferir no modo de celular do navegador.

## Critérios de aceite

- [ ] `npm test` termina sem falhas.

## Ao terminar

1. Rode `npm test` uma última vez e confirme que nenhum teste falha.
2. Marque esta tarefa como concluída em `plano/PROGRESSO.md`, trocando `[ ]` por `[x]` na linha dela.
3. Responda com um resumo curto: arquivos criados ou alterados e o resultado da verificação.
