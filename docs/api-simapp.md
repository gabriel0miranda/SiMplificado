# Referência da API do SiMapp (RMTC Goiânia)

Este documento descreve as três rotas da API do SiMapp usadas pelo aplicativo. As informações vêm de duas fontes: a captura `simapp-caps.har`, feita com o aplicativo oficial para iPhone em 11/12/2026, e chamadas de teste feitas em 12/12/2026 e 29/12/2026. A API não tem documentação pública; tudo aqui é **observado**, não garantido.

## Características gerais

- Endereço base: `https://simapp.rmtcgoiania.com.br`.
- Método: `POST`, com corpo `application/x-www-form-urlencoded`.
- Autenticação: nenhuma. O aplicativo oficial envia um cookie, mas as rotas respondem normalmente sem ele.
- Acesso a partir do navegador, controlado pelo mecanismo Cross-Origin Resource Sharing (CORS): permitido. A resposta traz `Access-Control-Allow-Origin: *`, e um POST com corpo form-urlencoded é uma "requisição simples", que dispensa a consulta prévia (*preflight*). Por isso o PWA chama a API diretamente, sem servidor intermediário.
- O status HTTP é **sempre 200**, inclusive nos erros. O sucesso ou a falha vêm no campo `status` do JSON.

## Envelope comum

Toda resposta tem a forma:

```json
{ "status": "true", "mensagem": "", "data": [ ... ] }
```

| Campo | Tipo | Observado |
|---|---|---|
| `status` | texto | `"true"` (sucesso), `"false"` (pedido incompleto ou dado indisponível), `"erro"` (ponto inexistente) |
| `mensagem` | texto | vazio no sucesso; frase em português no erro, pronta para mostrar ao usuário |
| `data` | lista | presente só quando `status` é `"true"` |

## Rota `/pontoparada/previsaochegada`

Devolve as previsões de chegada de todas as linhas que passam num ponto.

Corpo do pedido: `qryIdPontoParada=954`.

Exemplo de item de `data` (resposta completa em `tests/fixtures/previsoes-ok.json`):

```json
{
  "Linha": "014",
  "Destino": "PQ ATHENEU",
  "Proximo": {
    "Qualidade": "Tempo Real",
    "NumeroOnibus": "20597",
    "HoraChegadaPlanejada": "2026-12-11T22:56:27-03:00",
    "HoraChegadaPrevista": "2026-12-11T23:04:32-03:00",
    "PrevisaoChegada": 38
  },
  "Seguinte": {
    "Qualidade": "Tabela Horária",
    "NumeroOnibus": "0",
    "HoraChegadaPlanejada": "2026-12-11T23:50:27-03:00",
    "HoraChegadaPrevista": "2026-12-11T23:50:27-03:00",
    "PrevisaoChegada": 83
  }
}
```

| Campo | Significado |
|---|---|
| `Linha` | número da linha, em texto com zeros à esquerda (`"005"`) |
| `Destino` | nome do destino da viagem |
| `Proximo` | próxima chegada; parece estar sempre presente |
| `Seguinte` | chegada depois da próxima; **opcional** |
| `Qualidade` | `"Tempo Real"` (calculada pela posição do ônibus) ou `"Tabela Horária"` (pelo horário programado). Outros valores podem existir; não foram vistos |
| `NumeroOnibus` | número do veículo em texto. `"0"` significa que não há veículo identificado (visto em "Tabela Horária") |
| `HoraChegadaPlanejada` | horário programado, ISO 8601 com fuso `-03:00` |
| `HoraChegadaPrevista` | horário estimado, mesmo formato |
| `PrevisaoChegada` | minutos até a chegada, número inteiro |

Respostas de erro observadas:

| Pedido | Resposta |
|---|---|
| ponto inexistente (`99999999`) ou não numérico (`abc`) | `{"status":"erro","mensagem":"O ponto de parada informada não existe"}` |
| sem o campo ou com valor vazio | `{"status":"false","mensagem":"Informe o número do ponto de parada!"}` |
| ponto válido de madrugada (1h) | `{"status":"true","mensagem":"","data":[]}` |

## Rota `/veiculo/recuperarposicao`

Devolve a posição atual de um ônibus. Exige o ponto **e** o veículo.

Corpo do pedido: `qryIdPontoParada=954&qryIdVeiculo=50500`.

Resposta de sucesso (`tests/fixtures/posicao-ok.json`):

```json
{
  "status": "true", "mensagem": "",
  "data": [{
    "Numero": 50500,
    "PontoParada": {},
    "Linha": { "LinhaNumero": "022", "LinhaItinerario": "Terminal Garavelo / T. Bandeiras / Campinas / Via Av. da Paz" },
    "Destino": { "DestinoNome": "T GARAVELO" },
    "Posicao": { "Latitude": -16.67078968, "Longitude": -49.29376015 },
    "Situacao": "Atrasado",
    "Acessivel": 1,
    "Previsao": { "HoraChegadaPrevista": "2026-12-11T22:30:18-03:00", "PrevisaoChegada": 3 }
  }]
}
```

Observações:

- `Numero` é número, ao contrário de `NumeroOnibus` da outra rota, que é texto.
- `PontoParada` veio vazio (também numa chamada de 29/12/2026): esta rota **não informa** a posição do ponto. O aplicativo a obtém pela rota `/pontoparada/proximos`, descrita adiante.
- `Acessivel` veio como `1`; supõe-se `0` para veículo sem acessibilidade.

Respostas de erro observadas:

| Situação | Resposta |
|---|---|
| ônibus sem posição disponível (frequente) | `{"status":"false","mensagem":"Não foi possível obter a posição deste veículo neste momento."}` |
| veículo `0` ou vazio | `{"status":"false","mensagem":"Informe o número do ônibus que deseja acompanhar."}` |

## Rota `/pontoparada/proximos`

Devolve os pontos de parada próximos de uma coordenada. Ela não aparece na captura do aplicativo oficial; foi encontrada por teste em 29/12/2026. É a única forma conhecida de obter a posição de um ponto, porque não existe busca pelo número.

Corpo do pedido: `qryLatitude=-16.669711&qryLongitude=-49.289261`.

Exemplo de item de `data` (resposta completa em `tests/fixtures/pontos-proximos-ok.json`, consultada nas coordenadas do ponto 954):

```json
{
  "IdPontoParada": "954",
  "Endereco": "Avenida 24 De Outubro, St. Campinas - Goiania",
  "Latitude": "-16.669711",
  "Longitude": "-49.289261",
  "Linhas": [{ "Numero": "005", "Itinerario": "Terminal Garavelo / T. Bandeiras / Campinas" }]
}
```

Observações:

- `IdPontoParada`, `Latitude` e `Longitude` vêm como **texto**.
- O raio é fixo; nenhum parâmetro de raio foi aceito nos testes. Os pontos devolvidos chegam a cerca de 1,6 km pela fórmula de Haversine, e o aplicativo informa "cerca de 1,6 km".
- Uma consulta devolveu entre 130 e 150 pontos na região de Campinas.
- O aplicativo só envia números, formatados com 6 casas decimais.

Respostas observadas:

| Pedido | Resposta |
|---|---|
| coordenada fora da região (São Paulo) | `{"status":"true","mensagem":"","data":[]}` |
| sem os campos | `{"status":"false","mensagem":"É necessário informar uma Latitude e uma Longitude válida para pesquisa"}` |
| valor não numérico | `{"status":"false","mensagem":"Houve um erro no processamento de sua solicitação"}` |

## Pontos desconhecidos

- Limite de requisições por cliente: não observado. O aplicativo consulta a cada 30 s (previsões) e 15 s (posição), só com a aba visível.
- Outros valores de `Qualidade`, `Situacao` e `status`: o código trata qualquer valor desconhecido de forma explícita, sem esconder.
- Estabilidade: a API pode mudar sem aviso. Por isso toda resposta é validada, e um formato inesperado vira o erro `RESPOSTA_INVALIDA`.
