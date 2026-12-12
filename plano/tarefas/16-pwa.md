# Tarefa 16 — Instalação como aplicativo (PWA)

## Objetivo

Tornar o site instalável e capaz de abrir sem internet. Um *Progressive Web App* (PWA) precisa de três peças:

1. **Ícones** em `icones/` (SVG e PNG de 192 e 512 pixels).
2. **Manifesto** `manifest.webmanifest`, que informa nome, cores e ícones ao sistema.
3. **Service worker** `sw.js`, um script que o navegador mantém em segundo plano e que aqui guarda os arquivos do aplicativo em cache.

## Regra de honestidade do cache

O *service worker* guarda **somente** os arquivos do próprio aplicativo. Ele nunca guarda respostas da API do SiMapp nem imagens do mapa: uma previsão antiga mostrada como atual seria uma mentira. Sem internet, o aplicativo abre e mostra o erro `SEM_CONEXAO`.

Sempre que um arquivo listado em `ARQUIVOS` mudar no futuro, aumente o número em `VERSAO` (`simplificado-v2`, `v3`...). Sem isso, os aparelhos continuam usando a versão antiga.

## Pré-requisitos

- Tarefas 01 a 15 concluídas.
- `rsvg-convert` disponível (pacote `librsvg`).

## Arquivos desta tarefa

### Arquivo: `icones/icone.svg` (criar)

```xml
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" rx="96" fill="#0f3d3e"/>
  <rect x="136" y="96" width="240" height="280" rx="40" fill="#ffffff"/>
  <rect x="164" y="132" width="184" height="110" rx="12" fill="#0f3d3e"/>
  <circle cx="190" cy="318" r="22" fill="#c2410c"/>
  <circle cx="322" cy="318" r="22" fill="#c2410c"/>
  <rect x="160" y="376" width="44" height="48" rx="10" fill="#ffffff"/>
  <rect x="308" y="376" width="44" height="48" rx="10" fill="#ffffff"/>
</svg>
```

## Comandos

```sh
rsvg-convert -w 192 -h 192 icones/icone.svg -o icones/icone-192.png
rsvg-convert -w 512 -h 512 icones/icone.svg -o icones/icone-512.png
```

### Arquivo: `manifest.webmanifest` (criar)

```json
{
  "name": "SiMplificado — previsão de ônibus",
  "short_name": "SiMplificado",
  "description": "Previsão de chegada dos ônibus de Goiânia pelo número do ponto.",
  "lang": "pt-BR",
  "start_url": "./",
  "scope": "./",
  "display": "standalone",
  "background_color": "#f6f7f5",
  "theme_color": "#0f3d3e",
  "icons": [
    { "src": "icones/icone-192.png", "sizes": "192x192", "type": "image/png" },
    { "src": "icones/icone-512.png", "sizes": "512x512", "type": "image/png" },
    { "src": "icones/icone.svg", "sizes": "any", "type": "image/svg+xml" }
  ]
}
```

### Arquivo: `sw.js` (criar)

```js
const VERSAO = 'simplificado-v1';

const ARQUIVOS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/app.css',
  './icones/icone.svg',
  './icones/icone-192.png',
  './icones/icone-512.png',
  './vendor/leaflet/leaflet.js',
  './vendor/leaflet/leaflet.css',
  './js/api.js',
  './js/app.js',
  './js/atualizador.js',
  './js/config.js',
  './js/erros.js',
  './js/formatar.js',
  './js/http.js',
  './js/modeloMapa.js',
  './js/modeloPrevisoes.js',
  './js/rotas.js',
  './js/validacao.js',
  './js/ui/painelErro.js',
  './js/ui/telaBusca.js',
  './js/ui/telaMapa.js',
  './js/ui/telaPrevisoes.js',
];

self.addEventListener('install', (evento) => {
  evento.waitUntil(
    caches.open(VERSAO).then((cache) => cache.addAll(ARQUIVOS)).then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (evento) => {
  evento.waitUntil(
    caches.keys()
      .then((nomes) => Promise.all(nomes.filter((nome) => nome !== VERSAO).map((nome) => caches.delete(nome))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (evento) => {
  const pedido = evento.request;
  if (pedido.method !== 'GET') return;
  const url = new URL(pedido.url);
  if (url.origin !== self.location.origin) return;
  evento.respondWith(
    caches.match(pedido, { ignoreSearch: true }).then((emCache) => emCache || fetch(pedido)),
  );
});
```

### Arquivo: `tests/sw.test.js` (criar)

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';

const raiz = new URL('../', import.meta.url);
const textoSw = readFileSync(new URL('sw.js', raiz), 'utf8');
const blocoArquivos = /const ARQUIVOS = \[([\s\S]*?)\];/.exec(textoSw);
const arquivos = blocoArquivos ? [...blocoArquivos[1].matchAll(/'([^']+)'/g)].map((m) => m[1]) : [];

test('sw.js declara VERSAO e ARQUIVOS', () => {
  assert.match(textoSw, /const VERSAO = 'simplificado-v\d+';/);
  assert.ok(arquivos.length > 0, 'lista ARQUIVOS não encontrada');
});

test('todo arquivo listado no service worker existe', () => {
  for (const caminho of arquivos) {
    if (caminho === './') continue;
    assert.ok(existsSync(new URL(caminho, raiz)), `listado no sw.js mas não existe: ${caminho}`);
  }
});

test('todo módulo JavaScript do aplicativo está listado no service worker', () => {
  const modulos = [
    ...readdirSync(new URL('js/', raiz)).filter((n) => n.endsWith('.js')).map((n) => `./js/${n}`),
    ...readdirSync(new URL('js/ui/', raiz)).filter((n) => n.endsWith('.js')).map((n) => `./js/ui/${n}`),
  ];
  for (const modulo of modulos) {
    assert.ok(arquivos.includes(modulo), `falta no ARQUIVOS do sw.js: ${modulo}`);
  }
});

test('o service worker nunca guarda respostas da API em cache', () => {
  assert.doesNotMatch(textoSw, /simapp/);
  assert.match(textoSw, /url\.origin !== self\.location\.origin/);
});
```

## Verificação

```sh
npm test
python3 ferramentas/ver-tela.py '#/'
```

Resultado esperado: `ℹ fail 0`; a saída do `ver-tela.py` **não** contém "não pôde ser ativado".

## Critérios de aceite

- [ ] `icones/icone-192.png` e `icones/icone-512.png` existem.
- [ ] `tests/sw.test.js` passa (todo arquivo listado existe e todo módulo de `js/` está listado).
- [ ] `npm test` termina sem falhas.

## Ao terminar

1. Rode `npm test` uma última vez e confirme que nenhum teste falha.
2. Marque esta tarefa como concluída em `plano/PROGRESSO.md`, trocando `[ ]` por `[x]` na linha dela.
3. Responda com um resumo curto: arquivos criados ou alterados e o resultado da verificação.
