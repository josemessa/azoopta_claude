import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useSelector, useDispatch } from "react-redux";
import { Dropdown } from "react-bootstrap";
import { logout } from "/src/redux/slices/authSlice";
import Logo from "../assets/azoopta-white.png";
import LogoNoname from "../assets/logo-white.png";
import huellas from "../assets/huellas3.webp";
import LanguageSelector from "../common/LanguageSelector";

const Navbar = ({ onLoginClick, onRegisterClick }) => {
  const { t } = useTranslation();
  const { userData } = useSelector((state) => state.auth);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const handleLogout = () => {
    dispatch(logout());
    navigate("/");
  };
  const handleRedirect = (destination) => navigate(destination);

  return (
    <nav
      className="navbar navbar-expand-lg bg-primary px-2 py-0 shadow-sm position-relative"
      style={{
        backgroundImage: `url(${huellas})`,
        backgroundRepeat: "no-repeat",
        backgroundPosition: "center",
        backgroundSize: "cover",
      }}
    >
      {/* Selector de idioma en MÓVIL: arriba-derecha */}
      <div className="d-lg-none position-absolute top-0 end-0 p-2" style={{ zIndex: 1040 }}>
        <LanguageSelector />
      </div>

      <div className="container-fluid d-flex align-items-center justify-content-center pt-5 pb-3 pt-lg-0 pb-lg-0">
        {/* Logo */}
        <Link className="d-flex align-items-center gap-3 text-white" to="/">
          {/* ➜ clases nuevas para controlar tamaño por CSS */}
          <img src={Logo} alt="Azoopta Name" className="brand-logo-name" />
          <img src={LogoNoname} alt="Azoopta Logo" className="brand-logo-icon" />
        </Link>

        {/* Slogan */}
        <div className="d-none d-md-block text-center flex-grow-1 navbar-slogan">
          <span className="text-white fw-semibold fs-5 fst-italic">
            {t("footer.description")}
          </span>
        </div>

        {/* Zona derecha (login/registro o dropdown) + selector idioma en DESKTOP */}
        <div className="d-flex align-items-center gap-3">
          {userData ? (
            <Dropdown align="end">
              <Dropdown.Toggle variant="light" className="fw-bold rounded-pill shadow">
                👋 {userData.firstName || userData.name}
              </Dropdown.Toggle>
              <Dropdown.Menu>
                {userData.role === "entity" && (
                  <Dropdown.Item onClick={() => handleRedirect("/dashboard")}>
                    {t("dropdown.adminpanel")}
                  </Dropdown.Item>
                )}
                {userData.role === "user" && (
                  <>
                  <Dropdown.Item onClick={() => handleRedirect("/favourites")}>
                    ❤️{t("dropdown.favourites")}
                  </Dropdown.Item>    
                   <Dropdown.Item onClick={() => handleRedirect("/myprofile")}>
                     👤{t("dropdown.myprofile")}
                  </Dropdown.Item>  
                   <Dropdown.Item onClick={() => handleRedirect("/myrequests")}>
                      📩{t("dropdown.myrequests")}
                  </Dropdown.Item>  
                  </>              
                )}
                <Dropdown.Divider />
                <Dropdown.Item onClick={handleLogout}>
                  {t("sidebar.logout")}
                </Dropdown.Item>
              </Dropdown.Menu>
            </Dropdown>
          ) : (
            <>
              <div className="text-white text-end">
                <div className="small">{t("login.registered")}</div>
                <button
                  onClick={onLoginClick}
                  className="btn btn-light btn-sm fw-bold mt-1 px-3 rounded-pill shadow"
                >
                  {t("login.submit")}
                </button>
              </div>

              <div className="text-white text-end">
                <div className="small">{t("login.noAccount")}</div>
                <button
                  onClick={onRegisterClick}
                  className="btn btn-outline-light btn-sm fw-bold mt-1 px-3 rounded-pill"
                >
                  {t("login.registerHere")}
                </button>
              </div>
            </>
          )}

          {/* Selector de idioma en DESKTOP */}
          <div className="d-none d-lg-flex ms-3">
            <LanguageSelector />
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
