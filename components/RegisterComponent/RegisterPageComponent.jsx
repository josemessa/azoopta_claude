import React from "react";
import { Formik, Field, Form, ErrorMessage } from "formik";
import * as Yup from "yup";
import ErrorComponent from "../ErrorComponent/ErrorComponent";
import PasswordFields from "../../common/PasswordFields";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

import CountrySelectField from "../../common/CountrySelect";
import PhoneInputField from "../../common/PhoneInput";
import { isValidPhoneNumber } from "react-phone-number-input";


const RegisterPageComponent = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();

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
    password: "",
    confirmPassword: "",
    managerName: "",
    managerSurname: "",
    managerEmail: "",
    managerPhone: ""
  };

  const onSubmit = async (values, { setSubmitting, setErrors }) => {
    try {
      const response = await fetch("http://localhost:3001/entity/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });

      const data = await response.json();

      if (!response.ok) {
        setErrors({ entityEmail: data.message || t("register.errors.invalid_credentials") });
      } else {
        navigate("/login");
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
    cif: Yup.string().required(t("register.errors.required")).matches(/^[A-Z]\d{8}$/, t("register.errors.invalid_cif")),
    socialReason: Yup.string().required(t("register.errors.required")),
    entityEmail: Yup.string().required(t("register.errors.required")).email(t("register.errors.email")),
    entityPhone: Yup.string().required(t("register.errors.required")).test("is-valid-phone", t("register.errors.phone_format"), value =>isValidPhoneNumber(value || "")),
    country: Yup.string().required(t("register.errors.required")),
    street: Yup.string().required(t("register.errors.required")),
    streetNumber: Yup.string().required(t("register.errors.required")),
    postalCode: Yup.string().required(t("register.errors.required")).matches(/^\d{5}$/, t("register.errors.invalid_postal")),
    city: Yup.string().required(t("register.errors.required")),
    province: Yup.string().required(t("register.errors.required")),
    password: Yup.string().required(t("register.errors.required")).matches(/^(?=.*[0-9])(?=.*[a-z])(?=.*[A-Z])([a-zA-Z0-9]{8,})$/, t("register.errors.password_weak")),
    confirmPassword: Yup.string().oneOf([Yup.ref("password"), null], t("register.errors.password_mismatch")).required(t("register.errors.required")),
    managerName: Yup.string().required(t("register.errors.required")),
    managerSurname: Yup.string().required(t("register.errors.required")),
    managerEmail: Yup.string().required(t("register.errors.required")).email(t("register.errors.email")),    
    managerPhone: Yup.string().required(t("register.errors.required")).test("is-valid-phone", t("register.errors.phone_format"), value =>isValidPhoneNumber(value || "")),});

  return (
    <section
  className="d-flex justify-content-center align-items-center position-relative"
  style={{ minHeight: "100vh" }}
>
  {/* Capa de fondo con imagen, blur y opacidad */}
  <div
    style={{
      backgroundImage: "url('../../src/assets/back.jpg')",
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
      zIndex: 1
    }}
  ></div>
  <div style={{ zIndex: 2, width: "100%", maxWidth: "960px" }}>
      <div
        className="card shadow-sm rounded-4 px-4 py-3"
        style={{ width: "100%", maxWidth: "960px" }}
      >
        <Formik
          initialValues={initialValuesForm}
          validationSchema={registerSchema}
          onSubmit={onSubmit}
        >
          <Form>
            {/* Cabecera */}
            <div className="text-center mb-3">
              <div className="d-flex justify-content-center align-items-center gap-2">
                <h2 className="fw-bold mb-0">{t("register.welcome")} <span className="text-primary">Azoopta</span></h2>
                <img
                  src="../../src/assets/logo-noname.png"
                  alt="Logo"
                  style={{ maxHeight: "40px", objectFit: "contain" }}
                />
              </div>
              <small className="text-muted">{t("register.description")}</small>
            </div>

            {/* Tipo de entidad */}
            <div className="row g-2 mb-2">
              <div className="col-md-4 offset-md-4">
              <div className="mt-3 mb-2">
              <label className="form-label fw-semibold text-uppercase text-primary">
                {t("register.entity_data")}
              </label>
            </div>
                <Field name="destination" as="select" className="form-select">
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
            <div className="row g-2 mb-2">
              <div className="col-md-4">
                <label className="form-label">{t("register.entity_name")}</label>
                <Field name="companyName" type="text" className="form-control" />
                <ErrorMessage name="companyName" component={ErrorComponent} />
              </div>
              <div className="col-md-4">
                <label className="form-label">{t("register.social_reason")}</label>
                <Field name="socialReason" type="text" className="form-control" />
                <ErrorMessage name="socialReason" component={ErrorComponent} />
              </div>
              <div className="col-md-4">
                <CountrySelectField name="country" label={t("register.country")} />
              </div>
            </div>

            <div className="row g-2 mb-2">
              <div className="col-md-4">
                <label className="form-label">{t("register.cif")}</label>
                <Field name="cif" type="text" className="form-control" />
                <ErrorMessage name="cif" component={ErrorComponent} />
              </div>
              <div className="col-md-4">
                <PhoneInputField name="entityPhone" label={t("register.entity_phone")} />
              </div>
              <div className="col-md-4">
                <label className="form-label">{t("register.entity_email")}</label>
                <Field name="entityEmail" type="email" className="form-control" />
                <ErrorMessage name="entityEmail" component={ErrorComponent} />
              </div>
            </div>

            {/* Dirección */}
            <div className="row g-2 mb-2">
              <div className="col-md-4">
                <label className="form-label">{t("register.street")}</label>
                <Field name="street" type="text" className="form-control" />
                <ErrorMessage name="street" component={ErrorComponent} />
              </div>
              <div className="col-md-2">
                <label className="form-label">{t("register.street_number")}</label>
                <Field name="streetNumber" type="text" className="form-control" />
                <ErrorMessage name="streetNumber" component={ErrorComponent} />
              </div>
              <div className="col-md-2">
                <label className="form-label">{t("register.postal_code")}</label>
                <Field name="postalCode" type="text" className="form-control" />
                <ErrorMessage name="postalCode" component={ErrorComponent} />
              </div>
              <div className="col-md-2">
                <label className="form-label">{t("register.city")}</label>
                <Field name="city" type="text" className="form-control" />
                <ErrorMessage name="city" component={ErrorComponent} />
              </div>
              <div className="col-md-2">
                <label className="form-label">{t("register.province")}</label>
                <Field name="province" type="text" className="form-control" />
                <ErrorMessage name="province" component={ErrorComponent} />
              </div>
            </div>
            <div className="mt-3 mb-2">
              <label className="form-label fw-semibold text-uppercase text-primary">
                {t("register.manager_data")}
              </label>
            </div>

            {/* Responsable */}
            <div className="row g-2 mb-2">
              <div className="col-md-3">
                <label className="form-label">{t("register.manager_name")}</label>
                <Field name="managerName" type="text" className="form-control" />
                <ErrorMessage name="managerName" component={ErrorComponent} />
              </div>
              <div className="col-md-3">
                <label className="form-label">{t("register.manager_surname")}</label>
                <Field name="managerSurname" type="text" className="form-control" />
                <ErrorMessage name="managerSurname" component={ErrorComponent} />
              </div>
              <div className="col-md-3">
                <label className="form-label">{t("register.manager_email")}</label>
                <Field name="managerEmail" type="email" className="form-control" />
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

            {/* Submit */}
            <div className="d-flex justify-content-center align-items-center gap-5">
              <button type="submit" className="btn btn-secondary text-white px-4">
                {t("register.submit")}
              </button>
              <a href="/login">Back to login</a>
            </div>
          </Form>
        </Formik>
        
      </div>
      </div>
    </section>
  );
};

export default RegisterPageComponent;
