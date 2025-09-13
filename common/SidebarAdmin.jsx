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
  const { t } = useTranslation();
  const [openSection, setOpenSection] = React.useState(null);
  const { userData } = useSelector((state) => state.auth);

  // === Breakpoint < 992px (móvil + tablet) ===
  const [isSmallScreen, setIsSmallScreen] = React.useState(
    typeof window !== "undefined" ? window.innerWidth < 992 : true
  );

  React.useEffect(() => {
    const handleResize = () => setIsSmallScreen(window.innerWidth < 992);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Forzar "estado base" colapsado en pantallas pequeñas;
  // cuando el drawer móvil está abierto, consideramos expandido.
  const forcedCollapsed = isSmallScreen;
  const isCollapsed = forcedCollapsed ? !isMobileOpen : collapsed;

  // Asegura colapsado al entrar en small screen
  React.useEffect(() => {
    if (forcedCollapsed) {
      setCollapsed(true);
      // no cerramos openSection aquí: en móvil sí queremos submenús cuando el drawer está abierto
    }
  }, [forcedCollapsed, setCollapsed]);

  // Bloquea el scroll del body cuando se abre el drawer móvil
  React.useEffect(() => {
    if (isSmallScreen && isMobileOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isSmallScreen, isMobileOpen]);

  const toggleSidebar = () => {
    if (forcedCollapsed) {
      setIsMobileOpen(!isMobileOpen); // drawer en móvil/tablet
    } else {
      setCollapsed(!collapsed);
    }
  };

  const toggleSection = (section) =>
    setOpenSection((prev) => (prev === section ? null : section));

  const closeAll = () => setOpenSection(null);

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

  // Ancho visual: 80 colapsado, 240 expandido en desktop, 260 en móvil abierto
  const sidebarWidth = isSmallScreen
    ? (isMobileOpen ? "260px" : "80px")
    : (isCollapsed ? "80px" : "240px");

  // Mostrar submenús cuando NO está colapsado (en móvil: cuando drawer está abierto)
  const canShowSubmenus = !isCollapsed;

  return (
    <>
      {/* Botón hamburguesa visible en < lg */}
      <button
        className="btn btn-primary d-lg-none"
        style={{ position: "fixed", top: 10, left: 10, zIndex: 1100 }}
        onClick={toggleSidebar}
        aria-label="Toggle sidebar"
      >
        <FaBars />
      </button>

      {/* Overlay click-catcher en móvil */}
      {isSmallScreen && isMobileOpen && (
        <div
          onClick={() => { setIsMobileOpen(false); }}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.35)",
            zIndex: 999
          }}
        />
      )}

      <div
        className={`sidebar bg-primary text-white d-flex flex-column justify-content-between p-3
          ${isCollapsed ? "collapsed" : ""}
          ${isMobileOpen ? "mobile-open d-flex" : (isSmallScreen ? "d-none" : "d-flex")}`}
        style={{
          width: sidebarWidth,
          height: "100vh",
          position: "fixed",
          left: 0,
          top: 0,
          bottom: 0,
          transition: "width 0.25s ease",
          zIndex: 1000,
          boxShadow: isSmallScreen && isMobileOpen ? "4px 0 20px rgba(0,0,0,0.25)" : "none",
        }}
      >
        <div className="d-flex flex-column gap-3 mt-4">
          {/* Botón colapsar/expandir solo escritorio */}
          {!isSmallScreen && (
            <button
              className="btn btn-outline-light align-self-end d-none d-lg-block"
              onClick={toggleSidebar}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              {collapsed ? <FaBars /> : <FaAngleLeft />}
            </button>
          )}

          {/* Logo grande arriba cuando expandido (desktop o móvil abierto) */}
          {canShowSubmenus && (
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
            onClick={() => {
              if (isSmallScreen) setIsMobileOpen(false);
              closeAll();
            }}
          >
            <FaHome />
            {!isCollapsed && <span>{t("sidebar.home")}</span>}
          </Link>

          {/* Secciones */}
          {Object.entries(sections).map(([key, section]) => (
            <div key={key} className="sidebar-item" data-key={key}>
              <div
                className={`nav-link text-white bg-primary d-flex align-items-center ${isCollapsed ? "justify-content-center" : "justify-content-between"}`}
                style={{ cursor: "pointer" }}
                onClick={() => toggleSection(key)}
                aria-expanded={canShowSubmenus && openSection === key}
                aria-controls={`submenu-${key}`}
              >
                <div className={`d-flex align-items-center ${isCollapsed ? "" : "gap-2"}`}>
                  {section.icon}
                  {!isCollapsed && <span>{section.label}</span>}
                </div>
                {!isCollapsed && <FaAngleRight />}
              </div>

              {/* Submenú:
                  - Desktop expandido: flyout a la derecha (absolute)
                  - Móvil/tablet (drawer abierto): como bloque debajo (static) */}
              {canShowSubmenus && openSection === key && (
                <div
                  id={`submenu-${key}`}
                  className={`submenu ${isSmallScreen ? "mobile" : "desktop"} bg-primary`}
                >
                  {section.links.map(({ to, label }) => (
                    <Link
                      key={to}
                      to={to}
                      onClick={() => {
                        if (isSmallScreen) setIsMobileOpen(false);
                        closeAll();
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
            className={`nav-link text-white d-flex align-items-center ${isCollapsed ? "justify-content-center" : "gap-2"}`}
            onClick={() => {
              if (isSmallScreen) setIsMobileOpen(false);
              closeAll();
            }}
          >
            <FaChartBar />
            {!isCollapsed && <span>{t("sidebar.reports")}</span>}
          </Link>

          <Link
            to="/profile"
            className={`nav-link text-white d-flex align-items-center ${isCollapsed ? "justify-content-center" : "gap-2"}`}
            onClick={() => {
              if (isSmallScreen) setIsMobileOpen(false);
              closeAll();
            }}
          >
            <FaCog />
            {!isCollapsed && <span>{t("sidebar.settings")}</span>}
          </Link>
        </div>

        {/* Mini logo inferior SIEMPRE visible (colapsado o no) */}
        <div className="sidebar-logo-wrapper">
          <img
            src={defaultLogo}
            alt="Azoopta"
            className={`azoopta-logo ${isCollapsed ? "mini" : ""}`}
          />
        </div>

        <style jsx="true">{`
          .sidebar-item { position: relative; }

          /* Submenú escritorio (flyout) */
          .submenu.desktop {
            position: absolute;
            top: 0;
            left: 100%;
            background-color: #1f1f1f;
            padding: 0.5rem 1rem;
            border-radius: 4px;
            display: flex;
            flex-direction: column;
            white-space: nowrap;
            z-index: 1001;
            min-width: 180px;
            margin-left: 0.5rem;
          }

          /* Submenú móvil/tablet (bloque debajo) */
          .submenu.mobile {
            position: static;
            padding: 0.25rem 0 0.25rem 0.75rem;
            margin-top: 0.25rem;
            border-left: 2px solid rgba(255,255,255,0.25);
            display: flex;
            flex-direction: column;
            gap: 0.25rem;
          }

          .submenu a {
            color: white;
            text-decoration: none;
            padding: 0.25rem 0;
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
            height: 40px;
            transition: all 0.2s ease;
            opacity: 0.95;
          }
          .azoopta-logo.mini {
            height: 32px;
            opacity: 0.9;
          }

          /* Drawer móvil siempre visible cuando abierto */
          @media (max-width: 991.98px) {
            .sidebar.mobile-open {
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