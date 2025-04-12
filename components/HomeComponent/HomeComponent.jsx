import React, { useState } from "react";
import { Link, Outlet } from "react-router-dom";
import { useTranslation } from "react-i18next";
import "./HomeComponent.css";
import { useSelector } from "react-redux";


const HomeComponent = () => {
  const { t } = useTranslation();
  const [collapsed, setCollapsed] = useState(false);

  const { entityData } = useSelector((state) => state.auth);

  console.log( entityData)

  const toggleSidebar = () => {
    setCollapsed(!collapsed);
  };

  return (
    <div className="d-flex" id="home-wrapper">
      {/* Sidebar */}
      <div
        className={`bg-primary text-white p-3 vh-100 sidebar ${
          collapsed ? "collapsed" : ""
        }`}
      > 
      <div className="d-flex align-items-center justify-content-end">
        <button className="btn btn-outline-light me-2 " onClick={toggleSidebar}>
          ☰
        </button>       
      </div>
        <h4 className="text-center">{collapsed ? " " : t("sidebar.title")}</h4>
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
       <nav className="navbar navbar-light bg-light px-4 d-flex justify-content-end align-items-center">       

        {/* Dropdown de usuario */}
        <div className="dropdown">
          <button
            className="btn btn-outline-primary dropdown-toggle"
            type="button"
            id="userDropdown"
            data-bs-toggle="dropdown"
            aria-expanded="false"
          >
            {entityData?.name || "Usuario"}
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
          <li><hr className="dropdown-divider" /></li>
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
