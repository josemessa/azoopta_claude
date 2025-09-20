import React, { useState, useEffect } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { Modal, Button, Form } from "react-bootstrap";
import { Formik } from "formik";
import * as Yup from "yup";
import { useDispatch } from "react-redux";
import { useTranslation } from "react-i18next";
import { loginSuccess } from "/src/redux/slices/authSlice";
import Footer from "../common/Footer";
import Navbar from "../common/NavbarPublic";

// 🔹 Banners (mismos que en Landing)
import bannerLeft from "../assets/banner_left.png";
import bannerRight from "../assets/banner_right.png";
import bannerTop from "../assets/banner.gif";

const API = import.meta.env.VITE_API_URL;

const PublicLayout = () => {
  const [showLogin, setShowLogin] = useState(false);
  const [showRegisterType, setShowRegisterType] = useState(false);
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const [loginMessage, setLoginMessage] = useState("");

  const handleCloseLogin = () => setShowLogin(false);
  const handleShowLogin = () => setShowLogin(true);
  const handleShowRegisterType = () => setShowRegisterType(true);
  const handleCloseRegisterType = () => setShowRegisterType(false);

  // 👇 Abrir modal de login si venimos de una ruta privada (state.openLogin)
  useEffect(() => {
    if (location.state && location.state.openLogin) {
      handleShowLogin(); // <- usar el setter local
      // limpia el state para que no reabra en siguientes navegaciones
      navigate(location.pathname, { replace: true, state: {} });
    }
  }, [location.state, location.pathname, navigate]);

  const handleRegisterChoice = (type) => {
    handleCloseRegisterType();
    if (type === "protectora") navigate("/register");
    else navigate("/register-user");
  };

  const initialValues = { email: "", password: "" };

  const validationSchema = Yup.object({
    email: Yup.string()
      .required(t("login.errors.email_required"))
      .email(t("login.errors.email_invalid")),
    password: Yup.string()
      .required(t("login.errors.password_required"))
      .min(8, t("login.errors.password_min")),
  });

  const onSubmit = async (values, { setSubmitting, setErrors }) => {
    try {
      const response = await fetch(`${API}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });

      const data = await response.json(); // { status, data: user, token, token_refresh }
      if (!response.ok) {
        setErrors({
          email: data.message || t("register.errors.invalid_credentials"),
        });
        return;
      }

      // ⬇️ recoger refresh del body o del header (por si usas cabecera)
      const refreshFromHeader = response.headers.get("refresh-token");
      const refreshToken = data.token_refresh || refreshFromHeader || null;

      // Guarda en localStorage
      localStorage.setItem("authData", JSON.stringify(data.data));
      localStorage.setItem("token", data.token);
      if (refreshToken) localStorage.setItem("refresh_token", refreshToken);

      // ⬇️ Despacha a Redux
      dispatch(
        loginSuccess({
          entity: data.data,
          token: data.token,
          refreshToken,
        })
      );

      setLoginMessage(t("login.success"));

      setTimeout(() => {
        setLoginMessage("");
        handleCloseLogin();

        // 🔁 Redirección inteligente: vuelve a la ruta pendiente si existe
        const pending = sessionStorage.getItem("nextAfterLogin");
        sessionStorage.removeItem("nextAfterLogin");

        const role = data?.data?.role;

        if (pending && pending.startsWith("/")) {
          navigate(pending, { replace: true });
        } else if (role === "entity") {
          navigate("/dashboard", { replace: true });
        } else {
          navigate("/", { replace: true });
        }
      }, 1500);
    } catch (error) {
      console.error("Error al iniciar sesión:", error);
      setErrors({ email: t("register.errors.server_error") });
    } finally {
      setSubmitting(false);
    }
  };

  const showLeftAd = true; // o Boolean(bannerLeft)
  const showRightAd = false;

  return (
    <div className="d-flex flex-column min-vh-100">
      {/* Navbar sticky */}
      <div className="sticky-top bg-white shadow-sm" style={{ zIndex: 1030 }}>
        <Navbar
          onLoginClick={handleShowLogin}
          onRegisterClick={handleShowRegisterType}
        />
      </div>

      {/* Banner superior (opcional) */}
      <img
        src={bannerTop}
        alt="Ofertas y promociones"
        title="Ofertas y promociones"
        className="d-block d-md-none w-100  py-3"
      />

      {/* Cuerpo con 3 columnas: publi izq / centro (Outlet) / publi der */}
      <div className="flex-grow-1">
        <div className="container-fluid py-2 px-0 px-lg-3 py-lg-4">
          <div className="row justify-content-center g-0">
            {/* Publicidad izquierda */}
            {showLeftAd && (
              <div className="d-none d-lg-block col-lg-2 p-0">
                <div className="position-sticky" style={{ top: 80 }}>
                  <img src={bannerLeft} alt="" className="img-fluid d-block" />
                </div>
              </div>
            )}

            {/* Centro */}
            <div className="col-12 col-lg mx-auto">
              <div className="mx-3">
                <Outlet />
              </div>
            </div>

            {/* Publicidad derecha */}
            {showRightAd && (
              <div className="d-none d-lg-block col-lg-2 p-0">
                <div className="position-sticky" style={{ top: 80 }}>
                  <img src={bannerRight} alt="" className="img-fluid d-block" />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <Footer />

      {/* Modal login */}
      <Modal show={showLogin} onHide={handleCloseLogin} centered>
        <Modal.Header closeButton>
          <Modal.Title>{t("login.submit")}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {loginMessage ? (
            <div className="text-center">
              <div className="animated-check">✅</div>
              <div className="alert alert-success">{loginMessage}</div>
            </div>
          ) : (
            <Formik
              initialValues={initialValues}
              validationSchema={validationSchema}
              onSubmit={onSubmit}
            >
              {({
                handleSubmit,
                handleChange,
                values,
                errors,
                touched,
                isSubmitting,
              }) => (
                <Form noValidate onSubmit={handleSubmit}>
                  <Form.Group controlId="formEmail" className="mb-3">
                    <Form.Label>{t("login.email")}</Form.Label>
                    <Form.Control
                      type="email"
                      name="email"
                      placeholder="usuario@ejemplo.com"
                      value={values.email}
                      onChange={handleChange}
                      isInvalid={touched.email && !!errors.email}
                    />
                    <Form.Control.Feedback type="invalid">
                      {errors.email}
                    </Form.Control.Feedback>
                  </Form.Group>

                  <Form.Group controlId="formPassword" className="mb-3">
                    <Form.Label>{t("login.password")}</Form.Label>
                    <Form.Control
                      type="password"
                      name="password"
                      placeholder="********"
                      value={values.password}
                      onChange={handleChange}
                      isInvalid={touched.password && !!errors.password}
                    />
                    <Form.Control.Feedback type="invalid">
                      {errors.password}
                    </Form.Control.Feedback>
                  </Form.Group>

                  <Button
                    variant="primary"
                    type="submit"
                    className="w-100"
                    disabled={isSubmitting}
                  >
                    {t("login.submit")}
                  </Button>

                  <div className="text-center mt-3 mb-4">
                    {t("login.forgotPassword")}{" "}
                    <Link to="/forgot-password" className="text-decoration-none">
                      {t("login.forgotPasswordLink")}
                    </Link>
                  </div>
                </Form>
              )}
            </Formik>
          )}
        </Modal.Body>
      </Modal>

      {/* Modal selección tipo de registro */}
      <Modal show={showRegisterType} onHide={handleCloseRegisterType} centered>
        <Modal.Header closeButton>
          <Modal.Title>{t("register.chooseType")}</Modal.Title>
        </Modal.Header>
        <Modal.Body className="d-flex flex-column align-items-center gap-3">
          <Button
            variant="primary"
            className="w-100"
            onClick={() => handleRegisterChoice("protectora")}
          >
            {t("register.asShelter")}
          </Button>
          <Button
            variant="secondary"
            className="w-100"
            onClick={() => handleRegisterChoice("adoptante")}
          >
            🏡 {t("register.asAdopter")}
          </Button>
        </Modal.Body>
      </Modal>
    </div>
  );
};

export default PublicLayout;
