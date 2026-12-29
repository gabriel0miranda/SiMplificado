const VERSAO = 'simplificado-v2';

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
  './js/localizacao.js',
  './js/localPonto.js',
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
