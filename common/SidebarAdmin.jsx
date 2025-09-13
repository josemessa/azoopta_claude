import React from "react";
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
import { useSelector } from "react-redux";
import defaultLogo from "../src/assets/azoopta-white.png";
const API = import.meta.env.VITE_API_URL;

const Sidebar = ({ collapsed, setCollapsed, isMobileOpen, setIsMobileOpen }) => {
  const sidebarRef = React.useRef(null);

  const toggleSidebar = () => {
    if (window.innerWidth < 1024) {
      setIsMobileOpen(!isMobileOpen);
    } else {
      setCollapsed(!collapsed);
    }
  };

  const { t } = useTranslation();
  const [openSection, setOpenSection] = React.useState(null);
  const { userData } = useSelector((state) => state.auth);

  const toggleSection = (section) =>
    setOpenSection((prev) => (prev === section ? null : section));
  const closeSection = () => setOpenSection(null);

  const isMobile = window.innerWidth < 768;
  const forcedCollapsed = isMobile;

  // Cierra submenús al hacer clic fuera de la barra lateral
  React.useEffect(() => {
    const handleClickOutside = (e) => {
      if (!openSection) return;
      if (sidebarRef.current && !sidebarRef.current.contains(e.target)) {
        setOpenSection(null);
        // Opcional: en móvil, también puedes cerrar la barra:
        // if (isMobile) setIsMobileOpen(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === "Escape") {
        setOpenSection(null);
        // if (isMobile) setIsMobileOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, [openSection /*, isMobile, setIsMobileOpen */]);

  const sections = {
    animales: {
      icon: <FaPaw />,
      label: t("sidebar.animals.title"),
      links: [
        { to: "/animals/myanimals", label: t("sidebar.animals.myanimals") },
        { to: "/animals/new-animal", label: t("sidebar.animals.newAnimal") },
      ],
    },
    adopciones: {
      icon: <FaFileAlt />,
      label: t("sidebar.adoptions.title"),
      links: [
        { to: "/adopciones/solicitudes", label: t("sidebar.adoptions.requests") },
        // { to: "/adopciones/seguimiento", label: t("sidebar.adoptions.tracking") },
      ],
    },
  };

  const logoUrl = userData?.logo ? `${API}${userData.logo}` : defaultLogo;

  return (
    <>
      <button
        className="btn btn-primary d-md-none"
        style={{ position: "fixed", top: 10, left: 10, zIndex: 1100 }}
        onClick={toggleSidebar}
      >
        <FaBars />
      </button>

      <div
        ref={sidebarRef}
        className={`sidebar bg-primary text-white d-flex flex-column justify-content-between p-3
          ${forcedCollapsed ? "collapsed" : (collapsed ? "collapsed" : "")} 
          ${isMobileOpen ? "mobile-open d-flex" : "d-none d-md-flex"}`}
        style={{
          width: "80px",
          height: "100vh",
          position: isMobile ? "fixed" : "relative",
          left: 0,
          top: 0,
          bottom: 0,
          transition: "width 0.3s",
          zIndex: isMobile ? 1000 : "auto",
        }}
      >
        <div className="d-flex flex-column gap-3 mt-5">
          {!isMobile && (
            <button className="btn btn-outline-light align-self-end d-md-block" onClick={toggleSidebar}>
              {collapsed ? <FaBars /> : <FaAngleLeft />}
            </button>
          )}

          {!forcedCollapsed && !collapsed && (
            <div className="d-flex justify-content-center align-items-center mt-3">
              <img
                src={logoUrl}
                alt="Entidad Logo"
                style={{ height: "120px", objectFit: "contain", maxWidth: "100%" }}
              />
            </div>
          )}

          <Link
            to="/dashboard"
            className={`nav-link text-white d-flex align-items-center ${
              collapsed ? "justify-content-center" : "gap-2"
            }`}
            onClick={() => {
              setIsMobileOpen(false);
              closeSection();
            }}
          >
            <FaHome />
            {!forcedCollapsed && !collapsed && <span>{t("sidebar.home")}</span>}
          </Link>

          {Object.entries(sections).map(([key, section]) => (
            <div key={key} className="sidebar-item" data-key={key}>
              <div
                className={`nav-link text-white bg-primary d-flex align-items-center ${
                  collapsed ? "justify-content-center" : "justify-content-between"
                }`}
                style={{ cursor: "pointer" }}
                onClick={() => toggleSection(key)}
              >
                <div className={`d-flex align-items-center ${collapsed ? "" : "gap-2"}`}>
                  {section.icon}
                  {!forcedCollapsed && !collapsed && <span>{section.label}</span>}
                </div>
                {!forcedCollapsed && !collapsed && <FaAngleRight />}
              </div>

              {openSection === key && (
                <div className="submenu bg-primary">
                  {section.links.map(({ to, label }) => (
                    <Link
                      key={to}
                      to={to}
                      onClick={() => {
                        setIsMobileOpen(false);
                        closeSection();
                      }}
                    >
                      {label}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          ))}

          <Link
            to="/comingsoon"
            className={`nav-link text-white d-flex align-items-center ${
              collapsed ? "justify-content-center" : "gap-2"
            }`}
            onClick={() => {
              setIsMobileOpen(false);
              closeSection();
            }}
          >
            <FaChartBar />
            {!forcedCollapsed && !collapsed && <span>{t("sidebar.reports")}</span>}
          </Link>

          <Link
            to="/profile"
            className={`nav-link text-white d-flex align-items-center ${
              collapsed ? "justify-content-center" : "gap-2"
            }`}
            onClick={() => {
              setIsMobileOpen(false);
              closeSection();
            }}
          >
            <FaCog />
            {!forcedCollapsed && !collapsed && <span>{t("sidebar.settings")}</span>}
          </Link>
        </div>

        {!forcedCollapsed && (
          <a href="/" onClick={closeSection}>
            <div className="sidebar-logo-wrapper">
              <img
                src={defaultLogo}
                alt="Azoopta"
                className={`azoopta-logo ${collapsed ? "vertical" : ""}`}
              />
            </div>
          </a>
        )}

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
            margin-left: 0.5rem;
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
            margin-bottom: 12rem;
          }

          @media (max-width: 768px) {
            .sidebar.mobile-open {
              display: flex !important;
              width: 80px !important;
              background-color: #1f1f1f;
            }
          }
        `}</style>
      </div>
    </>
  );
};

export default Sidebar;
