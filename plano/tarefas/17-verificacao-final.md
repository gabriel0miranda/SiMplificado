# Tarefa 17 — Verificação final

## Objetivo

Conferir o aplicativo inteiro, contra o servidor falso e contra a API real. Esta tarefa não cria código. Se algo falhar, **não corrija por conta própria**: descreva a falha (comando, saída esperada, saída obtida) na resposta.

## Parte A — automática (o agente executa)

```sh
npm test
python3 ferramentas/ver-tela.py '#/' --deve-conter 'Quando passa o ônibus?'
python3 ferramentas/ver-tela.py '#/ponto/1' --deve-conter 'Ver ônibus 50500 no mapa'
python3 ferramentas/ver-tela.py '#/ponto/2' --deve-conter 'não informou nenhuma previsão'
python3 ferramentas/ver-tela.py '#/ponto/3' --deve-conter 'O ponto de parada informada não existe'
python3 ferramentas/ver-tela.py '#/ponto/4' --deve-conter 'código HTTP 500'
python3 ferramentas/ver-tela.py '#/ponto/5' --deve-conter 'a resposta não é JSON'
python3 ferramentas/ver-tela.py '#/ponto/1/onibus/50500' --deve-conter 'Posição recebida às'
python3 ferramentas/ver-tela.py '#/ponto/1/onibus/20660' --deve-conter 'Não foi possível obter a posição'
python3 ferramentas/ver-tela.py '#/ponto/1/onibus/7' --deve-conter 'Posição do ônibus inválida'
python3 ferramentas/ver-tela.py '#/abc' --deve-conter 'Endereço não reconhecido'
python3 ferramentas/ver-tela.py '#/ponto/954' --api-real --deve-conter 'Ponto 954'
python3 ferramentas/ver-tela.py '#/ponto/99999999' --api-real --deve-conter 'O ponto de parada informada não existe'
```

## Parte B — manual (uma pessoa executa no navegador)

Prepare dois terminais: `npm run servir` num deles e `python3 ferramentas/servidor-falso.py` no outro.

1. Em `http://127.0.0.1:8000/`, digite `abc` e envie: aparece "apenas algarismos" abaixo do campo.
2. Digite `954` e envie: a URL muda para `#/ponto/954` e a lista (ou o aviso de lista vazia) aparece.
3. Botão "voltar" do navegador: retorna à busca.
4. Em `http://127.0.0.1:8000/?api=http://127.0.0.1:8124#/ponto/6`: depois de 15 segundos aparece "O servidor demorou demais para responder".
5. Com a lista do ponto 1 aberta, pare o servidor falso e clique "Atualizar agora": a lista fica esmaecida e aparece "pode estar desatualizada".
6. Nas ferramentas do desenvolvedor, marque *Offline* e recarregue: a página abre pelo cache e mostra "Sem conexão com o servidor da RMTC".
7. No Chrome do celular (o site precisa estar em HTTPS ou em `localhost`), o menu oferece "Instalar aplicativo".
8. Na tela do mapa, bloqueie `tile.openstreetmap.org` nas ferramentas do desenvolvedor: aparece "O mapa não pôde ser exibido" e as coordenadas continuam em texto.

## Ao terminar

Marque esta tarefa em `plano/PROGRESSO.md` e responda com a lista de verificações da Parte A, cada uma com "passou" ou "falhou" e, se falhou, a saída obtida.
