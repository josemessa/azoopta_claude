import React, { useEffect, useRef, useState } from "react";
import { Formik, Field, Form, ErrorMessage } from "formik";
import * as Yup from "yup";
import ErrorComponent from "../ErrorComponent/ErrorComponent";
import PasswordFields from "../../common/PasswordFields";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import PhoneInputField from "../../common/PhoneInput";
import { isValidPhoneNumber } from "react-phone-number-input";
import AddressSection from "../../common/AddressSection";
import { GoogleMap, Marker } from "@react-google-maps/api";
import ReCAPTCHA from "react-google-recaptcha";
import { Modal } from "react-bootstrap";
import TermsShelters from "../../common/TermsShelters";
import azooptaLogo from "../../assets/azoopta_con_logo.png";
import logo from "../../assets/azoopta_con_logo_light.png"
import huellas from "../../assets/huellas3.webp"

const RECAPTCHA_SITE_KEY = import.meta.env.VITE_RECAPTCHA_SITE_KEY;
const API = import.meta.env.VITE_API_URL;

const focusFirstError = (errors) => {
  const fieldName = Object.keys(errors || {})[0];
  if (!fieldName) return;
  const el = document.querySelector(`[name="${fieldName}"]`);
  if (el && typeof el.focus === "function") el.focus();
};

/* ---------- Utilidades CP↔Provincia (España) ---------- */
const norm = (s = "") =>
  s.toString().normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

const ES_CP_PROVINCES = {
  "01": "Álava", "02": "Albacete", "03": "Alicante", "04": "Almería", "05": "Ávila",
  "06": "Badajoz", "07": "Illes Balears", "08": "Barcelona", "09": "Burgos", "10": "Cáceres",
  "11": "Cádiz", "12": "Castellón", "13": "Ciudad Real", "14": "Córdoba", "15": "A Coruña",
  "16": "Cuenca", "17": "Girona", "18": "Granada", "19": "Guadalajara", "20": "Gipuzkoa",
  "21": "Huelva", "22": "Huesca", "23": "Jaén", "24": "León", "25": "Lleida", "26": "La Rioja",
  "27": "Lugo", "28": "Madrid", "29": "Málaga", "30": "Murcia", "31": "Navarra", "32": "Ourense",
  "33": "Asturias", "34": "Palencia", "35": "Las Palmas", "36": "Pontevedra", "37": "Salamanca",
  "38": "Santa Cruz de Tenerife", "39": "Cantabria", "40": "Segovia", "41": "Sevilla",
  "42": "Soria", "43": "Tarragona", "44": "Teruel", "45": "Toledo", "46": "València",
  "47": "Valladolid", "48": "Bizkaia", "49": "Zamora", "50": "Zaragoza", "51": "Ceuta", "52": "Melilla",
};

const provinceMatchesPostal = (postalCode, province) => {
  if (!postalCode || !/^\d{5}$/.test(postalCode)) return true;
  const expected = ES_CP_PROVINCES[postalCode.slice(0, 2)];
  if (!expected) return true;
  return norm(province).includes(norm(expected));
};

const numTransform = (value, originalValue) =>
  originalValue === "" || originalValue === null ? undefined : value;

/** Muestra el captcha automáticamente cuando el form está listo */
function AutoShowCaptcha({ geocodeStatus, isValid, values, setFieldValue }) {
  useEffect(() => {
    if (
      geocodeStatus === "ok" &&
      isValid &&
      values.acceptedTerms &&
      !values.recaptchaToken &&
      !values._showCaptcha
    ) {
      setFieldValue("_showCaptcha", true, false);
    }
  }, [geocodeStatus, isValid, values.acceptedTerms, values.recaptchaToken, values._showCaptcha, setFieldValue]);
  return null;
}

const RegisterPageComponent = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const recaptchaRef = useRef(null);
  const [geoError, setGeoError] = React.useState("");
  const [showTerms, setShowTerms] = React.useState(false);
  const [geocodeStatus, setGeocodeStatus] = React.useState("idle");
  const [successMessage, setSuccessMessage] = React.useState("");
  const captchaBoxRef = useRef(null);

  const initialValuesForm = {
    destination: "",
    companyName: "",
    cif: "",
    socialReason: "",
    entityEmail: "",
    entityPhone: "",
    country: "ES",
    street: "",
    streetNumber: "",
    postalCode: "",
    city: "",
    province: "",
    provinceCode: "",
    fullAddress: "",
    latitude: "",
    longitude: "",
    placeId: "",
    password: "",
    confirmPassword: "",
    managerName: "",
    managerSurname: "",
    managerEmail: "",
    managerPhone: "",
    recaptchaToken: "",     // token que enviaremos como recaptcha_token
    acceptedTerms: false,
    _showCaptcha: false,    // control interno para renderizar el widget
  };

  // ¡OJO! Quitamos recaptchaToken de Yup.
  const registerSchema = Yup.object({
    destination: Yup.string().required(t("register.errors.required")),
    companyName: Yup.string().required(t("register.errors.required")),
    cif: Yup.string()
      .required(t("register.errors.required"))
      .matches(/^([A-Z]\d{7}[A-Z0-9]|[0-9]{8}[A-Z]|[XYZ]\d{7}[A-Z])$/, t("register.errors.invalid_cif")),
    socialReason: Yup.string().required(t("register.errors.required")),
    entityEmail: Yup.string().required(t("register.errors.required")).email(t("register.errors.email")),
    entityPhone: Yup.string()
      .required(t("register.errors.required"))
      .test("valid-phone", t("register.errors.phone_format"), (v) => isValidPhoneNumber(v || "")),
    street: Yup.string().required(t("register.errors.required_street")),
    streetNumber: Yup.string().nullable(),
    postalCode: Yup.string().nullable().test("cp", t("register.errors.invalid_postal"), (v) => !v || /^\d{5}$/.test(v)),
    latitude: Yup.number().transform(numTransform).typeError(t("register.errors.required_coords_lat")).required(t("register.errors.required_coords_lat")),
    longitude: Yup.number().transform(numTransform).typeError(t("register.errors.required_coords_lng")).required(t("register.errors.required_coords_lng")),
    password: Yup.string()
      .required(t("register.errors.required"))
      .matches(/^(?=.*[0-9])(?=.*[a-z])(?=.*[A-Z])(?=.*[^A-Za-z0-9]).{8,}$/, t("register.errors.password_weak")),
    confirmPassword: Yup.string().oneOf([Yup.ref("password"), null], t("register.errors.password_mismatch")).required(t("register.errors.required")),
    managerName: Yup.string().required(t("register.errors.required")),
    managerSurname: Yup.string().required(t("register.errors.required")),
    managerEmail: Yup.string().required(t("register.errors.required")).email(t("register.errors.email")),
    managerPhone: Yup.string()
      .required(t("register.errors.required"))
      .test("valid-phone", t("register.errors.phone_format"), (v) => isValidPhoneNumber(v || "")),
    acceptedTerms: Yup.bool()
      .oneOf([true], t("register.errors.must_accept_terms") || "Debes aceptar las Condiciones de Uso."),
  });

  const validate = (values) => {
    const errors = {};
    if (geocodeStatus !== "ok") {
      errors.fullAddress = t("profile.errors.address_not_verified") || "La dirección no está verificada.";
    }
    if (values.postalCode && values.province && !provinceMatchesPostal(values.postalCode, values.province)) {
      const msg = t("profile.errors.postal_province_mismatch") || "El código postal no corresponde con la provincia seleccionada.";
      errors.province = msg;
      errors.postalCode = errors.postalCode || msg;
    }
    if (!values.city?.trim()) {
      errors.city = t("register.errors.required_city") || "Ciudad requerida (valida la dirección).";
    }
    if (!values.province?.trim()) {
      errors.province = errors.province || t("register.errors.required_province") || "Provincia requerida (valida la dirección).";
    }
    return errors;
  };

  const onSubmit = async (values, { setSubmitting, setErrors, setFieldValue }) => {
    try {
      // Seguridad extra: si no hay token aún, mostramos el captcha y no enviamos
      if (!values.recaptchaToken) {
        setFieldValue("_showCaptcha", true, false);
        setSubmitting(false);
        setTimeout(() => captchaBoxRef.current?.scrollIntoView({ behavior: "smooth", block: "center" }), 0);
        return;
      }

      const payload = {
        agency_type: values.destination,
        name: values.companyName,
        social_name: values.socialReason,
        email: values.entityEmail,
        phone: values.entityPhone,
        cif: values.cif,
        full_address: values.fullAddress || "",
        street: values.street || "",
        street_number: values.streetNumber || "",
        postal_code: values.postalCode || "",
        city: values.city || "",
        province: values.province || "",
        province_code: values.provinceCode || null,
        location: {
          type: "Point",
          coordinates: [Number(values.longitude), Number(values.latitude)], // [lng, lat]
        },
        password: values.password,
        manager_name: values.managerName,
        manager_surname: values.managerSurname,
        manager_email: values.managerEmail,
        manager_phone: values.managerPhone,
        // 👇 tu nombre de siempre:
        recaptcha_token: values.recaptchaToken,
        accepted_terms: !!values.acceptedTerms,
      };

      const response = await fetch(`${API}/entity/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        recaptchaRef.current?.reset();
        setFieldValue("recaptchaToken", "", false);
        setFieldValue("_showCaptcha", true, false);
        const field = data.field || "entityEmail";
        const errs = { [field]: data.message || t("register.errors.invalid_credentials") };
        setErrors(errs);
        focusFirstError(errs);
      } else {
        setSuccessMessage(t("register.success_message"));
        setTimeout(() => navigate("/"), 4000);
      }
    } catch (error) {
      recaptchaRef.current?.reset();
      setFieldValue("recaptchaToken", "", false);
      setFieldValue("_showCaptcha", true, false);
      const errs = { submit: t("register.errors.generic") || "Ha ocurrido un error." };
      setErrors(errs);
      focusFirstError(errs);
    } finally {
      setSubmitting(false);
    }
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
  top: 50%;               /* centrado vertical */
  left: 0;                /* pegado al lateral izquierdo */
  transform: translateY(-50%) rotate(-90deg);
  transform-origin: center;
  max-width: 600px;       /* controla tamaño horizontal */
  height: auto;
  z-index: 2;
  }
  .auth-logo--mobile { max-height: 80px; }
  `}</style>

      <section className="d-flex justify-content-center align-items-center position-relative min-vh-100 pt-3">
        {/* Fondo */}
        <div className="bg-register" style={{ backgroundImage: `url(${huellas})` }} />

        {/* Logo rotado en el margen izquierdo */}
        <img
          src={logo}
          alt="Azoopta"
          className="auth-logo-vertical "
        />
        <div style={{ zIndex: 2, width: "100%", maxWidth: "760px" }}>
          <img
            src={logo}
            alt="Azoopta"
            className="d-lg-none mb-2 auth-logo auth-logo--mobile img-fluid"
          />
          <div className="card shadow-sm rounded-4 p-3" style={{ width: "100%", maxWidth: "760px" }}>
            {successMessage ? (
              <div className="alert alert-success text-center">{successMessage}</div>
            ) : (
              <Formik
                initialValues={initialValuesForm}
                validationSchema={registerSchema}
                validate={validate}
                onSubmit={onSubmit}
                autoComplete="off"
                validateOnMount
              >
                {({ values, setFieldValue, setFieldTouched, isValid, isSubmitting, ...formik }) => {
                  const hasCoords =
                    Number.isFinite(Number(values.latitude)) &&
                    Number.isFinite(Number(values.longitude));

                  const center = hasCoords
                    ? { lat: Number(values.latitude), lng: Number(values.longitude) }
                    : { lat: 40.4168, lng: -3.7038 }; // fallback

                  const mapContainerStyle = { width: "100%", height: 200, borderRadius: "12px" };

                  return (
                    <Form noValidate>
                      {/* Auto-mostrar captcha cuando el form esté listo */}
                      <AutoShowCaptcha
                        geocodeStatus={geocodeStatus}
                        isValid={isValid}
                        values={values}
                        setFieldValue={setFieldValue}
                      />

                      {/* Cabecera */}
                      <div className="text-center mb-2">
                        <div className="d-flex justify-content-center align-items-center gap-2">
                          <h4 className="fw-bold mb-0">
                            {t("register.welcome")} <span className="text-primary">Azoopta</span>
                          </h4>
                        </div>
                        <small className="text-muted">{t("register.description")}</small>
                      </div>

                      {/* Tipo de entidad */}
                      <div className="row g-1 mb-2">
                        <div className="col-md-4 offset-md-4">
                          <div className="mt-2 mb-1">
                            <label className="form-label fw-semibold text-uppercase text-primary">{t("register.entity_data")}</label>
                          </div>
                          <Field name="destination" as="select" className="form-select form-select-sm">
                            <option value="">{t("register.select")}</option>
                            <option value="association">{t("register.options.association")}</option>
                            <option value="foundation">{t("register.options.foundation")}</option>
                            <option value="municipal">{t("register.options.municipal")}</option>
                            <option value="other">{t("register.options.other")}</option>
                          </Field>
                          <ErrorMessage name="destination" component={ErrorComponent} />
                        </div>
                      </div>

                      {/* Datos de la entidad */}
                      <div className="row g-1 mb-2">
                        <div className="col-md-8">
                          <label className="form-label">{t("register.entity_name")}</label>
                          <Field name="companyName" type="text" className="form-control form-control-sm" />
                          <ErrorMessage name="companyName" component={ErrorComponent} />
                        </div>
                        <div className="col-md-4">
                          <label className="form-label">{t("register.social_reason")}</label>
                          <Field name="socialReason" type="text" className="form-control form-control-sm" />
                          <ErrorMessage name="socialReason" component={ErrorComponent} />
                        </div>
                      </div>

                      <div className="row g-1 mb-2">
                        <div className="col-md-4">
                          <label className="form-label">{t("register.cif")}</label>
                          <Field name="cif" type="text" className="form-control form-control-sm" />
                          <ErrorMessage name="cif" component={ErrorComponent} />
                        </div>
                        <div className="col-md-4">
                          <PhoneInputField name="entityPhone" label={t("register.entity_phone")} />
                        </div>
                        <div className="col-md-4">
                          <label className="form-label">{t("register.entity_email")}</label>
                          <Field name="entityEmail" type="email" className="form-control form-control-sm" />
                          <ErrorMessage name="entityEmail" component={ErrorComponent} />
                        </div>
                      </div>

                      {/* Dirección validable */}
                      <AddressSection setGeocodeStatus={setGeocodeStatus} setGeoError={setGeoError} />
                      {(geoError || geocodeStatus === "error") && (
                        <div className="text-danger small mt-2">
                          {geoError || t("profile.errors.address_not_verified") || "La dirección no está verificada."}
                        </div>
                      )}

                      {/* Mapa SOLO cuando geocodeStatus === 'ok' */}
                      {geocodeStatus === "ok" && hasCoords && (
                        <div className="card border-0 shadow-sm rounded-4 mt-2">
                          <div className="card-body p-2">
                            <div className="mb-1 fw-semibold">{t("profile.location") || "Ubicación"}</div>
                            <GoogleMap
                              mapContainerStyle={mapContainerStyle}
                              center={center}
                              zoom={16}
                              options={{
                                disableDefaultUI: true,
                                zoomControl: true,
                                draggable: false,
                                scrollwheel: false,
                                disableDoubleClickZoom: true,
                                gestureHandling: "none",
                              }}
                            >
                              <Marker position={center} />
                            </GoogleMap>
                            <small className="text-muted d-block mt-2">
                              {values.fullAddress ||
                                `${values.street || ""} ${values.streetNumber || ""}, ${values.postalCode || ""} ${values.city || ""}`}
                            </small>
                          </div>
                        </div>
                      )}

                      {/* Hidden auxiliares */}
                      <Field type="hidden" name="city" />
                      <Field type="hidden" name="province" />
                      <Field type="hidden" name="provinceCode" />
                      <Field type="hidden" name="fullAddress" />
                      <Field type="hidden" name="latitude" />
                      <Field type="hidden" name="longitude" />
                      <Field type="hidden" name="placeId" />

                      {/* Responsable */}
                      <div className="mt-2 mb-1">
                        <label className="form-label fw-semibold text-uppercase text-primary">{t("register.manager_data")}</label>
                      </div>
                      <div className="row g-1 mb-2">
                        <div className="col-md-3">
                          <label className="form-label">{t("register.manager_name")}</label>
                          <Field name="managerName" type="text" className="form-control form-control-sm" />
                          <ErrorMessage name="managerName" component={ErrorComponent} />
                        </div>
                        <div className="col-md-3">
                          <label className="form-label">{t("register.manager_surname")}</label>
                          <Field name="managerSurname" type="text" className="form-control form-control-sm" />
                          <ErrorMessage name="managerSurname" component={ErrorComponent} />
                        </div>
                        <div className="col-md-3">
                          <label className="form-label">{t("register.manager_email")}</label>
                          <Field name="managerEmail" type="email" className="form-control form-control-sm" />
                          <ErrorMessage name="managerEmail" component={ErrorComponent} />
                        </div>
                        <div className="col-md-3">
                          <PhoneInputField name="managerPhone" label={t("register.manager_phone")} />
                        </div>
                      </div>

                      {/* Password */}
                      <div className="my-2">
                        <PasswordFields />
                      </div>

                      {/* Aceptación de Condiciones */}
                      <div className="form-check my-2 d-flex justify-content-center align-items-center gap-2">
                        <Field
                          id="acceptedTerms"
                          name="acceptedTerms"
                          type="checkbox"
                          className="form-check-input"
                        />
                        <label className="form-check-label mb-0" htmlFor="acceptedTerms">
                          {t("register.i_accept") || "He leído y acepto"}
                        </label>
                        <button
                          type="button"
                          className="btn btn-link p-0 align-baseline"
                          onClick={() => setShowTerms(true)}
                          aria-controls="terms-modal"
                          aria-expanded={showTerms ? "true" : "false"}
                        >
                          {t("register.terms_title") || "las Condiciones de Uso para Protectoras"}
                        </button>
                      </div>
                      <ErrorMessage name="acceptedTerms" component={ErrorComponent} />

                      {/* reCAPTCHA: solo cuando el form está listo */}
                      {values._showCaptcha && (
                        <div className="my-2 d-flex justify-content-center" ref={captchaBoxRef}>
                          <ReCAPTCHA
                            ref={recaptchaRef}
                            sitekey={RECAPTCHA_SITE_KEY}
                            onChange={(token) => {
                              setFieldValue("recaptchaToken", token || "", false);
                            }}
                            onExpired={() => {
                              // si caduca, lo mostramos de nuevo y deshabilitamos el botón
                              setFieldValue("recaptchaToken", "", false);
                              setFieldValue("_showCaptcha", true, false);
                            }}
                          />
                        </div>
                      )}

                      {/* Submit */}
                      <div className="d-flex justify-content-center align-items-center gap-4">
                        <button
                          type="submit"
                          className="btn btn-warning  px-4 py-1"
                          onClick={(e) => {
                            e.preventDefault();
                            // si no aceptó términos o hay errores -> marcar todos los campos como tocados
                            if (!values.acceptedTerms || !isValid || geocodeStatus !== "ok") {
                              Object.keys(values).forEach((f) => formik.setFieldTouched(f, true, true));
                              return;
                            }
                            // si no hay token -> mostrar captcha y hacer scroll
                            if (!values.recaptchaToken) {
                              setFieldValue("_showCaptcha", true, false);
                              setTimeout(() => captchaBoxRef.current?.scrollIntoView({ behavior: "smooth", block: "center" }), 0);
                              return;
                            }
                            // todo correcto -> enviar
                            formik.submitForm();
                          }}
                        >
                          {t("register.submit")}
                        </button>
                        <a href="/">{t("back.home")}</a>
                      </div>

                      {/* Modal Términos */}
                      <Modal
                        id="terms-modal"
                        show={showTerms}
                        onHide={() => setShowTerms(false)}
                        size="lg"
                        centered
                        scrollable
                      >
                        <Modal.Header closeButton>
                          <Modal.Title>
                            <img
                              src={azooptaLogo}
                              alt="Azoopta"
                              style={{ height: "40px", width: "auto" }}
                            />
                          </Modal.Title>
                        </Modal.Header>
                        <Modal.Body>
                          <TermsShelters
                            orgName="Azoopta"
                            lastUpdated="20/09/2025"
                            showAccept={false}
                          />
                        </Modal.Body>
                        <Modal.Footer>
                          <button
                            type="button"
                            className="btn btn-outline-secondary"
                            onClick={() => setShowTerms(false)}
                          >
                            {t("common.close") || "Cerrar"}
                          </button>
                          <button
                            type="button"
                            className="btn btn-primary"
                            onClick={() => {
                              setFieldValue("acceptedTerms", true);
                              setShowTerms(false);
                            }}
                          >
                            {t("register.accept_terms") || "Acepto las condiciones"}
                          </button>
                        </Modal.Footer>
                      </Modal>
                    </Form>
                  );
                }}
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

export default RegisterPageComponent;
