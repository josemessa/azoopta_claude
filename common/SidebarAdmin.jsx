import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  FaPaw,
  FaCalendarAlt,
  FaUsers,
  FaHome,
  FaCog,
  FaChartBar,
  FaFileAlt,
  FaAngleRight,
  FaBars,
  FaAngleLeft,
} from "react-icons/fa";
import Logo from "../src/assets/azoopta-white.png";


const Sidebar = ({ collapsed, setCollapsed }) => {
    const toggleSidebar = () => setCollapsed(!collapsed);
  const { t } = useTranslation();
  const [openSection, setOpenSection] = useState(null);
  const toggleSection = (section) => setOpenSection(section);
  const closeSection = () => setOpenSection(null);

  const sections = {
    animales: {
      icon: <FaPaw />,
      label: t("sidebar.animals.title"),
      links: [
        { to: "/animals/available", label: t("sidebar.animals.available") },
        { to: "/animals/adopted", label: t("sidebar.animals.adopted") },
        { to: "/animals/types", label: t("sidebar.animals.types") },
      ],
    },
    agenda: {
      icon: <FaCalendarAlt />,
      label: t("sidebar.vetAgenda.title"),
      links: [
        { to: "/agenda/citas", label: t("sidebar.vetAgenda.appointments") },
        { to: "/agenda/vacunas", label: t("sidebar.vetAgenda.vaccines") },
        { to: "/agenda/historial", label: t("sidebar.vetAgenda.history") },
      ],
    },
    voluntariado: {
      icon: <FaUsers />,
      label: t("sidebar.volunteers.title"),
      links: [
        { to: "/voluntarios", label: t("sidebar.volunteers.manage") },
        { to: "/voluntarios/turnos", label: t("sidebar.volunteers.shifts") },
      ],
    },
    adopciones: {
      icon: <FaFileAlt />,
      label: t("sidebar.adoptions.title"),
      links: [
        { to: "/adopciones/solicitudes", label: t("sidebar.adoptions.requests") },
        { to: "/adopciones/seguimiento", label: t("sidebar.adoptions.tracking") },
      ],
    },
  };

  return (
    <div
      className={`sidebar bg-dark text-white d-flex flex-column justify-content-between p-3 ${collapsed ? "collapsed" : ""}`}
      style={{
        width: collapsed ? "80px" : "280px",
        height: "100vh",
        position: "fixed",
        left: 0,
        top: 0,
        bottom: 0,
        transition: "width 0.3s",
        zIndex: 1000,
      }}
    >
      {/* Contenido superior */}
      <div className="d-flex flex-column gap-3">
        <button className="btn btn-outline-light align-self-end" onClick={toggleSidebar}>
          {collapsed ? <FaBars /> : <FaAngleLeft />}
        </button>

        {!collapsed && <h4 className="mt-2">🐾 {t("sidebar.title")}</h4>}

        <Link
          to="/main"
          className={`nav-link text-white d-flex align-items-center ${collapsed ? "justify-content-center" : "gap-2"}`}
        >
          <FaHome />
          {!collapsed && <span>{t("sidebar.home")}</span>}
        </Link>

        {Object.entries(sections).map(([key, section]) => (
          <div
            key={key}
            className="sidebar-item position-relative"
            onMouseEnter={() => toggleSection(key)}
            onMouseLeave={closeSection}
          >
            <div
              className={`nav-link text-white bg-dark d-flex align-items-center ${
                collapsed ? "justify-content-center" : "justify-content-between"
              }`}
              style={{ cursor: "pointer" }}
            >
              <div className={`d-flex align-items-center ${collapsed ? "" : "gap-2"}`}>
                {section.icon}
                {!collapsed && <span>{section.label}</span>}
              </div>
              {!collapsed && <FaAngleRight />}
            </div>

            {openSection === key && (
              <div className="submenu bg-dark">
                {section.links.map(({ to, label }) => (
                  <Link key={to} to={to}>
                    {label}
                  </Link>
                ))}
              </div>
            )}
          </div>
        ))}

        <Link
          to="/informes"
          className={`nav-link text-white d-flex align-items-center ${collapsed ? "justify-content-center" : "gap-2"}`}
        >
          <FaChartBar />
          {!collapsed && <span>{t("sidebar.reports")}</span>}
        </Link>

        <Link
          to="/ajustes"
          className={`nav-link text-white d-flex align-items-center ${collapsed ? "justify-content-center" : "gap-2"}`}
        >
          <FaCog />
          {!collapsed && <span>{t("sidebar.settings")}</span>}
        </Link>
      </div>

      {/* Logo final adaptado */}
        <div className="sidebar-logo-wrapper">
            <img
                src={Logo}
                alt="Azoopta"
                className={`azoopta-logo ${collapsed ? "vertical" : ""}`}
            />
        </div>

      {/* Estilos internos */}
      <style jsx="true">{`
        .sidebar-item {
          position: relative;
        }

        .submenu {
          position: absolute;
          top: 0;
          left: 100%;
          background-color: #1f1f1f;
          padding: 0.5rem 1rem;
          border-radius: 4px;
          display: flex;
          flex-direction: column;
          white-space: nowrap;
          z-index: 999;
          min-width: 180px;
        }

        .submenu a {
          color: white;
          padding: 0.25rem 0;
          text-decoration: none;
        }

        .submenu a:hover {
          text-decoration: underline;
        }
        .sidebar-logo-wrapper {
        display: flex;
        justify-content: center;
        align-items: center;
        height: 80px;
        margin-top: auto;
        margin-bottom: 10px;
        }

        .azoopta-logo {
        height: 40px;
        transition: all 0.3s ease;
        }

        .azoopta-logo.vertical {
        transform: rotate(-90deg);
        transform-origin: center;
        height: 60px;
        margin-bottom: 3rem
        }

      `}</style>
    </div>
  );
};

export default Sidebar;
