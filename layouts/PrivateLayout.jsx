import React, { useState } from "react";
import { Link, Outlet } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useSelector } from "react-redux";
import Sidebar from "../common/SidebarAdmin";

const PrivateLayout = () => {
  const { t } = useTranslation();
  const { userData } = useSelector((state) => state.auth);
  if (!userData) return null;

  const [collapsed, setCollapsed] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  return (
    <div
      className="d-flex"
      id="home-wrapper"
      style={{ height: "100vh", overflow: "hidden" }}
    >
      <Sidebar
        collapsed={collapsed}
        setCollapsed={setCollapsed}
        isMobileOpen={isMobileOpen}
        setIsMobileOpen={setIsMobileOpen}
      />

      <div
        className="flex-grow-1 d-flex flex-column"
        style={{
          width: "100%",
          height: "100vh",
          overflowY: "auto",
          transition: "all 0.3s ease",
        }}
      >
        {/* Estilos puntuales para garantizar el stacking correcto */}
        <style>{`
          /* Navbar por encima de contenido normal pero debajo de modales (1050) */
          .app-navbar-fixed {
            z-index: 1030 !important;
          }
          /* Dropdown del navbar ligeramente por encima del navbar */
          .app-navbar-fixed .dropdown-menu {
            z-index: 1031 !important;
          }
        `}</style>

        {/* Navbar sticky con z-index controlado */}
        <nav
          className="navbar navbar-light bg-light px-4 shadow-sm d-flex justify-content-between align-items-center sticky-top app-navbar-fixed"
          style={{ top: 0 }} // sticky-top ya lo hace, por claridad
        >
          <div className="dropdown ms-auto">
            <button
              className="btn btn-outline-primary dropdown-toggle"
              type="button"
              id="userDropdown"
              data-bs-toggle="dropdown"
              aria-expanded="false"
              // Evita reposicionamiento que a veces provoca recortes dentro de contenedores con overflow
              data-bs-display="static"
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

        <main className="p-4 flex-grow-1 bg-light">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default PrivateLayout;
