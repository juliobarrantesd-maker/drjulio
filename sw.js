// Service worker unificado — Dr. Julio Barrantes
// Permite que Recetario, Laboratorio y Expediente funcionen sin conexión.
// Estrategia: red primero (para recibir actualizaciones al resubir),
// con respaldo a caché cuando no hay internet.
const CACHE = 'drjulio-v18';

self.addEventListener('install', (e) => { self.skipWaiting(); });

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k.indexOf('drjulio-') === 0 && k !== CACHE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  // Siempre pregunta al servidor si hay versión nueva (no usa la copia vieja del navegador)
  const same = new URL(e.request.url).origin === self.location.origin;
  const net = same ? fetch(e.request.url, { cache: 'no-cache', credentials: 'same-origin' }) : fetch(e.request);
  e.respondWith(
    net
      .then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(e.request, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(e.request).then((r) => r || caches.match(e.request, { ignoreSearch: true })))
  );
});
