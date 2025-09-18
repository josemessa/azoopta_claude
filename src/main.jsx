// main.jsx o index.jsx
import React from "react";
import { createRoot } from "react-dom/client";
import { Provider } from "react-redux";
import { BrowserRouter } from "react-router-dom";
import App from "./App.jsx";
import { store } from "./redux/store";
import "./index.css";
import "./styles/custom.scss";
import "bootstrap/dist/css/bootstrap.min.css";
import "bootstrap/dist/js/bootstrap.bundle.min.js";
import "flag-icon-css/css/flag-icons.min.css";
import ToastHost from "../src/common/ToastHost.jsx";
import InstallBanner from './InstallBanner'
import './pwa-banner.css'
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(console.error);
  });
}
// antes de renderizar tu app
const isStandalone =
  window.matchMedia('(display-mode: standalone)').matches ||
  window.navigator.standalone === true;
if (isStandalone) {
  document.documentElement.classList.add('is-pwa');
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