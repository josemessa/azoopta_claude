// main.jsx
import React from "react";
import { createRoot } from "react-dom/client";
import { Provider } from "react-redux";
import App from "./App.jsx";
import { store } from "./redux/store";
import "./index.css";
import "./styles/custom.scss";
import "bootstrap/dist/css/bootstrap.min.css";
import "bootstrap/dist/js/bootstrap.bundle.min.js";
import "flag-icon-css/css/flag-icons.min.css";
import ToastHost from "./common/ToastHost.jsx";
import InstallBanner from "./InstallBanner";
import "./pwa-banner.css";

// ---- PWA: sólo en producción ----
// ---- PWA: sólo en producción ----
async function setupServiceWorker() {
  if (!("serviceWorker" in navigator)) return;

  if (import.meta.env.DEV) {
    // Limpieza en desarrollo
    try {
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(regs.map(r => r.unregister()));
      if ("caches" in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map(k => caches.delete(k)));
      }
    } catch (e) {
      console.warn("[SW] cleanup dev failed:", e);
    }
    return;
  }

  // En producción: registrar el SW manual de public/sw.js
  try {
    await navigator.serviceWorker.register('/sw.js');
    console.log('[SW] registrado');
  } catch (e) {
    console.warn('[SW] registro fallido:', e);
  }
}
setupServiceWorker();


// Modo standalone (añade clase para estilos PWA instalados)
const isStandalone =
  window.matchMedia?.("(display-mode: standalone)")?.matches ||
  window.navigator.standalone === true;
if (isStandalone) {
  document.documentElement.classList.add("is-pwa");
}

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <Provider store={store}>
      <App />
      <InstallBanner />
      <ToastHost />
    </Provider>
  </React.StrictMode>
);