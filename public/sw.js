/// <reference lib="webworker" />
import { precacheAndRoute } from 'workbox-precaching'
import { registerRoute } from 'workbox-routing'
import { NetworkFirst, StaleWhileRevalidate, CacheFirst } from 'workbox-strategies'

// ⚡ Vite inyecta aquí los assets válidos (sin los JS gordos)
precacheAndRoute(self.__WB_MANIFEST)

// --- RUNTIME CACHING ---

// JS grandes (chunks)
registerRoute(
  ({ request }) => request.destination === 'script',
  new NetworkFirst({
    cacheName: 'js-runtime',
    networkTimeoutSeconds: 5,
  })
)

// CSS
registerRoute(
  ({ request }) => request.destination === 'style',
  new StaleWhileRevalidate({
    cacheName: 'css-runtime',
  })
)

// Imágenes
registerRoute(
  ({ request }) => request.destination === 'image',
  new CacheFirst({
    cacheName: 'img-runtime',
    matchOptions: { ignoreVary: true },
  })
)

// --- AUTO UPDATE ---
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting()
  }
})
