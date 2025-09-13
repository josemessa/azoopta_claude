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

  const { t } = useTranslation();
  const [openSection, setOpenSection] = React.useState(null);
  const { userData } = useSelector((state) => state.auth);

  // Breakpoints reactivos
  const getIsMobile = () => window.innerWidth < 768;
  const getIsTabletOrDesktop = () => window.innerWidth >= 768;

  const [isMobile, setIsMobile] = React.useState(getIsMobile());
  const [isTabletOrDesktop, setIsTabletOrDesktop] = React.useState(getIsTabletOrDesktop());

  React.useEffect(() => {
    const onResize = () => {
      setIsMobile(getIsMobile());
      setIsTabletOrDesktop(getIsTabletOrDesktop());
    };
    window.addEventListener("resize", onResize, { passive: true });
    return () => window.removeEventListener("resize", onResize);
  }, []);

  // Inicialización: en desktop plegado; en móvil cerrado
  React.useEffect(() => {
    if (getIsTabletOrDesktop()) setCollapsed(true);
    if (getIsMobile()) setIsMobileOpen(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Toggles
  const toggleSidebarDesktop = () => {
    if (isTabletOrDesktop) setCollapsed(!collapsed);
  };
  const toggleSidebarMobile = () => {
    if (isMobile) setIsMobileOpen(!isMobileOpen);
  };

  const toggleSection = (section) =>
    setOpenSection((prev) => (prev === section ? null : section));
  const closeSection = () => setOpenSection(null);

  React.useEffect(() => {
    const handleClickOutside = (e) => {
      if (!openSection) return;
      if (sidebarRef.current && !sidebarRef.current.contains(e.target)) {
        setOpenSection(null);
      }
    };
    const handleEsc = (e) => {
      if (e.key === "Escape") {
        setOpenSection(null);
        if (isMobile) setIsMobileOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, [openSection, isMobile, setIsMobileOpen]);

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
      links: [{ to: "/adopciones/solicitudes", label: t("sidebar.adoptions.requests") }],
    },
  };

  const logoUrl = userData?.logo ? `${API}${userData.logo}` : defaultLogo;

  // En móvil, cuando se abre, siempre "colapsado" (solo iconos)
  const shouldShowCollapsed = isMobile ? true : collapsed;
  const sidebarWidth = shouldShowCollapsed ? "80px" : "250px";

  // Reserva de ancho para que el contenido no quede detrás (tablet/desktop)
  React.useEffect(() => {
    const reserved = isMobile ? "0px" : sidebarWidth; // móvil no reserva, desktop sí
    document.documentElement.style.setProperty("--sb-w", reserved);
    return () => {
      document.documentElement.style.setProperty("--sb-w", "0px");
    };
  }, [isMobile, sidebarWidth]);

  return (
    <>
      {/* Empuja el contenido global según ancho del sidebar */}
      <style jsx="true">{`
        body { padding-left: var(--sb-w, 0); transition: padding-left 0.25s ease; }
      `}</style>

      {/* Botón hamburguesa SOLO móvil */}
      {isMobile && (
        <button
          className="btn btn-primary d-md-none"
          style={{ position: "fixed", top: 10, left: 10, zIndex: 1101 }}
          onClick={toggleSidebarMobile}
          aria-label="Abrir menú"
        >
          <FaBars />
        </button>
      )}

      {/* Botón colapsar SOLO tablet/desktop */}
      {isTabletOrDesktop && (
        <button
          className="btn btn-primary d-none d-md-block"
          style={{
            position: "fixed",
            top: 10,
            left: shouldShowCollapsed ? 90 : 260,
            zIndex: 1100,
            transition: "left 0.3s ease",
          }}
          onClick={toggleSidebarDesktop}
          aria-label="Colapsar/Expandir menú"
        >
          {collapsed ? <FaAngleRight /> : <FaAngleLeft />}
        </button>
      )}

      {/* Backdrop móvil */}
      {isMobile && isMobileOpen && (
        <div
          onClick={() => setIsMobileOpen(false)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.35)",
            zIndex: 1000,
          }}
        />
      )}

      <div
        ref={sidebarRef}
        className="sidebar bg-primary text-white d-flex flex-column justify-content-between p-3"
        style={{
          width: sidebarWidth,
          height: "100vh",
          position: "fixed",
          left: 0,
          top: 0,
          bottom: 0,
          transform: isMobile ? (isMobileOpen ? "translateX(0)" : "translateX(-100%)") : "none",
          transition: "transform 0.25s ease, width 0.25s ease",
          zIndex: 1001,
          // 👇 importante para que los submenús no se corten
          overflow: "visible",
          boxShadow: "2px 0 10px rgba(0,0,0,0.15)",
        }}
      >
        <div className="d-flex flex-column gap-3 mt-5">
          {/* Logo de ENTIDAD solo cuando NO está colapsado */}
          {!shouldShowCollapsed && (
            <div className="d-flex justify-content-center align-items-center mt-3 mb-4">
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
              shouldShowCollapsed ? "justify-content-center" : "gap-2"
            }`}
            style={{ padding: shouldShowCollapsed ? "12px 0" : "12px 16px", borderRadius: "8px" }}
            onClick={() => {
              if (isMobile) setIsMobileOpen(false);
              closeSection();
            }}
            title={t("sidebar.home")}
          >
            <FaHome size={20} />
            {!shouldShowCollapsed && <span>{t("sidebar.home")}</span>}
          </Link>

          {Object.entries(sections).map(([key, section]) => (
            <div key={key} className="sidebar-item" data-key={key}>
              <div
                className={`nav-link text-white bg-primary d-flex align-items-center ${
                  shouldShowCollapsed ? "justify-content-center" : "justify-content-between"
                }`}
                style={{ cursor: "pointer", padding: shouldShowCollapsed ? "12px 0" : "12px 16px", borderRadius: "8px" }}
                onClick={() => toggleSection(key)}
                title={section.label}
              >
                <div className={`d-flex align-items-center ${shouldShowCollapsed ? "" : "gap-2"}`}>
                  {React.cloneElement(section.icon, { size: 20 })}
                  {!shouldShowCollapsed && <span>{section.label}</span>}
                </div>
                {!shouldShowCollapsed && <FaAngleRight />}
              </div>

              {openSection === key && (
                <div
                  className={`submenu bg-dark ${
                    shouldShowCollapsed ? "submenu-collapsed" : "submenu-expanded"
                  }`}
                >
                  {section.links.map(({ to, label }) => (
                    <Link
                      key={to}
                      to={to}
                      className="submenu-link"
                      onClick={() => {
                        if (isMobile) setIsMobileOpen(false);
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
              shouldShowCollapsed ? "justify-content-center" : "gap-2"
            }`}
            style={{ padding: shouldShowCollapsed ? "12px 0" : "12px 16px", borderRadius: "8px" }}
            onClick={() => {
              if (isMobile) setIsMobileOpen(false);
              closeSection();
            }}
            title={t("sidebar.reports")}
          >
            <FaChartBar size={20} />
            {!shouldShowCollapsed && <span>{t("sidebar.reports")}</span>}
          </Link>

          <Link
            to="/profile"
            className={`nav-link text-white d-flex align-items-center ${
              shouldShowCollapsed ? "justify-content-center" : "gap-2"
            }`}
            style={{ padding: shouldShowCollapsed ? "12px 0" : "12px 16px", borderRadius: "8px" }}
            onClick={() => {
              if (isMobile) setIsMobileOpen(false);
              closeSection();
            }}
            title={t("sidebar.settings")}
          >
            <FaCog size={20} />
            {!shouldShowCollapsed && <span>{t("sidebar.settings")}</span>}
          </Link>
        </div>

        {/* Logo Azoopta SIEMPRE visible; en móvil aparece girado */}
        <a href="/" onClick={closeSection}>
          <div className="sidebar-logo-wrapper">
            <img
              src={defaultLogo}
              alt="Azoopta"
              className={`azoopta-logo ${shouldShowCollapsed ? "vertical" : ""}`}
            />
          </div>
        </a>

        <style jsx="true">{`
          .sidebar-item { position: relative; }

          .nav-link:hover {
            background-color: rgba(255,255,255,0.1) !important;
            transform: translateX(2px);
          }

          .submenu {
            position: absolute;
            top: 0;
            background-color: #343a40;
            padding: 0.75rem;
            border-radius: 8px;
            display: flex;
            flex-direction: column;
            white-space: nowrap;
            z-index: 1205;       /* por encima del sidebar y backdrop */
            min-width: 200px;
            max-height: 70vh;    /* scroll en menús largos */
            overflow: auto;
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
            border: 1px solid rgba(255,255,255,0.1);
            pointer-events: auto;
          }

          .submenu-collapsed { left: calc(100% + 10px); }
          .submenu-expanded { left: 0; top: 100%; margin-top: 8px; margin-left: 16px; }

          .submenu-link {
            color: white;
            padding: 8px 12px;
            text-decoration: none;
            border-radius: 4px;
            transition: transform 0.2s ease, background-color 0.2s ease;
            margin: 2px 0;
          }
          .submenu-link:hover { background-color: rgba(255,255,255,0.1); transform: translateX(4px); }

          .sidebar-logo-wrapper {
            display: flex;
            justify-content: center;
            align-items: center;
            height: 80px;
            margin-top: auto;
            margin-bottom: 100px;
          }
          .azoopta-logo { height: 40px; transition: transform 0.25s ease, filter 0.25s ease; filter: brightness(0.9); }
          .azoopta-logo:hover { filter: brightness(1); }
          .azoopta-logo.vertical { transform: rotate(-90deg); transform-origin: center; height: 60px; margin: 0 auto; }

          @media (max-width: 767px) {
            .submenu-collapsed { left: calc(100% + 6px); }
          }
        `}</style>
      </div>
    </>
  );
};

export default Sidebar;
