// sw.js — red primero (para no quedarse con versiones viejas), con caché de
// respaldo para que la app siga funcionando 100% offline sin conexión.

const CACHE_NAME = 'himnario-cache-v2';
const ARCHIVOS_PRECACHE = [
  './',
  './index.html',
  './manifest.json',
  './css/style.css',
  './js/data.js',
  './js/historial.js',
  './js/presentacion.js',
  './js/app.js',
  './data/himnos.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(ARCHIVOS_PRECACHE))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then(nombres =>
      Promise.all(
        nombres
          .filter(n => n.indexOf('himnario-cache-') === 0 && n !== CACHE_NAME)
          .map(n => caches.delete(n))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  event.respondWith(
    // 1. intenta la red primero, para que el usuario reciba siempre la última versión
    fetch(event.request)
      .then(networkRes => {
        const clone = networkRes.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
        return networkRes;
      })
      // 2. si no hay conexión, usa lo que haya guardado en caché
      .catch(() => caches.match(event.request))
  );
});
