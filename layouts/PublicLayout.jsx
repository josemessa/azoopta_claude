import React, { useState } from "react";
import { Link, Outlet, useNavigate } from "react-router-dom";
import { Modal, Button, Form } from "react-bootstrap";
import { Formik } from "formik";
import * as Yup from "yup";
import { useDispatch } from "react-redux";
import { useTranslation } from "react-i18next";
import { loginSuccess } from "/src/redux/slices/authSlice";
import banner from "../src/assets/banner.gif";
import LanguageSelector from "../common/LanguageSelector";
import Footer from "../common/Footer";
import Navbar from "../common/NavbarPublic";

const PublicLayout = () => {
  const [showLogin, setShowLogin] = useState(false);
  const [showRegisterType, setShowRegisterType] = useState(false); // 👈 Nuevo modal
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const handleCloseLogin = () => setShowLogin(false);
  const handleShowLogin = () => setShowLogin(true);
  const handleShowRegisterType = () => setShowRegisterType(true);
  const handleCloseRegisterType = () => setShowRegisterType(false);
  const [loginMessage, setLoginMessage] = useState("");


  const handleRegisterChoice = (type) => {
    handleCloseRegisterType();
    if (type === "protectora") {
      navigate("/register");
    } else {
      navigate("/register-user");
    }
  };  

  const initialValues = {
    email: "",
    password: "",
  };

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
      const response = await fetch("http://localhost:3001/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(values),
      });
  
      const data = await response.json();
  
      if (!response.ok) {
        console.warn("Error del backend:", data);
        setErrors({ email: data.message || t("register.errors.invalid_credentials") });
      } else {
        dispatch(
          loginSuccess({
            entity: data.data,
            token: data.token,
          })
        );
        localStorage.setItem("authData", JSON.stringify(data.data));
        localStorage.setItem("token", data.token);
        setLoginMessage(t("login.success"));

        setTimeout(() => {
          setLoginMessage("");
          handleCloseLogin();
        
          const role = data.data.role;
          if (role === "admin") {
            navigate("/profile");
          } else if (role === "user") {
            navigate("/");
          } else if (role === "entity") {
            navigate("/dashboard");
          } else {
            navigate("/");
          }
        }, 3000);
        
      }
    } catch (error) {
      console.error("Error al iniciar sesión:", error);
      setErrors({ email: t("register.errors.server_error") });
    } finally {
      setSubmitting(false);
    }
  };
  

  return (
    <div className="d-flex flex-column min-vh-100">
      {/* Navbar */}
      <Navbar onLoginClick={handleShowLogin} onRegisterClick={handleShowRegisterType} />
      <LanguageSelector />
      <img  alt="Ofertas en accesorio: -50% en la 2ª unidad en selección de accesorio y súper precio en selección de accesorio" src={banner} title="Ofertas en accesorio: -50% en la 2ª unidad en selección de accesorio y súper precio en selección de accesorio"></img>      
      {/* Contenido principal */}
      <div className="flex-grow-1 px-4">
        <Outlet />
      </div>
     <Footer/>
      {/* Modal de login */}
      <Modal show={showLogin} onHide={handleCloseLogin} centered>
        <Modal.Header closeButton>
          <Modal.Title>{t("login.submit")}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
        {loginMessage ? (
            <div className="text-center">
              <div className="animated-check">✅</div>
              <div className="alert alert-success">
                {loginMessage}
              </div>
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

      {/* Modal de selección de tipo de registro */}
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
            🐾 {t("register.asShelter")}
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
