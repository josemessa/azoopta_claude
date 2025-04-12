import React, { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useDispatch } from "react-redux";
import { logout } from "../../src/redux/slices/authSlice";

const LogoutPageComponent = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const dispatch = useDispatch();

  useEffect(() => {
    dispatch(logout()); // Limpia Redux
    localStorage.clear();
    sessionStorage.clear();
  
    const timer = setTimeout(() => {
      navigate("/login");
    }, 3000);
  
    return () => clearTimeout(timer);
  }, [dispatch, navigate]);
  
  useEffect(() => {
    localStorage.clear();
    sessionStorage.clear();
    const timer = setTimeout(() => {
      navigate("/login");
    }, 3000);

    return () => clearTimeout(timer);
  }, [navigate]);

  return (
    <section
      className="d-flex justify-content-center align-items-center position-relative"
      style={{ minHeight: "100vh" }}
    >
      {/* Imagen de fondo con blur y opacidad */}
      <div
        style={{
          backgroundImage: "url('../../src/assets/back.jpg')",
          backgroundSize: "cover",
          backgroundPosition: "center",
          backgroundRepeat: "no-repeat",
          filter: "blur(5px)",
          opacity: 0.5,
          position: "absolute",
          top: 0,
          left: 0,
          width: "100%",
          height: "100%",
          zIndex: 1,
        }}
      ></div>

      <div style={{ zIndex: 2, textAlign: "center" }}>
        <div className="card shadow-sm rounded-4 px-4 py-5">
          <h2 className="fw-bold text-primary">{t("logout.goodbye")}</h2>
          <p className="text-muted">{t("logout.redirecting")}</p>
        </div>
      </div>
    </section>
  );
};

export default LogoutPageComponent;
