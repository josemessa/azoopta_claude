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
  const [isMobileOpen, setIsMobileOpen] = useState(false); // 👈 NUEVO estado

  // Solo aplica margen si NO es móvil
  const shouldAddMargin = window.innerWidth >= 768;

  return (
    <div className="d-flex" id="home-wrapper" style={{ minHeight: "100vh" }}>
      {/* Sidebar con nuevos props */}
      <Sidebar
        collapsed={collapsed}
        setCollapsed={setCollapsed}
        isMobileOpen={isMobileOpen}
        setIsMobileOpen={setIsMobileOpen}
      />

      {/* Contenido principal */}
      <div
        className="flex-grow-1 d-flex flex-column"
        style={{
          width: "100%",
          transition: "all 0.3s ease",
        }}        
      >
        {/* Barra superior */}
        <nav className="navbar navbar-light bg-light px-4 shadow-sm d-flex justify-content-between align-items-center">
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
            <ul className="dropdown-menu dropdown-menu-end" aria-labelledby="userDropdown">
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

        {/* Contenido de la página */}
        <main className="p-4 flex-grow-1 bg-light">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default PrivateLayout;
