import React, { useState, useEffect } from "react";
import { Link, Outlet } from "react-router-dom";
import { useTranslation } from "react-i18next";
import "./HomeComponent.css";
import { useSelector } from "react-redux";

const HomeComponent = () => {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const { userData } = useSelector((state) => state.auth);

  const toggleSidebar = () => setOpen((v) => !v);
  const closeSidebar = () => setOpen(false);

  // Bloquear scroll del body cuando el sidebar está abierto (móvil)
  useEffect(() => {
    if (open) {
      document.documentElement.classList.add("no-scroll");
      document.body.classList.add("no-scroll");
    } else {
      document.documentElement.classList.remove("no-scroll");
      document.body.classList.remove("no-scroll");
    }
    return () => {
      document.documentElement.classList.remove("no-scroll");
      document.body.classList.remove("no-scroll");
    };
  }, [open]);

  return (
    <div id="home-wrapper" className="d-flex">
      {/* SIDEBAR (overlay en móvil) */}
      <aside
        className={`app-sidebar bg-primary text-white p-3 ${
          open ? "show" : ""
        }`}
        role="navigation"
        aria-hidden={!open}
      >
        <div className="d-flex align-items-center justify-content-between mb-3">
          <h4 className="m-0">{t("sidebar.title")}</h4>
          <button
            className="btn btn-outline-light d-md-none"
            onClick={toggleSidebar}
            aria-label={t("common.close") || "Cerrar"}
          >
            ✕
          </button>
        </div>

        <nav className="nav flex-column">
          <Link
            to="/dashboard"
            className="nav-link text-white d-flex align-items-center gap-2"
            onClick={closeSidebar}
          >
            <i className="fas fa-home" />
            {t("sidebar.dashboard")}
          </Link>
          <Link
            to="/profile"
            className="nav-link text-white d-flex align-items-center gap-2"
            onClick={closeSidebar}
          >
            <i className="fas fa-user" />
            {t("sidebar.profile")}
          </Link>
          <Link
            to="/settings"
            className="nav-link text-white d-flex align-items-center gap-2"
            onClick={closeSidebar}
          >
            <i className="fas fa-cog" />
            {t("sidebar.settings")}
          </Link>
          <Link
            to="/support"
            className="nav-link text-white d-flex align-items-center gap-2"
            onClick={closeSidebar}
          >
            <i className="fas fa-life-ring" />
            {t("sidebar.support")}
          </Link>
          <Link
            to="/logout"
            className="nav-link text-white d-flex align-items-center gap-2"
            onClick={closeSidebar}
          >
            <i className="fas fa-sign-out-alt" />
            {t("sidebar.logout")}
          </Link>
        </nav>
      </aside>

      {/* BACKDROP */}
      {open && (
        <div className="app-backdrop" onClick={closeSidebar} aria-hidden="true" />
      )}

      {/* TOPBAR + CONTENIDO */}
      <div className="flex-grow-1 w-100">
        <nav className="navbar navbar-light bg-light px-3 app-topbar fixed-top-custom">
          <button
            className="btn btn-outline-primary d-md-none"
            onClick={toggleSidebar}
            aria-label={t("common.menu") || "Menú"}
          >
            ☰
          </button>

          <div className="dropdown ms-auto">
            <button
              className="btn btn-outline-primary dropdown-toggle"
              type="button"
              id="userDropdown"
              data-bs-toggle="dropdown"
              aria-expanded="false"
            >
              {userData?.name || "Usuario"}
            </button>
            <ul
              className="dropdown-menu dropdown-menu-end"
              aria-labelledby="userDropdown"
            >
              <li>
                <Link className="dropdown-item" to="/profile">
                  👤 {t("navbar.profile")}
                </Link>
              </li>
              <li>
                <Link className="dropdown-item" to="/settings">
                  ⚙️ {t("navbar.settings")}
                </Link>
              </li>
              <li>
                <hr className="dropdown-divider" />
              </li>
              <li>
                <Link className="dropdown-item text-danger" to="/logout">
                  🚪 {t("navbar.logout")}
                </Link>
              </li>
            </ul>
          </div>
        </nav>

        <main className="p-4 main-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default HomeComponent;
