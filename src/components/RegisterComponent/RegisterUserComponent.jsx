import React, { useEffect, useRef, useState } from "react";
import { Country, State, City } from "country-state-city";
import { Formik, Field, Form, ErrorMessage } from "formik";
import * as Yup from "yup";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import PhoneInputField from "../../common/PhoneInput";
import PasswordFields from "../../common/PasswordFields";
import ErrorComponent from "../ErrorComponent/ErrorComponent";
import { isValidPhoneNumber } from "react-phone-number-input";
import ProvinceMunicipalitySelect from "../../common/ProvinceMunicipalitySelect";
import ReCAPTCHA from "react-google-recaptcha";
import { Modal } from "react-bootstrap";
import azooptaLogo from "../../assets/azoopta_con_logo.png";
import TermsUsers from "../../common/TermsUsers";
import logo from "../../assets/azoopta_con_logo_light.png";
import huellas from "../../assets/huellas3.webp";

const API = import.meta.env.VITE_API_URL;
const RECAPTCHA_SITE_KEY = import.meta.env.VITE_RECAPTCHA_SITE_KEY;

function AutoShowCaptcha({ values, isValid, setFieldValue }) {
  useEffect(() => {
    if (
      isValid &&
      values.acceptedTerms &&
      !values.recaptchaToken &&
      !values._showCaptcha
    ) {
      setFieldValue("_showCaptcha", true, false);
    }
  }, [isValid, values.acceptedTerms, values.recaptchaToken, values._showCaptcha, setFieldValue]);
  return null;
}

const RegisterUserComponent = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [countries, setCountries] = useState([]);
  const [states, setStates] = useState([]);
  const [cities, setCities] = useState([]);
  const [successMessage, setSuccessMessage] = useState("");
  const [showTerms, setShowTerms] = useState(false);
  const captchaBoxRef = useRef(null);
  const recaptchaRef = useRef(null);

  const europeanCountryCodes = [
    "AL", "AD", "AM", "AT", "AZ", "BY", "BE", "BA", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", "GE", "DE", "GR", "HU", "IS", "IE", "IT", "KZ", "XK", "LV", "LI", "LT", "LU", "MT", "MD", "MC", "ME", "NL", "MK", "NO", "PL", "PT", "RO", "RU", "SM", "RS", "SK", "SI", "ES", "SE", "CH", "TR", "UA", "GB", "VA",
  ];

  useEffect(() => {
    const allCountries = Country.getAllCountries();
    const europeanCountries = allCountries
      .filter((c) => europeanCountryCodes.includes(c.isoCode))
      .sort((a, b) => {
        if (a.isoCode === "ES") return -1;
        if (b.isoCode === "ES") return 1;
        return a.name.localeCompare(b.name);
      });
    setCountries(europeanCountries);
  }, []);

  const initialValues = {
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    street: "",
    postalCode: "",
    country: "",
    province: "",
    city: "",
    password: "",
    confirmPassword: "",
    recaptchaToken: "",
    acceptedTerms: false,
    _showCaptcha: false,
    submit: "", // para errores globales
  };

  const registerSchema = Yup.object({
    firstName: Yup.string().required(t("register.errors.required")),
    lastName: Yup.string().required(t("register.errors.required")),
    email: Yup.string().required(t("register.errors.required")).email(t("register.errors.email")),
    phone: Yup.string()
      .required(t("register.errors.required"))
      .test("is-valid-phone", t("register.errors.phone_format"), (v) => isValidPhoneNumber(v || "")),
    street: Yup.string().required(t("register.errors.required")),
    postalCode: Yup.string().required(t("register.errors.required")).matches(/^\d{5}$/, t("register.errors.invalid_postal")),
    country: Yup.string().required(t("register.errors.required")),
    province: Yup.string().required(t("register.errors.required")),
    city: Yup.string().required(t("register.errors.required")),
    password: Yup.string()
      .required(t("register.errors.required"))
      .matches(/^(?=.*[0-9])(?=.*[a-z])(?=.*[A-Z])(?=.*[^A-Za-z0-9]).{8,}$/, t("register.errors.password_weak")),
    confirmPassword: Yup.string()
      .oneOf([Yup.ref("password"), null], t("register.errors.password_mismatch"))
      .required(t("register.errors.required")),
    acceptedTerms: Yup.bool().oneOf([true], t("register.errors.must_accept_terms") || "Debes aceptar las Condiciones de Uso."),
  });

  const onSubmit = async (values, { setSubmitting, setErrors, setFieldValue }) => {
    try {
      if (!values.recaptchaToken) {
        setFieldValue("_showCaptcha", true, false);
        setSubmitting(false);
        setTimeout(() => captchaBoxRef.current?.scrollIntoView({ behavior: "smooth", block: "center" }), 0);
        return;
      }

      const response = await fetch(`${API}/user/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...values,
          recaptcha_token: values.recaptchaToken,
          accepted_terms: !!values.acceptedTerms,
          accepted_terms_at: values.acceptedTerms ? new Date().toISOString() : null,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        recaptchaRef.current?.reset();
        setFieldValue("recaptchaToken", "", false);
        setFieldValue("_showCaptcha", true, false);

        const msg = data.message || data.error || t("register.errors.invalid_credentials");

        // 🔥 Caso específico: backend devuelve 422 por palabras inapropiadas
        if (response.status === 422 || data.code === "BAD_WORDS_DETECTED") {
          setErrors({ submit: msg });
          return;
        }

        // 🟠 Otros errores → mensaje genérico
        setErrors({ submit: msg });
      } else {
        // ✅ Registro exitoso
        setSuccessMessage(t("register.success_message") || "Registro completado con éxito");
        setTimeout(() => navigate("/"), 4000); // redirigir tras 4s
      }


    } catch (error) {
      recaptchaRef.current?.reset();
      setFieldValue("recaptchaToken", "", false);
      setFieldValue("_showCaptcha", true, false);
      setErrors({ submit: t("register.errors.server_error") || "Error del servidor." });
    } finally {
      setSubmitting(false);
    }
  };

  const handleCountryChange = (e, setFieldValue) => {
    const code = e.target.value;
    setFieldValue("country", code);
    setFieldValue("province", "");
    setFieldValue("city", "");
    setStates(State.getStatesOfCountry(code));
    setCities([]);
  };

  const handleStateChange = (e, setFieldValue, country) => {
    const code = e.target.value;
    setFieldValue("province", code);
    setFieldValue("city", "");
    setCities(City.getCitiesOfState(country, code));
  };

  return (
    <>
      <style jsx="true">{`
        .bg-register {
          background-color: var(--bs-primary);
          background-size: cover;
          background-position: center;
          background-repeat: no-repeat;
          position: absolute;
          inset: 0;
          z-index: 1;
        }
        .auth-logo-vertical {
          position: absolute;
          top: 50%;
          left: 0;
          transform: translateY(-50%) rotate(-90deg);
          transform-origin: center;
          max-width: 600px;
          height: auto;
          z-index: 2;
        }
        .auth-logo--mobile { max-height: 80px; }
      `}</style>

      <section className="d-flex justify-content-center align-items-center position-relative min-vh-100 pt-3">
        <div className="bg-register" style={{ backgroundImage: `url(${huellas})` }} />
        <img src={logo} alt="Azoopta" className="auth-logo-vertical" />
        <div style={{ zIndex: 2, width: "100%", maxWidth: "760px" }}>
          <img src={logo} alt="Azoopta" className="d-lg-none mb-2 auth-logo auth-logo--mobile img-fluid" />
          <div className="card shadow-sm rounded-4 px-4 py-3">
            {successMessage ? (
              <div className="alert alert-success text-center">{successMessage}</div>
            ) : (
              <Formik initialValues={initialValues} validationSchema={registerSchema} onSubmit={onSubmit} validateOnMount>
                {({ setFieldValue, values, isValid, isSubmitting, submitForm }) => (
                  <Form>
                    <AutoShowCaptcha values={values} isValid={isValid} setFieldValue={setFieldValue} />

                    <div className="text-center mb-3">
                      <h2 className="fw-bold mb-0">
                        {t("register.welcome")} <span className="text-primary">Azoopta</span>
                      </h2>
                      <small className="text-muted">{t("register.description_user")}</small>
                    </div>

                    {/* Nombre y Apellido */}
                    <div className="row g-2 mb-2">
                      <div className="col-md-6">
                        <label className="form-label">{t("register.name")}</label>
                        <Field name="firstName" type="text" className="form-control" />
                        <ErrorMessage name="firstName" component={ErrorComponent} />
                      </div>
                      <div className="col-md-6">
                        <label className="form-label">{t("register.surname")}</label>
                        <Field name="lastName" type="text" className="form-control" />
                        <ErrorMessage name="lastName" component={ErrorComponent} />
                      </div>
                    </div>

                    {/* Email y Teléfono */}
                    <div className="row g-2 mb-2">
                      <div className="col-md-6">
                        <label className="form-label">{t("register.email")}</label>
                        <Field name="email" type="email" className="form-control" />
                        <ErrorMessage name="email" component={ErrorComponent} />
                      </div>
                      <div className="col-md-6">
                        <PhoneInputField name="phone" label={t("register.phone")} />
                      </div>
                    </div>

                    {/* Dirección */}
                    <div className="row g-2 mb-2">
                      <div className="col-md-10">
                        <label className="form-label">{t("register.address")}</label>
                        <Field name="street" type="text" className="form-control" />
                        <ErrorMessage name="street" component={ErrorComponent} />
                      </div>
                      <div className="col-md-2">
                        <label className="form-label">{t("register.postal_code")}</label>
                        <Field name="postalCode" type="text" className="form-control" />
                        <ErrorMessage name="postalCode" component={ErrorComponent} />
                      </div>

                      <Field name="country">
                        {({ field, form }) => (
                          <div className="col-md-4">
                            <label className="form-label">{t("register.country")}</label>
                            <select {...field} className="form-select" onChange={(e) => handleCountryChange(e, form.setFieldValue)}>
                              <option value="">{t("register.select")}</option>
                              {countries.map((c) => (
                                <option key={c.isoCode} value={c.isoCode}>{c.name}</option>
                              ))}
                            </select>
                            <ErrorMessage name="country" component={ErrorComponent} />
                          </div>
                        )}
                      </Field>

                      <Field>
                        {({ form }) =>
                          form.values.country === "ES" ? (
                            <ProvinceMunicipalitySelect colSize="col-md-4" />
                          ) : (
                            <>
                              <Field name="province">
                                {({ field, form }) => (
                                  <div className="col-md-4">
                                    <label className="form-label">{t("register.caprovince")}</label>
                                    <select {...field} className="form-select" onChange={(e) => handleStateChange(e, form.setFieldValue, form.values.country)}>
                                      <option value="">{t("register.select")}</option>
                                      {states.map((s) => (
                                        <option key={s.isoCode} value={s.isoCode}>{s.name}</option>
                                      ))}
                                    </select>
                                    <ErrorMessage name="province" component={ErrorComponent} />
                                  </div>
                                )}
                              </Field>

                              <Field name="city">
                                {({ field }) => (
                                  <div className="col-md-4">
                                    <label className="form-label">{t("register.city")}</label>
                                    <select {...field} className="form-select">
                                      <option value="">{t("register.select")}</option>
                                      {cities.map((c) => (
                                        <option key={c.name} value={c.name}>{c.name}</option>
                                      ))}
                                    </select>
                                    <ErrorMessage name="city" component={ErrorComponent} />
                                  </div>
                                )}
                              </Field>
                            </>
                          )
                        }
                      </Field>
                    </div>

                    {/* Password */}
                    <PasswordFields />

                    {/* Términos */}
                    <div className="form-check my-2 d-flex justify-content-center align-items-center gap-2">
                      <Field id="acceptedTerms" name="acceptedTerms" type="checkbox" className="form-check-input" />
                      <label className="form-check-label mb-0" htmlFor="acceptedTerms">
                        {t("register.i_accept") || "He leído y acepto"}
                      </label>
                      <button type="button" className="btn btn-link p-0 align-baseline" onClick={() => setShowTerms(true)}>
                        {t("register.terms_title") || "las Condiciones de Uso"}
                      </button>
                    </div>
                    <ErrorMessage name="acceptedTerms" component={ErrorComponent} />

                    {/* Captcha */}
                    {values._showCaptcha && (
                      <div className="my-3 d-flex justify-content-center" ref={captchaBoxRef}>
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

                    {/* Error global */}
                    <ErrorMessage name="submit">
                      {(msg) => <div className="alert alert-danger text-center">{msg}</div>}
                    </ErrorMessage>

                    {/* Botones */}
                    <div className="d-flex justify-content-center align-items-center gap-5 mt-3">
                      <button
                        type="submit"
                        className="btn btn-warning px-4"
                        disabled={isSubmitting}
                        onClick={(e) => {
                          e.preventDefault();
                          if (!values.acceptedTerms || !isValid) return;
                          if (!values.recaptchaToken) {
                            setFieldValue("_showCaptcha", true, false);
                            setTimeout(() => captchaBoxRef.current?.scrollIntoView({ behavior: "smooth", block: "center" }), 0);
                            return;
                          }
                          submitForm();
                        }}
                      >
                        {t("register.submit")}
                      </button>
                      <a href="/">{t("back.home")}</a>
                    </div>

                    {/* Modal Términos */}
                    <Modal show={showTerms} onHide={() => setShowTerms(false)} size="lg" centered scrollable>
                      <Modal.Header closeButton>
                        <Modal.Title>
                          <img src={azooptaLogo} alt="Azoopta" style={{ height: "40px", width: "auto" }} />
                        </Modal.Title>
                      </Modal.Header>
                      <Modal.Body>
                        <TermsUsers orgName="Azoopta" lastUpdated="20/09/2025" showAccept={false} />
                      </Modal.Body>
                      <Modal.Footer>
                        <button type="button" className="btn btn-outline-secondary" onClick={() => setShowTerms(false)}>
                          {t("common.close") || "Cerrar"}
                        </button>
                        <button type="button" className="btn btn-primary" onClick={() => { setFieldValue("acceptedTerms", true); setShowTerms(false); }}>
                          {t("register.accept_terms") || "Acepto las condiciones"}
                        </button>
                      </Modal.Footer>
                    </Modal>
                  </Form>
                )}
              </Formik>
            )}
          </div>
          <footer className="text-center mt-3 text-white small">
            © {new Date().getFullYear()} Azoopta. Todos los derechos reservados.
          </footer>
        </div>
      </section>
    </>
  );
};

export default RegisterUserComponent;
