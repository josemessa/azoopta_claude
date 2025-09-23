import React, { useState, useEffect } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { Modal, Button, Form, InputGroup } from "react-bootstrap";
import { Formik } from "formik";
import * as Yup from "yup";
import { useDispatch } from "react-redux";
import { useTranslation } from "react-i18next";
import { loginSuccess } from "/src/redux/slices/authSlice";
import Footer from "../common/Footer";
import Navbar from "../common/NavbarPublic";

import { BsEye, BsEyeSlash } from "react-icons/bs"; // 👁️ iconos ojo

import bannerLeft from "../assets/banner_left.png";
import bannerRight from "../assets/banner_right.png";
import bannerTop from "../assets/banner.gif";
const API = import.meta.env.VITE_API_URL;

const PublicLayout = () => {
  const [showLogin, setShowLogin] = useState(false);
  const [showRegisterType, setShowRegisterType] = useState(false);
  const [showPassword, setShowPassword] = useState(false); // 👁️ estado para el toggle
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const [loginMessage, setLoginMessage] = useState("");

  const handleCloseLogin = () => setShowLogin(false);
  const handleShowLogin = () => setShowLogin(true);
  const handleShowRegisterType = () => setShowRegisterType(true);
  const handleCloseRegisterType = () => setShowRegisterType(false);

  // ⬇️ Abre la modal de login si venimos redirigidos por la guardia
  useEffect(() => {
    if (location.state?.openLogin) {
      setShowLogin(true);
      const next = location.state.next || (location.pathname + location.search);
      if (next?.startsWith("/"))
        sessionStorage.setItem("nextAfterLogin", next);
      // limpiar el state para no reabrir
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.state, location.pathname, location.search, navigate]);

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
      const data = await response.json();

      if (!response.ok) {
        setErrors({
          email: data.message || t("register.errors.invalid_credentials"),
        });
        return;
      }

      const refreshFromHeader = response.headers.get("refresh-token");
      const refreshToken = data.token_refresh || refreshFromHeader || null;

      localStorage.setItem("authData", JSON.stringify(data.data));
      localStorage.setItem("token", data.token);
      if (refreshToken) localStorage.setItem("refresh_token", refreshToken);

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
        const next = sessionStorage.getItem("nextAfterLogin");
        if (next) {
          sessionStorage.removeItem("nextAfterLogin");
          navigate(next, { replace: true });
          return;
        }

        // fallback por rol
        const role = data?.data?.role;
        if (role === "entity") navigate("/dashboard", { replace: true });
        else navigate("/", { replace: true });
      }, 1200);
    } catch (error) {
      console.error("Error al iniciar sesión:", error);
      setErrors({ email: t("register.errors.server_error") });
    } finally {
      setSubmitting(false);
    }
  };

  const showLeftAd = true;
  const showRightAd = false;

  return (
    <div className="d-flex flex-column min-vh-100">
      <div className="sticky-top bg-white shadow-sm" style={{ zIndex: 1030 }}>
        <Navbar
          onLoginClick={handleShowLogin}
          onRegisterClick={handleShowRegisterType}
        />
      </div>

      <img
        src={bannerTop}
        alt="Ofertas y promociones"
        title="Ofertas y promociones"
        className="d-block d-md-none w-100  py-3"
      />

      <div className="flex-grow-1">
        <div className="container-fluid py-2 px-0 px-lg-3 py-lg-4">
          <div className="row justify-content-center g-0">
            {showLeftAd && (
              <div className="d-none d-lg-block col-lg-2 p-0">
                <div className="position-sticky" style={{ top: 80 }}>
                  <img src={bannerLeft} alt="" className="img-fluid d-block" />
                </div>
              </div>
            )}

            <div className="col-12 col-lg mx-auto">
              <div className="mx-3">
                <Outlet />
              </div>
            </div>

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

                  {/* 👁️ Campo de contraseña con ojito */}
                  <Form.Group controlId="formPassword" className="mb-3">
                    <Form.Label>{t("login.password")}</Form.Label>
                    <InputGroup>
                      <Form.Control
                        type={showPassword ? "text" : "password"}
                        name="password"
                        placeholder="********"
                        value={values.password}
                        onChange={handleChange}
                        isInvalid={touched.password && !!errors.password}
                      />
                      <Button
                        variant="outline-secondary"
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={
                          showPassword
                            ? "Ocultar contraseña"
                            : "Mostrar contraseña"
                        }
                        aria-pressed={showPassword}
                      >
                        {showPassword ? <BsEyeSlash /> : <BsEye />}
                      </Button>
                      <Form.Control.Feedback type="invalid">
                        {errors.password}
                      </Form.Control.Feedback>
                    </InputGroup>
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
