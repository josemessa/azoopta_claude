// sw.js — PWA estable para Vite/SPA con guardas para dev/HMR
const VERSION = 'v4';
const CACHE_STATIC = `static-${VERSION}`;

// Detecta dev (localhost/127.0.0.1)
const IS_DEV_HOST = ['localhost', '127.0.0.1'].includes(self.location.hostname);

// OFFLINE_URL respetando el scope/base de despliegue
const OFFLINE_URL = new URL('index.html', self.registration?.scope || '/').pathname;

// ---- Instalación ----
self.addEventListener('install', (event) => {
  // En dev: no caches, no-ops
  if (IS_DEV_HOST) {
    self.skipWaiting();
    return;
  }
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_STATIC).then((c) => c.addAll([OFFLINE_URL]))
  );
});

// ---- Activación ----
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    // En dev: desregistra este SW para no romper HMR
    if (IS_DEV_HOST) {
      try {
        const regs = await self.registration.unregister();
        // limpia caches por si quedó algo de builds previas
        const keys = await caches.keys();
        await Promise.all(keys.map(k => caches.delete(k)));
        return;
      } catch (e) { /* noop */ }
    }

    // Limpia cachés viejas en prod
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k !== CACHE_STATIC).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

// ---- Fetch ----
self.addEventListener('fetch', (event) => {
  const req = event.request;

  // Solo GET
  if (req.method !== 'GET') return;

  // En dev: NO interceptar nada (por si no se pudo desregistrar aún)
  if (IS_DEV_HOST) return;

  const url = new URL(req.url);
  const sameOrigin = url.origin === self.location.origin;

  // --- DENYLIST de Vite/HMR (evita romper dev/herramientas) ---
  // *Esto también protege en prod si usas vistas de previsualización o similares*
  if (
    sameOrigin && (
      url.pathname.startsWith('/@vite') ||
      url.pathname.includes('__vite_ping') ||
      url.pathname.includes('@react-refresh') ||
      url.pathname.startsWith('/node_modules') ||
      url.pathname.startsWith('/src/')
    )
  ) {
    return; // dejar pasar al network sin interceptar
  }

  // Navegaciones / HTML: network-first con fallback a OFFLINE
  const isNavigation =
    req.mode === 'navigate' ||
    (req.destination === 'document') ||
    ((req.headers.get('accept') || '').includes('text/html'));

  if (isNavigation) {
    event.respondWith((async () => {
      try {
        // Red primero (evita servir HTML obsoleto)
        return await fetch(req);
      } catch {
        const cached = await caches.match(OFFLINE_URL, { ignoreSearch: true });
        return cached || new Response('Offline', { status: 503 });
      }
    })());
    return;
  }

  // Estáticos de mismo origen: cache-first con refresh en background
  const staticDest = ['script', 'style', 'image', 'font', 'audio', 'video', 'track'];
  if (sameOrigin && staticDest.includes(req.destination)) {
    event.respondWith((async () => {
      const cached = await caches.match(req, { ignoreSearch: true });
      if (cached) {
        // Actualiza en background sin bloquear
        fetch(req).then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_STATIC).then((c) => c.put(req, copy));
          }
        }).catch(() => {});
        return cached;
      }
      try {
        const res = await fetch(req);
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE_STATIC).then((c) => c.put(req, copy));
        }
        return res;
      } catch {
        return new Response('Asset unavailable offline', { status: 504 });
      }
    })());
    return;
  }

  // Todo lo demás (APIs, cross-origin, etc.) → no interceptar
});
