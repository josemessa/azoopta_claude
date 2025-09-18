import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      injectRegister: "auto",
      devOptions: { enabled: false },         // ⬅️ clave
      workbox: {
        // No interceptar nada de Vite/HMR
        navigateFallbackDenylist: [
          /__vite_ping/,
          /@vite/,
          /@react-refresh/,
          /node_modules/,
          /src\//,
        ],
      },
    }),
  ],
  resolve: {
    // Por si acaso, evita duplicados de React
    dedupe: ["react", "react-dom", "react-router-dom"],
  },
});
