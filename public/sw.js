const CACHE_NAME = 'hamburgueria-pwa-v1';
const APP_SHELL = [
  '/',
  '/index.html',
  '/burgers.html',
  '/bebidas.html',
  '/login.html',
  '/register.html',
  '/checkout.html',
  '/tracking.html',
  '/confirmation.html',
  '/manifest.webmanifest',
  '/assets/favicon.icon',
  '/assets/icons/icon-192.png',
  '/assets/icons/icon-512.png',
  '/assets/burger1.png',
  '/assets/burger2.png',
  '/assets/burger3.png',
  '/assets/burger4.png',
  '/assets/coca-cola1.png',
  '/assets/suco-laranja2.png',
  '/assets/agua-mineral3.png',
  '/assets/fanta-laranja4.png',
  '/assets/pepsi-cola5.png',
  '/assets/guarana6.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Nunca cacheia chamadas de API
  if (url.pathname.startsWith('/api/')) {
    return;
  }

  // Navegação HTML: Network-first com fallback para cache
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          return response;
        })
        .catch(() => caches.match(request).then((cached) => cached || caches.match('/index.html')))
    );
    return;
  }

  // Assets estáticos: Stale-while-revalidate
  event.respondWith(
    caches.match(request).then((cached) => {
      const networkFetch = fetch(request)
        .then((response) => {
          if (response && response.status === 200 && url.origin === self.location.origin) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => cached);

      return cached || networkFetch;
    })
  );
});
