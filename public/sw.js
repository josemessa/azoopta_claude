/// <reference lib="webworker" />
import { precacheAndRoute } from 'workbox-precaching'
import { registerRoute } from 'workbox-routing'
import { NetworkFirst, StaleWhileRevalidate, CacheFirst } from 'workbox-strategies'

// ⚡ Esto lo inyecta vite-plugin-pwa en el build
// Precache solo los assets pequeños (filtra aquí si hace falta)
precacheAndRoute(self.__WB_MANIFEST, {
  // Ejemplo: ignorar los mega-bundles de index-xxxx.js
  // Si quieres ser más agresivo, cambia la regex
  ignoreURLParametersMatching: [/index-.*\.js$/],
})

// --- RUNTIME CACHING ---

// JS runtime (para bundles grandes)
registerRoute(
  ({ request }) => request.destination === 'script',
  new NetworkFirst({
    cacheName: 'js-runtime',
    networkTimeoutSeconds: 5,
  })
)

// CSS runtime
registerRoute(
  ({ request }) => request.destination === 'style',
  new StaleWhileRevalidate({
    cacheName: 'css-runtime',
  })
)

// Imágenes runtime
registerRoute(
  ({ request }) => request.destination === 'image',
  new CacheFirst({
    cacheName: 'img-runtime',
    matchOptions: { ignoreVary: true },
    plugins: [
      {
        cacheWillUpdate: async ({ response }) => {
          // Cachea solo respuestas válidas
          return response && response.status === 200 ? response : null
        },
      },
    ],
  })
)

// --- AUTO UPDATE ---
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting()
  }
})
