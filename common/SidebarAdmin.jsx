import React from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  FaPaw,
  FaFileAlt,
  FaHome,
  FaCog,
  FaChartBar,
  FaAngleRight,
  FaBars,
  FaAngleLeft,
} from "react-icons/fa";
import { useSelector } from "react-redux";
import defaultLogo from "../src/assets/azoopta-white.png";
const API = import.meta.env.VITE_API_URL;

const Sidebar = ({ collapsed, setCollapsed /* isMobileOpen, setIsMobileOpen no se usan ya */ }) => {
  const sidebarRef = React.useRef(null);
  const { t } = useTranslation();
  const [openSection, setOpenSection] = React.useState(null);
  const { userData } = useSelector((state) => state.auth);

  // === Breakpoint < 992px (móvil + tablet) ===
  const [isSmallScreen, setIsSmallScreen] = React.useState(
    typeof window !== "undefined" ? window.innerWidth < 992 : true
  );

  // Recalcula en resize
  React.useEffect(() => {
    const handleResize = () => setIsSmallScreen(window.innerWidth < 992);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // En pantallas pequeñas: forzar SIEMPRE colapsado (iconos)
  const forcedCollapsed = isSmallScreen;
  const isCollapsed = forcedCollapsed ? true : collapsed;

  // Si entramos en small, cerramos submenús
  React.useEffect(() => {
    if (forcedCollapsed) setOpenSection(null);
  }, [forcedCollapsed]);

  // Cerrar submenús al hacer clic fuera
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

  // Toggle colapso solo en escritorio
  const toggleSidebar = () => {
    if (!isSmallScreen) setCollapsed(!collapsed);
  };

  const toggleSection = (section) =>
    setOpenSection((prev) => (prev === section ? null : section));

  const closeAll = () => setOpenSection(null);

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

  const sidebarWidth = isCollapsed ? "80px" : "240px";

  return (
    <>
      {/* Botón hamburguesa solo en escritorio (para colapsar/expandir) */}
      <button
        className="btn btn-primary d-none d-lg-inline-flex"
        style={{ position: "fixed", top: 10, left: 10, zIndex: 1100 }}
        onClick={toggleSidebar}
        aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
      >
        {collapsed ? <FaBars /> : <FaAngleLeft />}
      </button>

      <div
        ref={sidebarRef}
        className={`sidebar bg-primary text-white d-flex flex-column justify-content-between p-3`}
        style={{
          width: sidebarWidth,
          height: "100vh",
          position: "fixed",
          left: 0,
          top: 0,
          bottom: 0,
          transition: "width 0.25s ease",
          zIndex: 1000,
          // En móvil/tablet: siempre colapsado/visible (80px)
          width: isSmallScreen ? "80px" : sidebarWidth,
          boxShadow: "2px 0 12px rgba(0,0,0,0.15)",
        }}
      >
        <div className="d-flex flex-column gap-3 mt-4">
          {/* Logo grande solo cuando NO está colapsado (escritorio expandido) */}
          {!isSmallScreen && !isCollapsed && (
            <div className="d-flex justify-content-center align-items-center mt-2">
              <img
                src={logoUrl}
                alt="Entidad Logo"
                style={{ height: "110px", objectFit: "contain", maxWidth: "100%" }}
              />
            </div>
          )}

          {/* Home */}
          <Link
            to="/dashboard"
            className={`nav-link text-white d-flex align-items-center ${isCollapsed ? "justify-content-center" : "gap-2"}`}
            onClick={closeAll}
          >
            <FaHome />
            {!isCollapsed && <span>{t("sidebar.home")}</span>}
          </Link>

          {/* Secciones (en small/touch: flyout al tocar) */}
          {Object.entries(sections).map(([key, section]) => (
            <div key={key} className="sidebar-item" data-key={key} style={{ position: "relative" }}>
              <div
                className={`nav-link text-white bg-primary d-flex align-items-center ${isCollapsed ? "justify-content-center" : "justify-content-between"}`}
                style={{ cursor: "pointer" }}
                onClick={() => toggleSection(key)}
                aria-expanded={openSection === key}
                aria-controls={`submenu-${key}`}
              >
                <div className={`d-flex align-items-center ${isCollapsed ? "" : "gap-2"}`}>
                  {section.icon}
                  {!isCollapsed && <span>{section.label}</span>}
                </div>
                {!isCollapsed && <FaAngleRight />}
              </div>

              {/* Submenú:
                  - Escritorio expandido: flyout a la derecha (absolute dentro)
                  - Móvil/tablet (siempre colapsado): flyout a la derecha también */}
              {openSection === key && (
                <div
                  id={`submenu-${key}`}
                  className={`submenu ${isSmallScreen ? "mobile" : "desktop"} bg-primary`}
                >
                  {section.links.map(({ to, label }) => (
                    <Link
                      key={to}
                      to={to}
                      onClick={closeAll}
                    >
                      {label}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          ))}

          {/* Otras opciones */}
          <Link
            to="/comingsoon"
            className={`nav-link text-white d-flex align-items-center ${isCollapsed ? "justify-content-center" : "gap-2"}`}
            onClick={closeAll}
          >
            <FaChartBar />
            {!isCollapsed && <span>{t("sidebar.reports")}</span>}
          </Link>

          <Link
            to="/profile"
            className={`nav-link text-white d-flex align-items-center ${isCollapsed ? "justify-content-center" : "gap-2"}`}
            onClick={closeAll}
          >
            <FaCog />
            {!isCollapsed && <span>{t("sidebar.settings")}</span>}
          </Link>
        </div>

        {/* Mini logo inferior SIEMPRE visible */}
        <div className="sidebar-logo-wrapper">
          <img
            src={defaultLogo}
            alt="Azoopta"
            className="azoopta-logo"
          />
        </div>

        <style jsx="true">{`
          .submenu {
            background-color: #1f1f1f;
            border-radius: 6px;
            display: flex;
            flex-direction: column;
            white-space: nowrap;
            z-index: 1001;
            min-width: 190px;
          }
          /* Flyout en escritorio expandido: al lado del item */
          .submenu.desktop {
            position: absolute;
            top: 0;
            left: 100%;
            padding: 0.5rem 1rem;
            margin-left: 0.5rem;
          }
          /* Flyout en móvil/tablet: al lado del sidebar fijo */
          .submenu.mobile {
            position: absolute;
            top: 0;
            left: calc(100% + 8px);
            padding: 0.5rem 0.75rem;
          }
          .submenu a {
            color: white;
            text-decoration: none;
            padding: 0.4rem 0;
            font-size: 0.95rem;
          }
          .submenu a:hover { text-decoration: underline; }

          .sidebar-logo-wrapper {
            display: flex;
            justify-content: center;
            align-items: center;
            margin-top: auto;
            padding: 12px 0 6px;
          }
          .azoopta-logo {
            height: 32px;
            opacity: 0.95;
            transition: opacity 0.2s ease;
          }

          /* Asegurar que en <992px el sidebar siempre sea de 80px y visible */
          @media (max-width: 991.98px) {
            .sidebar {
              width: 80px !important;
              display: flex !important;
              background-color: #1f1f1f;
            }
          }
        `}</style>
      </div>
    </>
  );
};

export default Sidebar;