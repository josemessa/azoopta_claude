// vite.config.js
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      // Usaremos TU service worker y TU manifest externo
      strategies: 'injectManifest',
      srcDir: 'public',
      filename: 'sw.js',
      injectRegister: 'auto',

      // 👉 muy importante si usas manifest.webmanifest propio
      // el plugin NO generará manifest (evita conflictos)
      manifest: false,

      // sube el límite por si se cuela algo grande (no debería romper)
      workbox: {
        maximumFileSizeToCacheInBytes: 50 * 1024 * 1024,
        // opcional: limita qué entra al precache por patrones
        // (con injectManifest, lo principal lo controlas desde sw.js)
        globPatterns: ['**/*.{css,html,ico,png,svg,webp,woff2}'],
      },
    }),
  ],
  build: {
    // (Opcional) split básico para evitar un único mega-bundle
    rollupOptions: {
      output: {
        manualChunks: {
          react: ['react', 'react-dom'],
        },
      },
    },
  },
})
