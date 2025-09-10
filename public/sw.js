// sw.js — PWA estable para Vite/SPA
const CACHE_STATIC = 'static-v2';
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
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys.filter(k => k !== CACHE_STATIC).map(k => caches.delete(k))
      );
      await self.clients.claim();
    })()
  );
});

// Estrategias:
// - Navegaciones (HTML): network-first con fallback a OFFLINE_URL
// - Recursos estáticos (script/style/image/font): cache-first con "put" en segundo plano
// - El resto: dejar pasar sin interceptar
self.addEventListener('fetch', (event) => {
  const req = event.request;

  // 1) Navegaciones (cuando el usuario entra a una ruta SPA)
  const isNavigation =
    req.mode === 'navigate' ||
    (req.method === 'GET' && (req.headers.get('accept') || '').includes('text/html'));

  if (isNavigation) {
    event.respondWith(
      (async () => {
        try {
          // Siempre intenta red primero para no servir index.html obsoleto
          const fresh = await fetch(req);
          return fresh;
        } catch (err) {
          // Sin red: muestra el index offline
          const cached = await caches.match(OFFLINE_URL);
          return cached || new Response('Offline', { status: 503 });
        }
      })()
    );
    return;
  }

  // 2) Estáticos típicos: JS/CSS/IMG/FONT → cache-first (y actualiza caché en background)
  const dest = req.destination; // 'script' | 'style' | 'image' | 'font' | ...
  if (['script', 'style', 'image', 'font'].includes(dest)) {
    event.respondWith(
      (async () => {
        const cached = await caches.match(req, { ignoreSearch: true });
        if (cached) return cached;

        const res = await fetch(req);
        // Guarda en caché solo si es 200 y del mismo origen
        if (res && res.ok && new URL(req.url).origin === self.location.origin) {
          const copy = res.clone();
          caches.open(CACHE_STATIC).then((c) => c.put(req, copy));
        }
        return res;
      })()
    );
    return;
  }

  // 3) Para lo demás (APIs, etc.) no interceptamos
  // -> el navegador hará fetch normal
});
