// sw.js — PWA estable para Vite/SPA
const CACHE_STATIC = 'static-v3';
const OFFLINE_URL = '/index.html';

// Instala rápido y prepara el offline básico (solo el HTML)
self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_STATIC).then((c) => c.addAll([OFFLINE_URL]))
  );
});

// Reclama clientes al activar y limpia cachés viejas
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k !== CACHE_STATIC).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

// Estrategias:
// - Navegaciones (HTML): network-first con fallback a OFFLINE_URL
// - Recursos estáticos (script/style/image/font) MISMO ORIGEN: cache-first con actualización en segundo plano y fallback a caché si falla la red
// - Resto (APIs, cross-origin, no-GET): no interceptar
self.addEventListener('fetch', (event) => {
  const req = event.request;

  // Solo manejamos GET
  if (req.method !== 'GET') return;

  // Navegaciones / HTML
  const isNavigation =
    req.mode === 'navigate' ||
    (req.headers.get('accept') || '').includes('text/html');

  if (isNavigation) {
    event.respondWith((async () => {
      try {
        // Red primero (evita servir HTML obsoleto)
        return await fetch(req);
      } catch (err) {
        // Sin red: sirve index offline
        const cached = await caches.match(OFFLINE_URL);
        return cached || new Response('Offline', { status: 503 });
      }
    })());
    return;
  }

  // Estáticos (solo mismo origen)
  const dest = req.destination; // 'script' | 'style' | 'image' | 'font' | ...
  const sameOrigin = new URL(req.url).origin === self.location.origin;

  if (sameOrigin && ['script', 'style', 'image', 'font'].includes(dest)) {
    event.respondWith((async () => {
      // Cache first
      const cached = await caches.match(req, { ignoreSearch: true });
      if (cached) {
        // Actualiza en background
        fetch(req).then((res) => {
          if (res && res.ok) caches.open(CACHE_STATIC).then((c) => c.put(req, res));
        }).catch(() => {});
        return cached;
      }
      // Si no está en caché, tira de red y guarda
      try {
        const res = await fetch(req);
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE_STATIC).then((c) => c.put(req, copy));
        }
        return res;
      } catch (err) {
        // Fallback: nada en caché y red caída
        return new Response('Asset unavailable offline', { status: 504 });
      }
    })());
    return;
  }

  // Todo lo demás (API externa, Google, etc.) → no interceptar
});
