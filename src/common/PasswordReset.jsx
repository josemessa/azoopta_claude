import React, { useEffect, useMemo, useRef, useState } from "react";
import { Formik, Form, Field, ErrorMessage } from "formik";
import * as Yup from "yup";
import ReCAPTCHA from "react-google-recaptcha";
import ErrorComponent from "../components/ErrorComponent/ErrorComponent";
import { useNavigate, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import huellas from "../assets/huellas3.webp"
import logo from "../assets/azoopta_con_logo_light.png"
const API = import.meta.env.VITE_API_URL;
const RECAPTCHA_SITE_KEY = import.meta.env.VITE_RECAPTCHA_SITE_KEY;

function useQuery() {
    const { search } = useLocation();
    return useMemo(() => new URLSearchParams(search), [search]);
}

/** Muestra el captcha automáticamente cuando el form está listo */
function AutoShowCaptcha({ isValid, values, setFieldValue }) {
    useEffect(() => {
        if (isValid && values.password && values.confirmPassword && !values.recaptchaToken && !values._showCaptcha) {
            setFieldValue("_showCaptcha", true, false);
        }
    }, [isValid, values.password, values.confirmPassword, values.recaptchaToken, values._showCaptcha, setFieldValue]);
    return null;
}

const PasswordReset = () => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const query = useQuery();
    const recaptchaRef = useRef(null);
    const captchaBoxRef = useRef(null);

    const token = query.get("token");
    const [successMsg, setSuccessMsg] = useState("");
    const [serverError, setServerError] = useState("");
    const [showPwd, setShowPwd] = useState(false);
    const [showConfirm, setShowConfirm] = useState(false);

    useEffect(() => {
        if (!token) {
            setServerError(t("auth.reset.errors.invalidLink") || "Enlace inválido o incompleto. Vuelve a solicitar la recuperación.");
        }
    }, [token, t]);

    const initialValues = {
        password: "",
        confirmPassword: "",
        recaptchaToken: "",
        _showCaptcha: false
    };

    const schema = Yup.object({
        password: Yup.string()
            .required(t("auth.errors.required") || "Campo obligatorio")
            .min(8, t("auth.reset.errors.min") || "Mínimo 8 caracteres.")
            .matches(/[A-Z]/, t("auth.reset.errors.upper") || "Incluye al menos una letra mayúscula (A–Z).")
            .matches(/[a-z]/, t("auth.reset.errors.lower") || "Incluye al menos una letra minúscula (a–z).")
            .matches(/\d/, t("auth.reset.errors.digit") || "Incluye al menos un número (0–9).")
            // símbolo que NO sea espacio: [^\w\s] (evita que un espacio cuente como ‘especial’)
            .matches(/[^\w\s]/, t("auth.reset.errors.symbol") || "Incluye al menos un símbolo (p. ej., !@#$%&*)."),
        confirmPassword: Yup.string()
            .required(t("auth.errors.required") || "Campo obligatorio")
            .oneOf([Yup.ref("password")], t("auth.errors.password_mismatch") || "Las contraseñas no coinciden"),
    });


    const onSubmit = async (values, { setSubmitting, setErrors, setFieldValue }) => {
        setServerError("");
        try {
            if (!token) {
                setServerError(t("auth.reset.errors.tokenMissing") || "Token ausente. Vuelve a solicitar el enlace de recuperación.");
                setSubmitting(false);
                return;
            }
            if (!values.recaptchaToken) {
                setFieldValue("_showCaptcha", true, false);
                setSubmitting(false);
                setTimeout(() => captchaBoxRef.current?.scrollIntoView({ behavior: "smooth", block: "center" }), 0);
                return;
            }

            const resp = await fetch(`${API}/password/reset`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    token,
                    password: values.password,
                    recaptcha_token: values.recaptchaToken,
                }),
            });

            const data = await resp.json();
            console.log(data)
            if (!resp.ok) {
                recaptchaRef.current?.reset();
                setFieldValue("recaptchaToken", "", false);
                setFieldValue("_showCaptcha", true, false);

                if (data?.field === "password") {
                    setErrors({ password: data.message || t("auth.reset.errors.generic") || "No se pudo cambiar la contraseña" });
                } else {
                    setServerError(data.message || t("auth.reset.errors.generic") || "No se pudo cambiar la contraseña");
                }
                setSubmitting(false);
                return;
            }

            setSuccessMsg(t("auth.reset.success") || "Tu contraseña ha sido actualizada. Ya puedes iniciar sesión.");
            setTimeout(() => {
                navigate("/", {
                    state: {
                        openAuthModal: true,   // 🔔 ajusta el nombre a tu prop real
                        authTab: "login"       // opcional: si tu modal tiene pestañas
                    },
                    replace: true
                });
            }, 2500);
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
     .auth-bg {
       min-height: 100vh;
       width: 100%;
       background-color: var(--bs-primary);
    
       background-image: url('${huellas}');
       background-repeat: no-repeat;
       background-position: center;
       background-size: cover; 
     
       position: relative;
     }
     .auth-bg::before {
       content: "";
       position: absolute;
       inset: 0;
       background: rgba(0,0,0,0.05); /* leve oscurecido; ajusta o elimina */
       pointer-events: none;
     }
     

     .auth-logo {
       display: block;
       filter: drop-shadow(0 2px 8px rgba(0,0,0,.2));
     }
     .auth-logo--mobile {
       max-height: 80px;   /* según pediste en móvil */
     }
     .auth-logo--desktop {
       max-height: 160px;  /* “bien grande” en escritorio; ajusta a gusto */
     }
      `}</style>
            <div className="auth-bg d-flex justify-content-center align-items-center">
                <section className="w-100 d-flex flex-column align-items-center justify-content-center">
                    {/* Logo en móvil (arriba del formulario) */}
                    <img
                        src={logo}
                        alt="Azoopta"
                        className="d-lg-none mb-3 auth-logo auth-logo--mobile img-fluid"
                    />

                    <div className="card shadow-sm rounded-4 p-4" style={{ maxWidth: 480, width: "100%" }}>
                        <h4 className="mb-2 fw-bold text-center">
                            {t("auth.reset.title") || "Restablecer contraseña"}
                        </h4>
                        <p className="text-muted text-center mb-4">
                            {t("auth.reset.description") || "Crea tu nueva contraseña segura."}
                        </p>

                        {serverError && <div className="alert alert-danger">{serverError}</div>}
                        {successMsg ? (
                            <div className="alert alert-success">{successMsg}</div>
                        ) : (
                            <Formik initialValues={initialValues} validationSchema={schema} onSubmit={onSubmit} validateOnMount>
                                {({ values, setFieldValue, isValid, isSubmitting, ...formik }) => (
                                    <Form noValidate>
                                        <AutoShowCaptcha isValid={isValid} values={values} setFieldValue={setFieldValue} />

                                        {/* Nueva contraseña + ojito */}
                                        <div className="mb-3">
                                            <label className="form-label">{t("auth.reset.newPassword") || "Nueva contraseña"}</label>
                                            <Field name="password">
                                                {({ field }) => (
                                                    <div className="input-group">
                                                        <input
                                                            {...field}
                                                            type={showPwd ? "text" : "password"}
                                                            className="form-control"
                                                            autoComplete="new-password"
                                                        />
                                                        <button
                                                            type="button"
                                                            className="btn btn-outline-primary"
                                                            onClick={() => setShowPwd(v => !v)}
                                                            aria-label={showPwd ? "Ocultar contraseña" : "Mostrar contraseña"}
                                                            aria-pressed={showPwd}
                                                        >
                                                            <i className={`fa-regular ${showPwd ? "fa-eye-slash" : "fa-eye"}`} />
                                                        </button>
                                                    </div>
                                                )}
                                            </Field>
                                            <ErrorMessage name="password" component={ErrorComponent} />
                                        </div>

                                        {/* Confirmar + ojito */}
                                        <div className="mb-3">
                                            <label className="form-label">{t("auth.reset.confirmPassword") || "Confirmar contraseña"}</label>
                                            <Field name="confirmPassword">
                                                {({ field }) => (
                                                    <div className="input-group">
                                                        <input
                                                            {...field}
                                                            type={showConfirm ? "text" : "password"}
                                                            className="form-control"
                                                            autoComplete="new-password"
                                                        />
                                                        <button
                                                            type="button"
                                                            className="btn btn-outline-primary"
                                                            onClick={() => setShowConfirm(v => !v)}
                                                            aria-label={showConfirm ? "Ocultar confirmación" : "Mostrar confirmación"}
                                                            aria-pressed={showConfirm}
                                                        >
                                                            <i className={`fa-regular ${showConfirm ? "fa-eye-slash" : "fa-eye"}`} />
                                                        </button>
                                                    </div>
                                                )}
                                            </Field>
                                            <ErrorMessage name="confirmPassword" component={ErrorComponent} />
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
                                                {t("auth.reset.submit") || "Cambiar contraseña"}
                                            </button>
                                        </div>
                                    </Form>
                                )}
                            </Formik>
                        )}
                    </div>

                    {/* Logo en escritorio (debajo del formulario, grande) */}
                    <img
                        src={logo}
                        alt="Azoopta"
                        className="d-none d-lg-block mt-4 auth-logo auth-logo--desktop img-fluid"
                    />
                    <footer className="text-center mt-3 text-white small">
                        © {new Date().getFullYear()} Azoopta. Todos los derechos reservados.
                    </footer>
                </section>
            </div>
        </>
    );

};

export default PasswordReset;
