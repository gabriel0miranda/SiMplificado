# Arquitetura

## Visão geral

O SiMplificado é um site estático: HTML, CSS e JavaScript servidos como arquivos, sem servidor próprio e sem etapa de build. O navegador chama a API do SiMapp diretamente (ver "Características gerais" em `docs/api-simapp.md`).

### Por que essa forma

- **Simplicidade:** o produto tem três telas e três chamadas de API. Um framework traria mais código do que o próprio aplicativo.
- **Modelos pequenos conseguem manter:** cada módulo tem poucas dezenas de linhas, com contrato claro e testes.
- **Hospedagem trivial:** qualquer hospedagem estática com HTTPS serve (GitHub Pages, Cloudflare Pages, Netlify).

### Riscos conhecidos

- Se a RMTC remover o cabeçalho CORS, o navegador passa a bloquear as chamadas (erro `SEM_CONEXAO` com motivo "Failed to fetch"). A solução seria um pequeno *proxy*; ele não faz parte deste plano.
- A API não é documentada e pode mudar; a validação em `api.js` transforma mudanças em `RESPOSTA_INVALIDA` em vez de dados errados na tela.
- As imagens do mapa vêm do servidor público do OpenStreetMap, que pede uso moderado. Para muitos usuários, troque por um provedor de imagens de mapa com plano adequado.

## Telas e rotas

| Hash | Tela | Conteúdo |
|---|---|---|
| `#/` | busca | campo do número do ponto |
| `#/ponto/954` | previsões | linhas, destinos, chegadas; botão para o mapa em cada ônibus identificado |
| `#/ponto/954/onibus/50500` | mapa | marcador do ônibus, dados do veículo e coordenadas em texto; marcador do ponto (ou do usuário) e distância em linha reta |

O roteamento por hash faz o botão "voltar" funcionar e permite salvar o link de um ponto.

## Módulos

```
js/
  config.js           constantes (URL da API, tempos)
  erros.js            ErroApp, catálogo de erros, detalhes técnicos
  http.js             postarFormulario: POST + tempo limite + erros de rede
  api.js              buscarPrevisoes, buscarPosicao, buscarPontosProximos, validação e normalização
  validacao.js        validarNumeroPonto
  formatar.js         minutos, horas e descrição da qualidade
  rotas.js            lerRota e geradores de link
  modeloPrevisoes.js  ordena e prepara os itens da lista
  modeloMapa.js       prepara o resumo do ônibus
  localPonto.js       encontra o ponto na lista, distância, ponto guardado no localStorage
  localizacao.js      localização do navegador convertida em ErroApp
  atualizador.js      repetição periódica, pausada com a aba escondida
  app.js              roteamento, tratadores globais de erro, service worker
  ui/
    painelErro.js     desenha um ErroApp
    telaBusca.js
    telaPrevisoes.js
    telaMapa.js
```

Dependências seguem uma direção só: `ui/*` e `app.js` usam os módulos puros; os módulos puros nunca usam `ui/*`. Todos os módulos fora de `ui/`, `app.js` e `atualizador.js` rodam no Node e têm testes em `tests/`.

## Fluxo de uma consulta

1. A tela de busca valida o número e muda o hash para `#/ponto/<n>`.
2. `app.js` recebe o evento `hashchange`, esconde todas as telas e chama `mostrarTelaPrevisoes(n)`.
3. A tela chama `buscarPrevisoes(n)` → `postarFormulario` → `fetch`.
4. `api.js` verifica o envelope e normaliza a resposta; qualquer problema vira `ErroApp`.
5. `modeloPrevisoes.js` ordena e prepara os textos; a tela os desenha com `textContent`.
6. O atualizador repete o passo 3 a cada 30 segundos enquanto a tela estiver aberta.

## Formato interno dos dados

Previsão de uma linha (saída de `normalizarPrevisoes`):

```js
{ linha: '022', destino: 'T GARAVELO', proximo: Chegada | null, seguinte: Chegada | null }
// Chegada:
{ qualidade: 'tempo-real' | 'tabela-horaria' | 'desconhecida', qualidadeTexto, numeroOnibus: string | null,
  horaPlanejada: string | null, horaPrevista: string | null, minutos: number | null }
```

Posição (saída de `normalizarPosicao`):

```js
{ numeroOnibus, linha, itinerario, destino, latitude, longitude, situacao, acessivel: boolean | null,
  horaPrevista, minutos }
```

## Posição do ponto no mapa

A rota de posição do ônibus não informa onde fica o ponto. A tela do mapa resolve isso assim:

1. Se a posição do ponto já está guardada no `localStorage` (chave `simplificado:ponto:<n>`), o marcador do ponto aparece direto, sem pedir localização.
2. Caso contrário, a tela explica a limitação e oferece o botão "Mostrar o ponto no mapa". A localização só é pedida ao navegador depois desse toque.
3. Com a localização, `buscarPontosProximos` consulta `/pontoparada/proximos`, e `encontrarPonto` procura o número do ponto na lista.
4. Ponto encontrado: o marcador do ponto aparece e a posição é guardada no aparelho. Ponto não encontrado: um aviso diz que o usuário parece estar a mais de cerca de 1,6 km, e o mapa mostra a posição do usuário.
5. Com o ponto (ou o usuário) e o ônibus no mapa, cada atualização da posição enquadra os dois e recalcula a distância em linha reta.

Posição de um ponto (saída de `normalizarPontosProximos`):

```js
{ numeroPonto: '954', endereco: string | null, latitude: number, longitude: number }
```

## Cache e funcionamento sem internet

O `sw.js` guarda os arquivos do aplicativo (lista `ARQUIVOS`) e responde a eles a partir do cache. Pedidos a outras origens (API e mapa) passam direto para a rede. Ao mudar qualquer arquivo listado, aumente `VERSAO`; o teste `tests/sw.test.js` confere se a lista está completa.

## Ferramentas de desenvolvimento

- `ferramentas/servidor-falso.py` imita a API com cenários escolhidos pelo número do ponto.
- `ferramentas/ver-tela.py` abre uma rota no Chromium sem interface e confere textos esperados.
- `?api=http://127.0.0.1:8124` na URL troca a API pela falsa, só em `localhost`/`127.0.0.1`.
