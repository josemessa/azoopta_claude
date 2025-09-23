import React, { useRef, useEffect, useState } from "react";
import { Formik, Form, Field, ErrorMessage } from "formik";
import * as Yup from "yup";
import ReCAPTCHA from "react-google-recaptcha";
import ErrorComponent from "../components/ErrorComponent/ErrorComponent";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import huellas from "../assets/huellas3.webp"
import logo from "../assets/azoopta_con_logo_light.png"
import LanguageSelector from "./LanguageSelector";

const API = import.meta.env.VITE_API_URL;
const RECAPTCHA_SITE_KEY = import.meta.env.VITE_RECAPTCHA_SITE_KEY;

/** Muestra el captcha automáticamente cuando el form está listo */
function AutoShowCaptcha({ isValid, values, setFieldValue }) {
  useEffect(() => {
    if (isValid && values.email && !values.recaptchaToken && !values._showCaptcha) {
      setFieldValue("_showCaptcha", true, false);
    }
  }, [isValid, values.email, values.recaptchaToken, values._showCaptcha, setFieldValue]);
  return null;
}

const PasswordResetRequest = () => {
  const { t } = useTranslation();
  const [successMsg, setSuccessMsg] = useState("");
  const [serverError, setServerError] = useState("");
  const recaptchaRef = useRef(null);
  const captchaBoxRef = useRef(null);
  const navigate = useNavigate();

  const initialValues = {
    email: "",
    recaptchaToken: "",
    _showCaptcha: false
  };

  const schema = Yup.object({
    email: Yup.string()
      .email(t("auth.errors.email_format") || "Formato de email no válido")
      .required(t("auth.errors.required") || "Campo obligatorio"),
    // recaptchaToken NO se valida en Yup (lo valida el backend)
  });

  const onSubmit = async (values, { setSubmitting, setErrors, setFieldValue, resetForm }) => {
    setServerError("");
    try {
      if (!values.recaptchaToken) {
        setFieldValue("_showCaptcha", true, false);
        setSubmitting(false);
        setTimeout(() => captchaBoxRef.current?.scrollIntoView({ behavior: "smooth", block: "center" }), 0);
        return;
      }

      const resp = await fetch(`${API}/password/forgot`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: values.email,
          recaptcha_token: values.recaptchaToken,
        }),
      });

      const data = await resp.json();

      if (!resp.ok) {
        // Errores duros (captcha, rate-limit, etc.)
        recaptchaRef.current?.reset();
        setFieldValue("recaptchaToken", "", false);
        setFieldValue("_showCaptcha", true, false);

        if (data?.field === "email") {
          setErrors({ email: data.message || t("auth.resetRequest.errors.generic") || "No hemos podido procesar tu solicitud" });
        } else {
          setServerError(data.message || t("auth.resetRequest.errors.generic") || "No hemos podido procesar tu solicitud");
        }
        return;
      }

      // ---- Rama OK (200): mostramos confirmación con minutos de validez ----
      // Preferencia: ttlMinutes del backend; si no, calcular con expiresAt; si no, fallback 10
      let minutes = 10;
      if (typeof data?.ttlMinutes === "number") {
        minutes = data.ttlMinutes;
      } else if (data?.expiresAt) {
        const diff = Math.ceil((new Date(data.expiresAt).getTime() - Date.now()) / 60000);
        minutes = Math.max(1, diff);
      }

      setSuccessMsg(
        <>
          <p>Si el email existe, te hemos enviado un enlace para restablecer tu contraseña. Será válido durante {minutes} minutos.</p><br></br>
          <p>Serás redirigido a la página principal en unos segundos.</p>
        </>
      );

      //  NO  revelar que el email no existe, NO poner error aquí.
      // if (data?.found === false) {
      //   setErrors({ email: t("auth.resetRequest.errors.notFound") || "No tenemos ninguna cuenta con ese email." });
      //   setSuccessMsg(""); // opcional, para no mostrar el genérico a la vez
      // }

      // UX: resetea captcha y limpia el form
      recaptchaRef.current?.reset();
      setFieldValue("recaptchaToken", "", false);
      setFieldValue("_showCaptcha", false, false);
      resetForm({ values: { email: "", recaptchaToken: "", _showCaptcha: false } });
      setTimeout(() => {
        navigate("/");  // 👈 necesitas tener const navigate = useNavigate();
      }, 7000);
    } catch (e) {
      recaptchaRef.current?.reset();
      setFieldValue("recaptchaToken", "", false);
      setFieldValue("_showCaptcha", true, false);
      setServerError(t("auth.errors.network") || "Error de red o servidor. Inténtalo de nuevo.");
    } finally {
      setSubmitting(false);
    }
  };



return (
  <>
    <style jsx="true">{`
      .auth-logo {
        display: block;
        filter: drop-shadow(0 2px 8px rgba(0,0,0,.2));
      }
      .auth-logo--mobile { max-height: 80px; }
      .auth-logo--desktop { max-height: 160px; }
    `}</style>

    <div
      className="min-vh-100 d-flex justify-content-center align-items-center"
      style={{
        backgroundColor: "var(--bs-primary)",
        // capa de color + imagen de huellas a pantalla completa
        backgroundImage: `url(${huellas})`,
        backgroundRepeat: "no-repeat",
        backgroundPosition: "center",
        backgroundSize: "cover",
      }}
    >
      <section className="w-100 d-flex flex-column align-items-center justify-content-center" style={{ minHeight: "80vh" }}>
        {/* Logo en móvil (arriba) */}
        <img
          src={logo}
          alt="Azoopta"
          className="d-lg-none mb-5 auth-logo auth-logo--mobile img-fluid"
        />
        <div className="card shadow-sm rounded-4 p-4" style={{ maxWidth: 480, width: "100%" }}>
          <h4 className="mb-2 fw-bold text-center">
            {t("auth.resetRequest.title") || "Recuperar contraseña"}
          </h4>
          <p className="text-muted text-center mb-4">
            {t("auth.resetRequest.description") || "Introduce tu email, te enviaremos un enlace de recuperación."}
          </p>

          {successMsg ? (
            <div className="alert alert-success">{successMsg}</div>
          ) : (
            <Formik initialValues={initialValues} validationSchema={schema} onSubmit={onSubmit} validateOnMount>
              {({ values, setFieldValue, isValid, isSubmitting, ...formik }) => (
                <Form noValidate>
                  <AutoShowCaptcha isValid={isValid} values={values} setFieldValue={setFieldValue} />

                  <div className="mb-3">
                    <label className="form-label">{t("auth.resetRequest.emailLabel") || "Email"}</label>
                    <Field name="email" type="email" className="form-control" />
                    <ErrorMessage name="email" component={ErrorComponent} />
                  </div>

                  {values._showCaptcha && (
                    <div className="my-2 d-flex justify-content-center" ref={captchaBoxRef}>
                      <ReCAPTCHA
                        ref={recaptchaRef}
                        sitekey={RECAPTCHA_SITE_KEY}
                        onChange={(token) => setFieldValue("recaptchaToken", token || "", false)}
                        onExpired={() => {
                          setFieldValue("recaptchaToken", "", false);
                          setFieldValue("_showCaptcha", true, false);
                        }}
                      />
                    </div>
                  )}

                  {serverError && <div className="alert alert-danger py-2">{serverError}</div>}

                  <div className="d-flex justify-content-center mt-3">
                    <button
                      type="submit"
                      className="btn btn-warning px-4"
                      onClick={(e) => {
                        e.preventDefault();
                        if (!isValid) {
                          Object.keys(values).forEach((f) => formik.setFieldTouched(f, true, true));
                          return;
                        }
                        if (!values.recaptchaToken) {
                          setFieldValue("_showCaptcha", true, false);
                          setTimeout(() => captchaBoxRef.current?.scrollIntoView({ behavior: "smooth", block: "center" }), 0);
                          return;
                        }
                        formik.submitForm();
                      }}
                      disabled={isSubmitting}
                    >
                      {t("auth.resetRequest.submit") || "Enviar enlace"}
                    </button>
                  </div>
                </Form>
              )}
            </Formik>
          )}
        </div>

        {/* Logo en escritorio (debajo, grande) */}
        <img
          src={logo}
          alt="Azoopta"
          className="d-none d-lg-block mt-5 auth-logo auth-logo--desktop img-fluid"
        />
       <footer className="text-center mt-3 text-white small">
      © {new Date().getFullYear()} Azoopta. Todos los derechos reservados.
    </footer>
      </section>
    </div>
  </>
);


};

export default PasswordResetRequest;
