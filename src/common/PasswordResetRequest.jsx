import React, { useRef, useEffect, useState } from "react";
import { Formik, Form, Field, ErrorMessage } from "formik";
import * as Yup from "yup";
import ReCAPTCHA from "react-google-recaptcha";
import ErrorComponent from "../components/ErrorComponent/ErrorComponent";
import { useTranslation } from "react-i18next";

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
    // console.log(data); // { status, message, expiresAt?, found? }

    if (!resp.ok) {
      // Errores “duros” (captcha inválido, rate-limit, etc.)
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

    // ---- Rama OK (200): modo híbrido ----
    // 1) Seguridad por defecto: SIEMPRE mostramos mensaje genérico
    // setSuccessMsg(t("auth.resetRequest.success") || "Si el email existe, te hemos enviado un enlace para restablecer tu contraseña.");

    // 2) (OPCIONAL) Si quieres revelar explícitamente que no existe:
    if (data?.found === false) {
      setErrors({ email: t("auth.resetRequest.errors.notFound") || "No tenemos ninguna cuenta con ese email." });
    }

    // UX: resetea captcha y (opcional) limpia el form
    recaptchaRef.current?.reset();
    setFieldValue("recaptchaToken", "", false);
    setFieldValue("_showCaptcha", false, false);

    // (Opcional) Limpia el email para evitar reenvíos accidentales
    resetForm({ values: { email: "", recaptchaToken: "", _showCaptcha: false } });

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
    <section className="d-flex justify-content-center align-items-center" style={{ minHeight: "80vh" }}>
      <div className="card shadow-sm rounded-4 p-4" style={{ maxWidth: 480, width: "100%" }}>
        <h4 className="mb-2 fw-bold text-center">
          {t("auth.resetRequest.title") || "Recuperar contraseña"}
        </h4>
        <p className="text-muted text-center mb-4">
          {t("auth.resetRequest.description") || "Introduce tu email para enviarte un enlace de recuperación."}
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
                    className="btn btn-primary px-4"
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
    </section>
  );
};

export default PasswordResetRequest;
