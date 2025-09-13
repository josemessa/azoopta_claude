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

const Sidebar = ({ collapsed, setCollapsed, isMobileOpen, setIsMobileOpen }) => {
  const sidebarRef = React.useRef(null);
  const { t } = useTranslation();
  const [openSection, setOpenSection] = React.useState(null);
  const { userData } = useSelector((state) => state.auth);

  // === Breakpoint: "no ordenador" < 992px ===
  const [isSmallScreen, setIsSmallScreen] = React.useState(
    typeof window !== "undefined" ? window.innerWidth < 992 : true
  );

  React.useEffect(() => {
    const handleResize = () => setIsSmallScreen(window.innerWidth < 992);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Forzar collapsed en pantallas pequeñas
  const forcedCollapsed = isSmallScreen;

  // Asegurar que si pasamos a pantalla pequeña, el sidebar quede collapsed
  React.useEffect(() => {
    if (forcedCollapsed) setCollapsed(true);
  }, [forcedCollapsed, setCollapsed]);

  const toggleSidebar = () => {
    if (forcedCollapsed) {
      setIsMobileOpen(!isMobileOpen);
    } else {
      setCollapsed(!collapsed);
    }
  };

  const toggleSection = (section) =>
    setOpenSection((prev) => (prev === section ? null : section));
  const closeSection = () => setOpenSection(null);

  // Datos de secciones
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

  const isCollapsed = forcedCollapsed || collapsed;
  const sidebarWidth = isCollapsed ? "80px" : "240px";

  return (
    <>
      {/* Botón hamburguesa solo visible en < md */}
      <button
        className="btn btn-primary d-lg-none"
        style={{ position: "fixed", top: 10, left: 10, zIndex: 1100 }}
        onClick={toggleSidebar}
        aria-label="Toggle sidebar"
      >
        <FaBars />
      </button>

      <div
        ref={sidebarRef}
        className={`sidebar bg-primary text-white d-flex flex-column justify-content-between p-3
          ${isCollapsed ? "collapsed" : ""}
          ${isMobileOpen ? "mobile-open d-flex" : "d-none d-lg-flex"}`}
        style={{
          width: sidebarWidth,
          height: "100vh",
          position: forcedCollapsed ? "fixed" : "relative",
          left: 0,
          top: 0,
          bottom: 0,
          transition: "width 0.3s",
          zIndex: forcedCollapsed ? 1000 : "auto",
          boxShadow: forcedCollapsed && isMobileOpen ? "0 0 0 9999px rgba(0,0,0,0.3)" : "none",
        }}
      >
        <div className="d-flex flex-column gap-3 mt-5">
          {/* Botón colapsar/expandir solo en escritorio */}
          {!forcedCollapsed && (
            <button
              className="btn btn-outline-light align-self-end d-none d-lg-block"
              onClick={toggleSidebar}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              {collapsed ? <FaBars /> : <FaAngleLeft />}
            </button>
          )}

          {/* Logo entidad (solo cuando no está colapsado) */}
          {!isCollapsed && (
            <div className="d-flex justify-content-center align-items-center mt-3">
              <img
                src={logoUrl}
                alt="Entidad Logo"
                style={{ height: "120px", objectFit: "contain", maxWidth: "100%" }}
              />
            </div>
          )}

          {/* Home */}
          <Link
            to="/dashboard"
            className={`nav-link text-white d-flex align-items-center ${
              isCollapsed ? "justify-content-center" : "gap-2"
            }`}
            onClick={() => {
              setIsMobileOpen(false);
              closeSection();
            }}
          >
            <FaHome />
            {!isCollapsed && <span>{t("sidebar.home")}</span>}
          </Link>

          {/* Secciones con submenú */}
          {Object.entries(sections).map(([key, section]) => (
            <div key={key} className="sidebar-item" data-key={key}>
              <div
                className={`nav-link text-white bg-primary d-flex align-items-center ${
                  isCollapsed ? "justify-content-center" : "justify-content-between"
                }`}
                style={{ cursor: "pointer" }}
                onClick={() => toggleSection(key)}
              >
                <div className={`d-flex align-items-center ${isCollapsed ? "" : "gap-2"}`}>
                  {section.icon}
                  {!isCollapsed && <span>{section.label}</span>}
                </div>
                {!isCollapsed && <FaAngleRight />}
              </div>

              {/* Submenú (solo visible si no está colapsado) */}
              {!isCollapsed && openSection === key && (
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

          {/* Otras opciones */}
          <Link
            to="/comingsoon"
            className={`nav-link text-white d-flex align-items-center ${
              isCollapsed ? "justify-content-center" : "gap-2"
            }`}
            onClick={() => {
              setIsMobileOpen(false);
              closeSection();
            }}
          >
            <FaChartBar />
            {!isCollapsed && <span>{t("sidebar.reports")}</span>}
          </Link>

          <Link
            to="/profile"
            className={`nav-link text-white d-flex align-items-center ${
              isCollapsed ? "justify-content-center" : "gap-2"
            }`}
            onClick={() => {
              setIsMobileOpen(false);
              closeSection();
            }}
          >
            <FaCog />
            {!isCollapsed && <span>{t("sidebar.settings")}</span>}
          </Link>
        </div>

        {/* Logo inferior (oculto en collapsed) */}
        {!isCollapsed && (
          <a href="/" onClick={closeSection}>
            <div className="sidebar-logo-wrapper">
              <img
                src={defaultLogo}
                alt="Azoopta"
                className="azoopta-logo"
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

          /* Móvil/Tablet: cuando está abierto, que se vea encima */
          @media (max-width: 991.98px) {
            .sidebar.mobile-open {
              display: flex !important;
              width: 80px !important;
              background-color: #1f1f1f;
            }
            /* opcional: bloquear scroll del body cuando el sidebar móvil está abierto */
            body:has(.sidebar.mobile-open) {
              overflow: hidden;
            }
          }
        `}</style>
      </div>
    </>
  );
};

export default Sidebar;