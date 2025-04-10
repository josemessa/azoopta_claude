import React from "react";
import { Formik, Field, Form, ErrorMessage, useFormikContext } from "formik";
import * as Yup from "yup";
import ErrorComponent from "../ErrorComponent/ErrorComponent";
import PasswordFields from "../../common/PasswordFields";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";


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
    street: "",
    streetNumber: "",
    postalCode: "",
    city: "",
    province: "",
    password: "",
    confirmPassword: "",
    // Campos del manager
    managerName: "",
    managerSurname: "",
    managerEmail: "",
    managerPhone: ""
  };
  
  
  const onSubmit = async (values, { setSubmitting, setErrors }) => {
    try {
      const response = await fetch("http://localhost:3001/entity/register", {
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
        console.log("register exitoso:", data);  
        // Puedes guardar el token en localStorage si el backend lo devuelve
        // localStorage.setItem("token", data.token);  
        navigate("/login");
      }
    } catch (error) {
      console.error("Error al hacer register:", error);
      setErrors({ email: t("register.errors.server_error") });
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
    entityPhone: Yup.string().required(t("register.errors.required")).matches(/^\+34 \d{9}$/, t("register.errors.phone_format")),
    street: Yup.string().required(t("register.errors.required")),
    streetNumber: Yup.string().required(t("register.errors.required")),
    postalCode: Yup.string().required(t("register.errors.required")).matches(/^\d{5}$/, t("register.errors.invalid_postal")),
    city: Yup.string().required(t("register.errors.required")),
    province: Yup.string().required(t("register.errors.required")),
    password: Yup.string().required(t("register.errors.required")).matches(/^(?=.*[0-9])(?=.*[a-z])(?=.*[A-Z])([a-zA-Z0-9]{8,})$/, t("register.errors.password_weak")),
    confirmPassword: Yup.string().oneOf([Yup.ref("password"), null], t("register.errors.password_mismatch")).required(t("register.errors.required")),
    // Validaciones para el manager
    managerName: Yup.string().required(t("register.errors.required")),
    managerSurname: Yup.string().required(t("register.errors.required")),
    managerEmail: Yup.string().required(t("register.errors.required")).email(t("register.errors.email")),
    managerPhone: Yup.string().required(t("register.errors.required")).matches(/^\+34 \d{9}$/, t("register.errors.phone_format")),
  });
  
  



  return (
    <section
    className="d-flex justify-content-center align-items-center"
    style={{ backgroundColor: "#f8f9fa",minHeight: "100vh", }}
  >
  
        <div className="container">
            <div className="row justify-content-center">
                <div className="col-lg-10 col-lg-8 col-xl-12">
                  <div className="card shadow rounded-4">
                    <div className="card-body p-4">
                      
                  <Formik
                      initialValues={initialValuesForm}
                      validationSchema={registerSchema}
                      onSubmit={(values, actions) => {
                        console.log("Datos válidos, enviando al backend", values);
                        onSubmit(values, actions);
                      }}
                    >
                    <Form>
                      <div className="row">
                        <div className="d-flex flex-column flex-md-row align-items-center justify-content-center gap-5 mb-4 flex-wrap text-center">
                          {/* Bloque de texto + logo + descripción */}
                          <div className="d-flex flex-column align-items-center">
                            <div className="d-flex align-items-center gap-2">
                              <h1 className="fw-bold m-0">
                                {t("register.welcome")} <span className="text-primary">Azoopta</span>
                              </h1>
                              <img
                                src="../../src/assets/logo-noname.png"
                                alt="Login visual"
                                className="img-fluid"
                                style={{ maxHeight: "50px", objectFit: "cover" }}
                              />
                            </div>
                            <p className="text-muted mt-3">{t("register.description")}</p>
                          </div>
                          {/* Selector de tipo de entidad */}
                          <div className="col-lg-4">
                            <label className="form-label mt-3 mt-md-0">{t("register.entity_type")}</label>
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

                        <div className="col-lg-6 mb-3">
                          <label className="form-label">{t("register.entity_name")}</label>
                          <Field name="companyName" type="text" className="form-control" />
                          <ErrorMessage name="companyName" component={ErrorComponent} />
                        </div>
                        <div className="col-lg-4 mb-3">
                          <label className="form-label">{t("register.social_reason")}</label>
                          <Field name="socialReason" type="text" className="form-control" />
                          <ErrorMessage name="socialReason" component={ErrorComponent} />
                        </div>
                        <div className="col-lg-2 mb-3">
                          <label className="form-label">{t("register.country")}</label>
                          <Field name="country" type="text" className="form-control" />
                          <ErrorMessage name="country" component={ErrorComponent} />
                        </div>
                        <div className="col-lg-3 mb-3">
                          <label className="form-label">{t("register.cif")}</label>
                          <Field name="cif" type="text" className="form-control" />
                          <ErrorMessage name="cif" component={ErrorComponent} />
                        </div>

                        <div className="col-lg-3 mb-3">
                          <label className="form-label">{t("register.entity_phone")}</label>
                          <Field name="entityPhone" type="text" className="form-control" />
                          <ErrorMessage name="entityPhone" component={ErrorComponent} />
                        </div>
                        <div className="col-lg-6 mb-3">
                          <label className="form-label">{t("register.entity_email")}</label>
                          <Field name="entityEmail" type="email" className="form-control" />
                          <ErrorMessage name="entityEmail" component={ErrorComponent} />
                        </div>  

                        <label className="my-3">{t("register.dataadress")}</label>

                        <div className="col-lg-5 mb-3">
                          <label className="form-label">{t("register.street")}</label>
                          <Field name="street" type="text" className="form-control" />
                          <ErrorMessage name="street" component={ErrorComponent} />
                        </div>
                        <div className="col-lg-1 mb-3">
                          <label className="form-label">{t("register.street_number")}</label>
                          <Field name="streetNumber" type="text" className="form-control" />
                          <ErrorMessage name="streetNumber" component={ErrorComponent} />
                        </div>
                        <div className="col-lg-2 mb-3">
                          <label className="form-label">{t("register.postal_code")}</label>
                          <Field name="postalCode" type="text" className="form-control" />
                          <ErrorMessage name="postalCode" component={ErrorComponent} />
                        </div>
                        <div className="col-lg-2 mb-3">
                          <label className="form-label">{t("register.city")}</label>
                          <Field name="city" type="text" className="form-control" />
                          <ErrorMessage name="city" component={ErrorComponent} />
                        </div>
                        <div className="col-lg-2 mb-3">
                          <label className="form-label">{t("register.province")}</label>
                          <Field name="province" type="text" className="form-control" />
                          <ErrorMessage name="province" component={ErrorComponent} />
                        </div>
                        
                        <label className="my-3">{t("register.manager_data")}</label>

                        <div className="col-lg-3 mb-3">
                          <label className="form-label">{t("register.manager_name")}</label>
                          <Field name="managerName" type="text" className="form-control" />
                          <ErrorMessage name="managerName" component={ErrorComponent} />
                        </div>
                        <div className="col-lg-4 mb-3">
                          <label className="form-label">{t("register.manager_surname")}</label>
                          <Field name="managerSurname" type="text" className="form-control" />
                          <ErrorMessage name="managerSurname" component={ErrorComponent} />
                        </div>
                        <div className="col-lg-3 mb-3">
                          <label className="form-label">{t("register.manager_email")}</label>
                          <Field name="managerEmail" type="email" className="form-control" />
                          <ErrorMessage name="managerEmail" component={ErrorComponent} />
                        </div>
                        <div className="col-lg-2 mb-3">
                          <label className="form-label">{t("register.manager_phone")}</label>
                          <Field name="managerPhone" type="text" className="form-control" />
                          <ErrorMessage name="managerPhone" component={ErrorComponent} />
                        </div>
                        <div className="col-lg-8 my-3 w-100 justify-content-center">
                        <PasswordFields />
                        </div>
                      </div>
                      <button type="submit" className="btn btn-primary text-white mt-4">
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
