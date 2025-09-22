import React, { useEffect, useMemo, useRef, useState } from "react";
import { Formik, Form, Field, ErrorMessage } from "formik";
import * as Yup from "yup";
import ReCAPTCHA from "react-google-recaptcha";
import ErrorComponent from "../components/ErrorComponent/ErrorComponent";
import { useNavigate, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";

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
            .matches(
                /^(?=.*[0-9])(?=.*[a-z])(?=.*[A-Z])(?=.*[^A-Za-z0-9]).{8,}$/,
                t("auth.reset.errors.weakPassword") || "Contraseña poco segura"
            ),
        confirmPassword: Yup.string()
            .oneOf([Yup.ref("password"), null], t("auth.errors.password_mismatch") || "Las contraseñas no coinciden")
            .required(t("auth.errors.required") || "Campo obligatorio"),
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
        <section className="d-flex justify-content-center align-items-center" style={{ minHeight: "80vh" }}>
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

                                <div className="mb-3">
                                    <label className="form-label">{t("auth.reset.newPassword") || "Nueva contraseña"}</label>
                                    <Field name="password" type="password" className="form-control" autoComplete="new-password" />
                                    <ErrorMessage name="password" component={ErrorComponent} />
                                </div>

                                <div className="mb-3">
                                    <label className="form-label">{t("auth.reset.confirmPassword") || "Confirmar contraseña"}</label>
                                    <Field name="confirmPassword" type="password" className="form-control" autoComplete="new-password" />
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
                                        {t("auth.reset.submit") || "Cambiar contraseña"}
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

export default PasswordReset;
