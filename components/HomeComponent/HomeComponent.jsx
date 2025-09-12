import React, { useState } from "react";
import { Link, Outlet } from "react-router-dom";
import { useTranslation } from "react-i18next";
import "./HomeComponent.css";
import { useSelector } from "react-redux";

const HomeComponent = () => {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);

  const { userData } = useSelector((state) => state.auth);

  const toggleSidebar = () => setOpen(!open);

  return (
    <div id="home-wrapper" className="d-flex">
      {/* Sidebar */}
      <div
        className={`bg-primary text-white p-3 vh-100 sidebar position-fixed top-0 start-0 ${
          open ? "show" : ""
        }`}
        style={{ zIndex: 1050, width: 250, transition: "transform 0.3s" }}
      >
        <div className="d-flex align-items-center justify-content-between mb-3">
          <h4 className="m-0">{t("sidebar.title")}</h4>
          <button
            className="btn btn-outline-light d-md-none"
            onClick={toggleSidebar}
          >
            ✕
          </button>
        </div>
        <nav className="nav flex-column">
          <Link
            to="/dashboard"
            className="nav-link text-white d-flex align-items-center gap-2"
            onClick={() => setOpen(false)}
          >
            <i className="fas fa-home"></i>
            {t("sidebar.dashboard")}
          </Link>
          <Link
            to="/profile"
            className="nav-link text-white d-flex align-items-center gap-2"
            onClick={() => setOpen(false)}
          >
            <i className="fas fa-user"></i>
            {t("sidebar.profile")}
          </Link>
          <Link
            to="/settings"
            className="nav-link text-white d-flex align-items-center gap-2"
            onClick={() => setOpen(false)}
          >
            <i className="fas fa-cog"></i>
            {t("sidebar.settings")}
          </Link>
          <Link
            to="/support"
            className="nav-link text-white d-flex align-items-center gap-2"
            onClick={() => setOpen(false)}
          >
            <i className="fas fa-life-ring"></i>
            {t("sidebar.support")}
          </Link>
          <Link
            to="/logout"
            className="nav-link text-white d-flex align-items-center gap-2"
            onClick={() => setOpen(false)}
          >
            <i className="fas fa-sign-out-alt"></i>
            {t("sidebar.logout")}
          </Link>
        </nav>
      </div>

      {/* Overlay */}
      {open && (
        <div
          className="position-fixed top-0 start-0 w-100 h-100"
          style={{ background: "rgba(0,0,0,0.4)", zIndex: 1040 }}
          onClick={toggleSidebar}
        />
      )}

      {/* Main content */}
      <div className="flex-grow-1" style={{ width: "100%" }}>
        <nav className="navbar navbar-light bg-light px-4 d-flex justify-content-between align-items-center">
          {/* Botón hamburguesa */}
          <button
            className="btn btn-outline-primary d-md-none"
            onClick={toggleSidebar}
          >
            ☰
          </button>

          {/* Dropdown de usuario */}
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

        <main className="p-4">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default HomeComponent;
