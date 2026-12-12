# Política de erros

Esta política define como o SiMplificado trata erros e informações indisponíveis. Ela é o requisito central do produto: a aplicação **nunca esconde um erro** e **sempre explica o erro** que mostra.

## Princípios

1. **Todo erro aparece na tela.** Nenhum `catch` vazio; nenhuma falha registrada só no console.
2. **Todo erro tem quatro partes:** título (o que aconteceu), explicação (por que, até onde se sabe), "O que fazer" (ação possível do usuário) e detalhes técnicos recolhidos (para quem for investigar).
3. **Incerteza é declarada.** Quando o aplicativo não sabe a causa, ele diz que não sabe. Exemplo: sem resposta do servidor, ele não afirma "você está sem internet", pois também pode ser o servidor fora do ar.
4. **A mensagem do servidor é repetida literalmente**, entre aspas, quando existe.
5. **Dado velho nunca se passa por dado novo.** Toda lista e toda posição mostram a hora em que foram obtidas. Se uma atualização falha, o dado anterior continua visível, esmaecido e com o aviso "pode estar desatualizado". O *service worker* nunca guarda respostas da API.
6. **Ausência de informação é informação.** Lista vazia, viagem sem ônibus identificado e posição do ponto desconhecida têm, cada uma, um texto explicativo.

## Catálogo de erros

Todo erro exibido é um `ErroApp` criado por `criarErro(codigo, detalhes)` em `js/erros.js`.

| Código | Quando acontece |
|---|---|
| `NUMERO_PONTO_INVALIDO` | reservado para validação; hoje a tela de busca mostra o motivo direto abaixo do campo |
| `SEM_CONEXAO` | `navigator.onLine` é `false`, ou o `fetch` falhou sem resposta |
| `TEMPO_ESGOTADO` | o servidor não respondeu em 15 segundos |
| `HTTP_ERRO` | status HTTP fora de 200–299 |
| `RESPOSTA_INVALIDA` | corpo que não é JSON, JSON sem `status`, ou campos obrigatórios ausentes |
| `API_RECUSOU` | `status` diferente de `"true"`; repete a `mensagem` do servidor |
| `POSICAO_INVALIDA` | latitude/longitude ausentes, fora do intervalo ou iguais a `0, 0` |
| `ROTA_DESCONHECIDA` | o endereço depois do `#` não corresponde a nenhuma tela |
| `MAPA_INDISPONIVEL` | o Leaflet não carregou ou as imagens do OpenStreetMap falharam |
| `ERRO_INESPERADO` | qualquer exceção não prevista, capturada pelos tratadores globais |

## Estados que não são erros, mas são explicados

| Situação | Texto mostrado (resumo) |
|---|---|
| lista de previsões vazia | o servidor não informou previsões; o aplicativo não sabe o motivo |
| chegada pela tabela horária sem ônibus | não há ônibus identificado para localizar |
| linha listada sem nenhuma chegada | o servidor listou a linha sem previsão |
| posição do ponto no mapa | a API não informa a localização do ponto |
| tipo de previsão desconhecido | repete o texto de `Qualidade` enviado pelo servidor |

## Falhas na própria inicialização

Se um módulo JavaScript não carregar, o `index.html` tem um script clássico que mostra "O aplicativo não conseguiu iniciar" com a mensagem do navegador. Se o aplicativo não terminar de iniciar em 10 segundos, a mesma caixa aparece. Sem JavaScript, um `<noscript>` explica o problema.
