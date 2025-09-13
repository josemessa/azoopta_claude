import React from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  FaPaw,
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
<<<<<<< HEAD
    if (window.innerWidth < 1024) {
      // Tablet y móvil
=======
    if (window.innerWidth < 480) {
>>>>>>> 905cf2a59f5fbcde5a5abbb91d4ad413f5812c16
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

  const isTabletOrMobile = window.innerWidth < 1024; // <-- Ahora incluye tablet
  const forcedCollapsed = isTabletOrMobile;

  React.useEffect(() => {
    const handleClickOutside = (e) => {
      if (!openSection) return;
      if (sidebarRef.current && !sidebarRef.current.contains(e.target)) {
        setOpenSection(null);
      }
    };
    const handleEsc = (e) => {
      if (e.key === "Escape") setOpenSection(null);
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, [openSection]);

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
      ],
    },
  };

  const logoUrl = userData?.logo ? `${API}${userData.logo}` : defaultLogo;

  return (
    <>
      <button
        className="btn btn-primary d-lg-none"
        style={{ position: "fixed", top: 10, left: 10, zIndex: 1100 }}
        onClick={toggleSidebar}
      >
        <FaBars />
      </button>

      <div
        ref={sidebarRef}
        className={`sidebar bg-primary text-white d-flex flex-column justify-content-between p-3
          ${forcedCollapsed ? "collapsed" : (collapsed ? "collapsed" : "")} 
          ${isMobileOpen ? "mobile-open d-flex" : "d-none d-lg-flex"}`}
        style={{
          width: "80px",
          height: "100vh",
          position: isTabletOrMobile ? "fixed" : "relative",
          left: 0,
          top: 0,
          bottom: 0,
          transition: "width 0.3s",
          zIndex: isTabletOrMobile ? 1000 : "auto",
        }}
      >
        <div className="d-flex flex-column gap-3 mt-5">
          {!isTabletOrMobile && (
            <button className="btn btn-outline-light align-self-end d-md-block" onClick={toggleSidebar}>
              {collapsed ? <FaBars /> : <FaAngleLeft />}
            </button>
          )}

          {/* Logo entidad solo si no está colapsado */}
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

        {/* Logo Azoopta siempre visible */}
        <a href="/" onClick={closeSection}>
          <div className="sidebar-logo-wrapper">
            <img
              src={defaultLogo}
              alt="Azoopta"
              className={`azoopta-logo ${forcedCollapsed || collapsed ? "vertical" : ""}`}
            />
          </div>
        </a>

        <style jsx="true">{`
          .sidebar-item { position: relative; }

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

          .submenu a { color: white; padding: 0.25rem 0; text-decoration: none; }
          .submenu a:hover { text-decoration: underline; }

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
    height: 80px; /* más pequeño para que no ocupe toda la barra */
    margin: 0 auto;
        margin-bottom: 300px;
  }

  @media (max-width: 1024px) {
    .sidebar.mobile-open {
      display: flex !important;
      width: 80px !important;
      background-color: #1f1f1f;
    }
    .azoopta-logo.vertical {
      height: 80px; /* Mantener compacto también en tablet */
    }
  }
        `}</style>
      </div>
    </>
  );
};

export default Sidebar;