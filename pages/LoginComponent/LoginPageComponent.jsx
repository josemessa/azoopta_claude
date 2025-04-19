import React from "react";
import { Formik, Field, Form, ErrorMessage } from "formik";
import * as Yup from "yup";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";

import { useDispatch } from "react-redux";
import { loginSuccess } from "../../src/redux/slices/authSlice"; 
import ErrorComponent from "../../components/ErrorComponent/ErrorComponent";

const LoginPageComponent = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const dispatch = useDispatch();

  const initialValuesForm = {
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
        dispatch(loginSuccess({
          entity: data.data,
          token: data.token,
        }));
  
        localStorage.setItem("authData", JSON.stringify(data.data));
        localStorage.setItem("token", data.token);
  
        // 🔁 Redirección por rol
        if (data.data.role === "admin") {
          navigate("/profile");
        } else if (data.data.role === "user") {
          navigate("/");
        } else {
          // rol por defecto, por si acaso
          navigate("/");
        }
      }
    } catch (error) {
      console.error("Error al hacer login:", error);
      setErrors({ email: t("register.errors.server_error") });
    } finally {
      setSubmitting(false);
    }
  };
  

  return (
    <section className="vh-100" >
      <div className="container h-100">
        <div className="row d-flex align-items-center justify-content-center h-100">        
        
          {/* COLUMNA IZQUIERDA */}
          <div className="col-md-6 mb-5 mb-md-0 foto-text-login d-none d-md-block">
          <img
              src="../../src/assets/login-foto.png"
              alt="Login visual"
              className="img-fluid mb-4"
              style={{ maxHeight: "500px", objectFit: "cover" }}
            />

            <h1 className="display-5 fw-bold">
              {t("login.banner_title")} <br />
              <span className="text-primary">{t("login.banner_highlight")}</span>
            </h1>            
          </div>

          {/* COLUMNA DERECHA */}
          <div className="col-md-6">
            <div className="card shadow rounded-4">
              <div className="card-body p-5">
              <img
              src="../../src/assets/logo.png"
              alt="Login visual"
              className="img-fluid mb-4"
              style={{ maxHeight: "150px", objectFit: "cover" }}
            />
            <p className="text-muted mt-0 mb-5">{t("login.banner_text")}</p>
                <Formik
                  initialValues={initialValuesForm}
                  validationSchema={validationSchema}
                  onSubmit={onSubmit}
                >
                  <Form>
                    {/* Email */}
                    <div className="mb-4">
                      <Field
                        name="email"
                        type="email"
                        className="form-control form-control-lg"
                        placeholder={t("login.email")}
                      />
                      <ErrorMessage name="email" component={ErrorComponent} />
                    </div>

                    {/* Password */}
                    <div className="mb-4">
                      <Field
                        name="password"
                        type="password"
                        className="form-control form-control-lg"
                        placeholder={t("login.password")}
                      />
                      <ErrorMessage name="password" component={ErrorComponent} />
                    </div>

                    {/* Checkbox */}
                    {/* <div className="form-check d-flex justify-content-start mb-4">
                      <input
                        className="form-check-input me-2"
                        type="checkbox"
                        id="newsletter"
                      />
                      <label className="form-check-label" htmlFor="newsletter">
                        {t("login.newsletter")}
                      </label>
                    </div> */}

                    {/* Botón */}
                    <button type="submit" className="btn btn-secondary btn-lg w-100 shadow-sm text-white"  >
                      {t("login.submit")}
                    </button>

                    {/* Registro */}
                    <div className="text-center mt-3">
                      <p className="mb-0">
                        {t("login.noAccount")}{" "}
                        <Link to="/register" className="text-primary fw-bold">
                          {t("login.registerHere")}
                        </Link>
                      </p>
                    </div>
                    {/* {forgot password} */}
                    <div className="text-center mt-3 mb-4">
                    {t("login.forgotPassword")}{" "}
                      <Link to="/forgot-password" className="text-decoration-none">
                        {t("login.forgotPasswordLink")}
                      </Link>
                    </div>

                   
                  </Form>
                </Formik>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default LoginPageComponent;
