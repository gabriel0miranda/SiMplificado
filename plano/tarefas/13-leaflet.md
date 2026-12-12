# Tarefa 13 — Biblioteca de mapas Leaflet

## Objetivo

Copiar a biblioteca Leaflet 1.9.4 para `vendor/leaflet/`. O Leaflet desenha o mapa com as imagens do OpenStreetMap. A cópia fica dentro do projeto (em vez de vir de um CDN) para que o *service worker* consiga guardá-la e o aplicativo abra sem internet.

## Pré-requisitos

- `npm` disponível. Esta tarefa não cria `node_modules`; usa `npm pack` só para baixar o pacote.

## Comandos

Execute na raiz do projeto, exatamente nesta ordem:

```sh
mkdir -p vendor/leaflet .tmp-leaflet
npm pack leaflet@1.9.4 --pack-destination .tmp-leaflet
tar -xzf .tmp-leaflet/leaflet-1.9.4.tgz -C .tmp-leaflet
cp .tmp-leaflet/package/dist/leaflet.js .tmp-leaflet/package/dist/leaflet.css vendor/leaflet/
cp -r .tmp-leaflet/package/dist/images vendor/leaflet/
rm -rf .tmp-leaflet
```

Não edite os arquivos copiados.

## Verificação

```sh
ls vendor/leaflet
head -c 200 vendor/leaflet/leaflet.js
```

Resultado esperado: a listagem mostra `images`, `leaflet.css` e `leaflet.js`; o início de `leaflet.js` contém `Leaflet 1.9.4`.

## Critérios de aceite

- [ ] `vendor/leaflet/leaflet.js` e `vendor/leaflet/leaflet.css` existem.
- [ ] A pasta `.tmp-leaflet` foi apagada.

## Ao terminar

1. Rode `npm test` uma última vez e confirme que nenhum teste falha.
2. Marque esta tarefa como concluída em `plano/PROGRESSO.md`, trocando `[ ]` por `[x]` na linha dela.
3. Responda com um resumo curto: arquivos criados ou alterados e o resultado da verificação.
