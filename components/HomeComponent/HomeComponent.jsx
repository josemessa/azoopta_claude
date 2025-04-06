import React, { useState } from "react";
import { Link, Outlet } from "react-router-dom";
import { useTranslation } from "react-i18next";
import "./HomeComponent.css";

const HomeComponent = () => {
  const { t } = useTranslation();
  const [collapsed, setCollapsed] = useState(false);

  const toggleSidebar = () => {
    setCollapsed(!collapsed);
  };

  return (
    <div className="d-flex" id="home-wrapper">
      {/* Sidebar */}
      <div
        className={`bg-dark text-white p-3 vh-100 sidebar ${
          collapsed ? "collapsed" : ""
        }`}
      >
        <h4 className="text-center">{collapsed ? "☰" : t("sidebar.title")}</h4>
        <nav className="nav flex-column">
  <Link to="/dashboard" className="nav-link text-white d-flex align-items-center gap-2">
    <i className="fas fa-home"></i>
    {!collapsed && t("sidebar.dashboard")}
  </Link>
  <Link to="/profile" className="nav-link text-white d-flex align-items-center gap-2">
    <i className="fas fa-user"></i>
    {!collapsed && t("sidebar.profile")}
  </Link>
  <Link to="/settings" className="nav-link text-white d-flex align-items-center gap-2">
    <i className="fas fa-cog"></i>
    {!collapsed && t("sidebar.settings")}
  </Link>
  <Link to="/support" className="nav-link text-white d-flex align-items-center gap-2">
    <i className="fas fa-life-ring"></i>
    {!collapsed && t("sidebar.support")}
  </Link>
  <Link to="/logout" className="nav-link text-white d-flex align-items-center gap-2">
    <i className="fas fa-sign-out-alt"></i>
    {!collapsed && t("sidebar.logout")}
  </Link>
</nav>

      </div>

      {/* Main content */}
      <div
        className="flex-grow-1"
        style={{ marginLeft: collapsed ? "80px" : "250px", transition: "margin-left 0.3s" }}
      >
        <nav className="navbar navbar-light bg-light px-4">
          <button className="btn btn-outline-secondary me-2" onClick={toggleSidebar}>
            ☰
          </button>
          <span className="navbar-brand mb-0 h5">{t("navbar.welcome")}</span>
        </nav>

        <main className="p-4">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default HomeComponent;
