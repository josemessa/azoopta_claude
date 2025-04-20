import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useSelector, useDispatch } from "react-redux";
import { Dropdown } from "react-bootstrap";
import { logout } from "/src/redux/slices/authSlice";
import Logo from "../src/assets/azoopta-white.png";
import LogoNoname from "../src/assets/logo-white.png";
import huellas from "../src/assets/huellas3.webp";

const Navbar = ({ onLoginClick, onRegisterClick }) => {
  const { t } = useTranslation();
  const { userData } = useSelector((state) => state.auth);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const handleLogout = () => {
    dispatch(logout());
    navigate("/");
  };
console.log(userData)
  const handleRedirect = (destination) => {
    navigate(destination);
  };

  return (
    <nav className="navbar navbar-expand-lg bg-primary px-4 shadow-sm"
      style={{
        backgroundImage: `url(${huellas})`,
        backgroundRepeat: "no-repeat",
        backgroundPosition: "center",
        backgroundSize: "cover"
      }}>
      <div className="container-fluid d-flex align-items-center justify-content-center">
        {/* Logo */}
        <Link className="navbar-brand d-flex align-items-center gap-3 text-white" to="/">
          <img src={Logo} alt="Azoopta Name" height="70" />
          <img src={LogoNoname} alt="Azoopta Logo" height="70" />
        </Link>

        {/* Slogan */}
        <div className="d-none d-md-block text-center flex-grow-1">
          <span className="text-white fw-semibold fs-5 fst-italic">
            {t("footer.description")}
          </span>
        </div>

        {/* Login y Registro o Dropdown si hay sesión */}
        <div className="d-flex align-items-center gap-3">
          {userData ? (
            <Dropdown align="end">
              <Dropdown.Toggle variant="light" className="fw-bold rounded-pill shadow">
                👋 {userData.firstName || userData.name }
              </Dropdown.Toggle>

              <Dropdown.Menu>
                {userData.role === "admin" && (
                  <Dropdown.Item onClick={() => handleRedirect("/profile")}>s
                    {t("dropdown.adminprofile")}
                  </Dropdown.Item>
                )}                
                {userData.role === "user" && (
              
                  <Dropdown.Item onClick={() => handleRedirect("/favourites")}>
                  ❤️{t("dropdown.favourites")}
                 </Dropdown.Item>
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
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
