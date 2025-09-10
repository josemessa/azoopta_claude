import React from "react";
import { Formik, Field, Form, ErrorMessage } from "formik";
import * as Yup from "yup";
import ErrorComponent from "../ErrorComponent/ErrorComponent";
import PasswordFields from "../../common/PasswordFields";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import PhoneInputField from "../../common/PhoneInput";
import { isValidPhoneNumber } from "react-phone-number-input";
// ⬇️ Autocompletado Google (rellena dirección y coords)
import AddressAutocomplete from "../../common/AddressAutocomplete";
const API = import.meta.env.VITE_API_URL;

const RegisterPageComponent = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [successMessage, setSuccessMessage] = React.useState("");

  const initialValuesForm = {
    destination: "",
    companyName: "",
    cif: "",
    socialReason: "",
    entityEmail: "",
    entityPhone: "",
    country: "ES",

    // Campos de dirección (no visibles en UI, pero necesarios para el backend)
    street: "",
    streetNumber: "",
    postalCode: "",
    city: "",
    province: "",
    provinceCode: "",

    // Autocompletado Google
    fullAddress: "",
    latitude: "",
    longitude: "",

    password: "",
    confirmPassword: "",
    managerName: "",
    managerSurname: "",
    managerEmail: "",
    managerPhone: "",
  };

  const onSubmit = async (values, { setSubmitting, setErrors }) => {
    try {
      const response = await fetch(`${API}/entity/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });

      const data = await response.json();

      if (!response.ok) {
        const field = data.field || "entityEmail";
        setErrors({
          [field]: data.message || t("register.errors.invalid_credentials"),
        });
      } else {
        setSuccessMessage(t("register.success_message"));
        setTimeout(() => {
          navigate("/");
        }, 4000);
      }
    } catch (error) {
      setErrors({ entityEmail: t("register.errors.server_error") });
    } finally {
      setSubmitting(false);
    }
  };

  const registerSchema = Yup.object({
    destination: Yup.string().required(t("register.errors.required")),
    companyName: Yup.string().required(t("register.errors.required")),
    cif: Yup.string()
  .required(t("register.errors.required"))
  .matches(
    /^([A-Z]\d{7}[A-Z0-9]|[0-9]{8}[A-Z]|[XYZ]\d{7}[A-Z])$/,
    t("register.errors.invalid_cif")
  ),
    socialReason: Yup.string().required(t("register.errors.required")),
    entityEmail: Yup.string()
      .required(t("register.errors.required"))
      .email(t("register.errors.email")),
    entityPhone: Yup.string()
      .required(t("register.errors.required"))
      .test(
        "is-es-phone",
        t("register.errors.phone_format"),
        (v) => v?.startsWith("+34") && isValidPhoneNumber(v || "")
      ),


// ✅ Campos requeridos
street: Yup.string().required(t("register.errors.required_street")),
city: Yup.string().required(t("register.errors.required_city")),
province: Yup.string().required(t("register.errors.required_province")),

// 👇 el resto opcionales
streetNumber: Yup.string().nullable(),
postalCode: Yup.string()
  .nullable()
  .test(
    "cp",
    t("register.errors.invalid_postal"),
    (v) => !v || /^\d{5}$/.test(v)
  ),
provinceCode: Yup.string().nullable(),
latitude: Yup.number().required(t("register.errors.required_coords_lat")),
longitude: Yup.number().required(t("register.errors.required_coords_lng")),


    password: Yup.string()
      .required(t("register.errors.required"))
      .matches(
        /^(?=.*[0-9])(?=.*[a-z])(?=.*[A-Z])(?=.*[^A-Za-z0-9]).{8,}$/,
        t("register.errors.password_weak")
      ),

    confirmPassword: Yup.string()
      .oneOf(
        [Yup.ref("password"), null],
        t("register.errors.password_mismatch")
      )
      .required(t("register.errors.required")),
    managerName: Yup.string().required(t("register.errors.required")),
    managerSurname: Yup.string().required(t("register.errors.required")),
    managerEmail: Yup.string()
      .required(t("register.errors.required"))
      .email(t("register.errors.email")),
    managerPhone: Yup.string()
      .required(t("register.errors.required"))
      .test(
        "is-es-phone",
        t("register.errors.phone_format"),
        (v) => v?.startsWith("+34") && isValidPhoneNumber(v || "")
      ),
  });

  return (
    <section
      className="d-flex justify-content-center align-items-center position-relative"
      style={{ minHeight: "100vh" }}
    >
      {/* Fondo */}
      <div
        style={{
          backgroundImage: "url('/back.jpg')",
          backgroundSize: "cover",
          backgroundPosition: "center",
          backgroundRepeat: "no-repeat",
          filter: "blur(5px)",
          opacity: 0.5,
          position: "absolute",
          top: 0,
          left: 0,
          width: "100%",
          height: "100%",
          zIndex: 1,
        }}
      />
      <div style={{ zIndex: 2, width: "100%", maxWidth: "960px" }}>
        <div
          className="card shadow-sm rounded-4 px-4 py-3"
          style={{ width: "100%", maxWidth: "960px" }}
        >
          {successMessage ? (
            <div className="alert alert-success text-center">
              {successMessage}
            </div>
          ) : (
            <Formik
              initialValues={initialValuesForm}
              validationSchema={registerSchema}
              onSubmit={onSubmit}
            >
              {() => (
                <Form>
                  {/* Cabecera */}
                  <div className="text-center mb-3">
                    <div className="d-flex justify-content-center align-items-center gap-2">
                      <h2 className="fw-bold mb-0">
                        {t("register.welcome")}{" "}
                        <span className="text-primary">Azoopta</span>
                      </h2>
                    </div>
                    <small className="text-muted">
                      {t("register.description")}
                    </small>
                  </div>

                  {/* Tipo de entidad */}
                  <div className="row g-2 mb-2">
                    <div className="col-md-4 offset-md-4">
                      <div className="mt-3 mb-2">
                        <label className="form-label fw-semibold text-uppercase text-primary">
                          {t("register.entity_data")}
                        </label>
                      </div>
                      <Field
                        name="destination"
                        as="select"
                        className="form-select"
                      >
                        <option value="">{t("register.select")}</option>
                        <option value="association">
                          {t("register.options.association")}
                        </option>
                        <option value="foundation">
                          {t("register.options.foundation")}
                        </option>
                        <option value="municipal">
                          {t("register.options.municipal")}
                        </option>
                        <option value="other">
                          {t("register.options.other")}
                        </option>
                      </Field>
                      <ErrorMessage
                        name="destination"
                        component={ErrorComponent}
                      />
                    </div>
                  </div>

                  {/* Datos de la entidad */}
                  <div className="row g-2 mb-2">
                    <div className="col-md-8">
                      <label className="form-label">
                        {t("register.entity_name")}
                      </label>
                      <Field
                        name="companyName"
                        type="text"
                        className="form-control"
                      />
                      <ErrorMessage
                        name="companyName"
                        component={ErrorComponent}
                      />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label">
                        {t("register.social_reason")}
                      </label>
                      <Field
                        name="socialReason"
                        type="text"
                        className="form-control"
                      />
                      <ErrorMessage
                        name="socialReason"
                        component={ErrorComponent}
                      />
                    </div>
                  </div>

                  <div className="row g-2 mb-2">
                    <div className="col-md-4">
                      <label className="form-label">{t("register.cif")}</label>
                      <Field name="cif" type="text" className="form-control" />
                      <ErrorMessage name="cif" component={ErrorComponent} />
                    </div>
                    <div className="col-md-4">
                      <PhoneInputField
                        name="entityPhone"
                        label={t("register.entity_phone")}
                      />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label">
                        {t("register.entity_email")}
                      </label>
                      <Field
                        name="entityEmail"
                        type="email"
                        className="form-control"
                      />
                      <ErrorMessage
                        name="entityEmail"
                        component={ErrorComponent}
                      />
                    </div>
                  </div>

                  {/* ✅ Autocompletado Google ÚNICO (sin campos de dirección visibles) */}
                  <div className="mt-3 mb-2">
                    <label className="form-label fw-semibold text-uppercase text-primary">
                      {t("register.address_section") || "Dirección"}
                    </label>
                  </div>
                  <AddressAutocomplete
                    label={
                      t("register.address_autocomplete") ||
                      "Dirección (autocompletar)"
                    }
                  />
                  <ErrorMessage name="fullAddress" component={ErrorComponent} />

                  {/* 🔒 Campos ocultos (los rellena el autocompletado) */}
                  <Field type="hidden" name="fullAddress" />
                  <Field type="hidden" name="street" />
                  <Field type="hidden" name="streetNumber" />
                  <Field type="hidden" name="postalCode" />
                  <Field type="hidden" name="city" />
                  <Field type="hidden" name="province" />
                  <Field type="hidden" name="provinceCode" />
                  <Field type="hidden" name="latitude" />
                  <Field type="hidden" name="longitude" />

                  <div className="mt-3 mb-2">
                    <label className="form-label fw-semibold text-uppercase text-primary">
                      {t("register.manager_data")}
                    </label>
                  </div>

                  {/* Responsable */}
                  <div className="row g-2 mb-2">
                    <div className="col-md-3">
                      <label className="form-label">
                        {t("register.manager_name")}
                      </label>
                      <Field
                        name="managerName"
                        type="text"
                        className="form-control"
                      />
                      <ErrorMessage
                        name="managerName"
                        component={ErrorComponent}
                      />
                    </div>
                    <div className="col-md-3">
                      <label className="form-label">
                        {t("register.manager_surname")}
                      </label>
                      <Field
                        name="managerSurname"
                        type="text"
                        className="form-control"
                      />
                      <ErrorMessage
                        name="managerSurname"
                        component={ErrorComponent}
                      />
                    </div>
                    <div className="col-md-3">
                      <label className="form-label">
                        {t("register.manager_email")}
                      </label>
                      <Field
                        name="managerEmail"
                        type="email"
                        className="form-control"
                      />
                      <ErrorMessage
                        name="managerEmail"
                        component={ErrorComponent}
                      />
                    </div>
                    <div className="col-md-3">
                      <PhoneInputField
                        name="managerPhone"
                        label={t("register.manager_phone")}
                      />
                    </div>
                  </div>

                  {/* Password */}
                  <div className="my-2">
                    <PasswordFields />
                  </div>

                  {/* Submit */}
                  <div className="d-flex justify-content-center align-items-center gap-5">
                    <button
                      type="submit"
                      className="btn btn-secondary text-white px-4"
                    >
                      {t("register.submit")}
                    </button>
                    <a href="/">{t("back.home")}</a>
                  </div>
                </Form>
              )}
            </Formik>
          )}
        </div>
      </div>
    </section>
  );
};

export default RegisterPageComponent;
