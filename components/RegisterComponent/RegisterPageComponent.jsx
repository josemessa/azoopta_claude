import React from "react";
import { Formik, Field, Form, ErrorMessage, useFormikContext } from "formik";
import * as Yup from "yup";
import ErrorComponent from "../ErrorComponent/ErrorComponent";
import PasswordFields from "../../common/PasswordFields";
import { useTranslation } from "react-i18next";

const CompanyField = () => {
  const { t } = useTranslation();
  const { values } = useFormikContext();
  return values.destination === "asociacion" ||
    values.destination === "municipal" ||
    values.destination === "independiente" ? (
    <>
      <div className="mb-3">
        <label className="form-label">{t("register.entity_name")}</label>
        <Field name="companyName" type="text" className="form-control" />
        <ErrorMessage name="companyName" component={ErrorComponent} />
      </div>
      <div className="mb-3">
        <label className="form-label">{t("register.cif")}</label>
        <Field name="cif" type="text" className="form-control" />
        <ErrorMessage name="cif" component={ErrorComponent} />
      </div>
      <div className="mb-3">
        <label className="form-label">{t("register.social_reason")}</label>
        <Field name="socialReason" type="text" className="form-control" />
        <ErrorMessage name="socialReason" component={ErrorComponent} />
      </div>
      <div className="mb-3">
        <label className="form-label">{t("register.staff_size")}</label>
        <Field name="agents" as="select" className="form-select">
          <option value="">{t("register.select")}</option>
          <option value="freelance">{t("register.only_one")}</option>
          <option value="1-5">1-5</option>
          <option value="6-10">6-10</option>
          <option value="11-15">11-15</option>
          <option value="+16">+16</option>
        </Field>
        <ErrorMessage name="agents" component={ErrorComponent} />
      </div>
      <div className="mb-3">
        <label className="form-label">{t("register.has_vet")}</label>
        <Field name="hasVet" as="select" className="form-select">
          <option value="">{t("register.select")}</option>
          <option value="yes">{t("register.yes")}</option>
          <option value="no">{t("register.no")}</option>
        </Field>
        <ErrorMessage name="hasVet" component={ErrorComponent} />
      </div>
    </>
  ) : null;
};

const RegisterPageComponent = () => {
  const { t } = useTranslation();

  const initialValuesForm = {
    name: "",
    surname: "",
    age: 0,
    email: "",
    password: "",
    confirmPassword: "",
    street: "",
    streetNumber: "",
    city: "",
    postalCode: "",
    province: "",
    phone: "",
    dni: "",
    destination: "",
    companyName: "",
    cif: "",
    socialReason: "",
    agents: "",
    hasVet: ""
  };

  const registerSchema = Yup.object({
    name: Yup.string().required(t("register.errors.required")).min(4, t("register.errors.name_length")),
    surname: Yup.string().required(t("register.errors.required")).min(4, t("register.errors.surname_length")),
    age: Yup.number().required(t("register.errors.required")).positive().integer().min(18, t("register.errors.age_min")),
    street: Yup.string().required(t("register.errors.required")),
    streetNumber: Yup.string().required(t("register.errors.required")),
    city: Yup.string().required(t("register.errors.required")),
    postalCode: Yup.string().required(t("register.errors.required")).matches(/^\d{5}$/, t("register.errors.invalid_postal")),
    province: Yup.string().required(t("register.errors.required")),
    email: Yup.string().required(t("register.errors.required")).matches(/^[\w.-]+@[\w.-]+\.\w{2,10}$/, t("register.errors.email")),
    phone: Yup.string().required(t("register.errors.required")).matches(/^\+34 \d{9}$/, t("register.errors.phone_format")),
    password: Yup.string().required(t("register.errors.required")).matches(/^(?=.*[0-9])(?=.*[a-z])(?=.*[A-Z])([a-zA-Z0-9]{8,})$/, t("register.errors.password_weak")),
    confirmPassword: Yup.string().oneOf([Yup.ref("password"), null], t("register.errors.password_mismatch")).required(t("register.errors.required")),
    dni: Yup.string().required(t("register.errors.required")).matches(/^\d{8}[A-Z]$/, t("register.errors.dni_format")),
    destination: Yup.string().required(t("register.errors.required")).oneOf(["independiente", "asociacion", "municipal", "particular"]),
    companyName: Yup.string().when("destination", {
      is: val => ["asociacion", "municipal", "independiente"].includes(val),
      then: Yup.string().required(t("register.errors.required"))
    }),
    cif: Yup.string().when("destination", {
      is: val => ["asociacion", "municipal", "independiente"].includes(val),
      then: Yup.string().required(t("register.errors.required")).matches(/^[A-Z]\d{8}$/, t("register.errors.invalid_cif"))
    }),
    socialReason: Yup.string().when("destination", {
      is: val => ["asociacion", "municipal", "independiente"].includes(val),
      then: Yup.string().required(t("register.errors.required"))
    }),
    agents: Yup.string().when("destination", {
      is: val => ["asociacion", "municipal", "independiente"].includes(val),
      then: Yup.string().required(t("register.errors.required"))
    }),
    hasVet: Yup.string().when("destination", {
      is: val => ["asociacion", "municipal", "independiente"].includes(val),
      then: Yup.string().required(t("register.errors.required"))
    })
  });

  const handler = (values) => {
    console.log("Formulario enviado:", values);
  };

  return (
    <section className="py-5" style={{ backgroundColor: "#f8f9fa" }}>
        <div className="container">
            <div className="row justify-content-center">
                <div className="col-md-10 col-lg-8 col-xl-12">
               
        
                <div className="card shadow rounded-4">
                    <div className="card-body p-4">
                    <div className="text-center mb-4">
                    <h1 className="fw-bold">
                    {t("register.welcome")} <span className="text-primary">Azoopta<img
              src="../../src/assets/logo-noname.png"
              alt="Login visual"
              className="img-fluid mb-4"
              style={{ maxHeight: "50px", objectFit: "cover" }}
            /></span>
                    </h1>
                    <p className="text-muted mt-3">{t("register.description")}</p>
                </div>
                    <Formik
                        onSubmit={handler}
                        initialValues={initialValuesForm}
                        validationSchema={registerSchema}
                        >
                   <Form>
                        <div className="row">
                            <div className="d-flex justify-content-center">
                              <div className="col-md-6 mb-3">                    
                                <label className="form-label">{t("register.entity_type")}</label>
                                <Field name="entityType" as="select" className="form-select col-lg-6">
                                  <option value="">{t("register.select")}</option>
                                  <option value="association">{t("register.options.association")}</option>
                                  <option value="foundation">{t("register.options.foundation")}</option>
                                  <option value="municipal">{t("register.options.municipal")}</option>
                                  <option value="other">{t("register.options.other")}</option>
                                </Field>
                                <ErrorMessage name="entityType" component={ErrorComponent} />    
                              </div>
                            </div>

                            <div className="col-md-6 mb-3">
                            <label className="form-label">{t("register.entity_name")}</label>
                            <Field name="companyName" type="text" className="form-control" />
                            <ErrorMessage name="companyName" component={ErrorComponent} />
                            </div>

                            <div className="col-md-6 mb-3">
                            <label className="form-label">{t("register.social_reason")}</label>
                            <Field name="socialReason" type="text" className="form-control" />
                            <ErrorMessage name="socialReason" component={ErrorComponent} />
                            </div>

                            <div className="col-md-3 mb-3">
                            <label className="form-label">{t("register.cif")}</label>
                            <Field name="cif" type="text" className="form-control" />
                            <ErrorMessage name="cif" component={ErrorComponent} />
                            </div>

                            <div className="col-md-3 mb-3">
                            <label className="form-label">{t("register.entity_phone")}</label>
                            <Field name="entityPhone" type="text" className="form-control" />
                            <ErrorMessage name="entityPhone" component={ErrorComponent} />
                            </div>

                            <div className="col-md-6 mb-3">
                            <label className="form-label">{t("register.entity_email")}</label>
                            <Field name="entityEmail" type="email" className="form-control" />
                            <ErrorMessage name="entityEmail" component={ErrorComponent} />
                            </div>
                            <label className="mb-2">{t("register.dataadress")}</label>

                            <div className="col-md-6 mb-3">
                            <label className="form-label">{t("register.street")}</label>
                            <Field name="street" type="text" className="form-control" />
                            <ErrorMessage name="street" component={ErrorComponent} />
                            </div>

                            <div className="col-md-1 mb-3">
                            <label className="form-label">{t("register.street_number")}</label>
                            <Field name="streetNumber" type="text" className="form-control" />
                            <ErrorMessage name="streetNumber" component={ErrorComponent} />
                            </div>

                            <div className="col-md-2 mb-3">
                            <label className="form-label">{t("register.postal_code")}</label>
                            <Field name="postalCode" type="text" className="form-control" />
                            <ErrorMessage name="postalCode" component={ErrorComponent} />
                            </div>

                            <div className="col-md-2 mb-3">
                            <label className="form-label">{t("register.country")}</label>
                            <Field name="country" type="text" className="form-control" />
                            <ErrorMessage name="country" component={ErrorComponent} />
                            </div>

                            <div className="col-md-3 mb-3">
                            <label className="form-label">{t("register.city")}</label>
                            <Field name="city" type="text" className="form-control" />
                            <ErrorMessage name="city" component={ErrorComponent} />
                            </div>

                            <div className="col-md-3 mb-3">
                            <label className="form-label">{t("register.province")}</label>
                            <Field name="province" type="text" className="form-control" />
                            <ErrorMessage name="province" component={ErrorComponent} />
                            </div>

                        </div>

                        <CompanyField />
                        <PasswordFields />

                        <button type="submit" className="btn btn-primary w-100 mt-4">
                            {t("register.submit")}
                        </button>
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

export default RegisterPageComponent;
