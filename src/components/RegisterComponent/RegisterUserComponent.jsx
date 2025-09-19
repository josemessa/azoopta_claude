import React, { useEffect, useState } from "react";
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

const API = import.meta.env.VITE_API_URL;
const RECAPTCHA_SITE_KEY = import.meta.env.VITE_RECAPTCHA_SITE_KEY;

const RegisterUserComponent = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [countries, setCountries] = useState([]);
  const [states, setStates] = useState([]);
  const [cities, setCities] = useState([]);
  const [successMessage, setSuccessMessage] = React.useState("");
  const europeanCountryCodes = [
    "AL","AD","AM","AT","AZ","BY","BE","BA","BG","HR","CY","CZ","DK","EE","FI","FR","GE","DE","GR","HU","IS","IE","IT","KZ","XK","LV","LI","LT","LU","MT","MD","MC","ME","NL","MK","NO","PL","PT","RO","RU","SM","RS","SK","SI","ES","SE","CH","TR","UA","GB","VA",
  ];

  useEffect(() => {
    const allCountries = Country.getAllCountries();
    const europeanCountries = allCountries
      .filter((c) => europeanCountryCodes.includes(c.isoCode))
      .sort((a, b) => {
        if (a.isoCode === "ES") return -1; // España primero
        if (b.isoCode === "ES") return 1;
        return a.name.localeCompare(b.name); // luego orden alfabético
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
    recaptchaToken: "", // 👈 nuevo
  };

  const registerSchema = Yup.object({
    firstName: Yup.string().required(t("register.errors.required")),
    lastName: Yup.string().required(t("register.errors.required")),
    email: Yup.string()
      .required(t("register.errors.required"))
      .email(t("register.errors.email")),
    phone: Yup.string()
      .required(t("register.errors.required"))
      .test("is-valid-phone", t("register.errors.phone_format"), (value) =>
        isValidPhoneNumber(value || "")
      ),
    street: Yup.string().required(t("register.errors.required")),
    postalCode: Yup.string()
      .required(t("register.errors.required"))
      .matches(/^\d{5}$/, t("register.errors.invalid_postal")),
    country: Yup.string().required(t("register.errors.required")),
    province: Yup.string().required(t("register.errors.required")),
    city: Yup.string().required(t("register.errors.required")),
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
    recaptchaToken: Yup.string().required(
      t("register.errors.captcha") || "Please verify that you are not a robot."
    ),
  });

  const onSubmit = async (values, { setSubmitting, setErrors }) => {
    try {
      const response = await fetch(`${API}/user/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...values,
          recaptcha_token: values.recaptchaToken, // 👈 enviar al backend
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setErrors({
          email: data.message || t("register.errors.invalid_credentials"),
        });
      } else {
        setSuccessMessage(t("register.success_message"));
        setTimeout(() => {
          navigate("/");
        }, 4000);
      }
    } catch (error) {
      setErrors({ email: t("register.errors.server_error") });
    } finally {
      setSubmitting(false);
    }
  };

  const handleCountryChange = (e, setFieldValue) => {
    const countryCode = e.target.value;
    setFieldValue("country", countryCode);
    setFieldValue("province", "");
    setFieldValue("city", "");
    setStates(State.getStatesOfCountry(countryCode));
    setCities([]);
  };

  const handleStateChange = (e, setFieldValue, country) => {
    const stateCode = e.target.value;
    setFieldValue("province", stateCode);
    setFieldValue("city", "");
    setCities(City.getCitiesOfState(country, stateCode));
  };

  return (
    <section
      className="d-flex justify-content-center align-items-center position-relative"
      style={{ minHeight: "100vh" }}
    >
      <div
        style={{
          backgroundImage: "url('/back.jpg')",
          backgroundSize: "cover",
          backgroundPosition: "center",
          filter: "blur(5px)",
          opacity: 0.5,
          position: "absolute",
          top: 0,
          left: 0,
          width: "100%",
          height: "100%",
          zIndex: 1,
        }}
      ></div>

      <div style={{ zIndex: 2, width: "100%", maxWidth: "720px" }}>
        <div className="card shadow-sm rounded-4 px-4 py-3">
          {successMessage ? (
            <div className="alert alert-success text-center">
              {successMessage}
            </div>
          ) : (
            <Formik
              initialValues={initialValues}
              validationSchema={registerSchema}
              onSubmit={onSubmit}
            >
              {({ setFieldValue }) => (
                <Form>
                  <div className="text-center mb-3">
                    <h2 className="fw-bold mb-0">
                      {t("register.welcome")}{" "}
                      <span className="text-primary">Azoopta</span>
                    </h2>
                    <small className="text-muted">
                      {t("register.description_user")}
                    </small>
                  </div>

                  <div className="row g-2 mb-2">
                    <div className="col-md-6">
                      <label className="form-label">{t("register.name")}</label>
                      <Field
                        name="firstName"
                        type="text"
                        className="form-control"
                      />
                      <ErrorMessage name="firstName" component={ErrorComponent} />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">
                        {t("register.surname")}
                      </label>
                      <Field
                        name="lastName"
                        type="text"
                        className="form-control"
                      />
                      <ErrorMessage name="lastName" component={ErrorComponent} />
                    </div>
                  </div>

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

                  <div className="row g-2 mb-2">
                    <div className="col-md-10">
                      <label className="form-label">
                        {t("register.address")}
                      </label>
                      <Field name="street" type="text" className="form-control" />
                      <ErrorMessage name="street" component={ErrorComponent} />
                    </div>
                    <div className="col-md-2">
                      <label className="form-label">
                        {t("register.postal_code")}
                      </label>
                      <Field
                        name="postalCode"
                        type="text"
                        className="form-control"
                      />
                      <ErrorMessage
                        name="postalCode"
                        component={ErrorComponent}
                      />
                    </div>

                    <Field name="country">
                      {({ field, form }) => (
                        <div className="col-md-4">
                          <label className="form-label">
                            {t("register.country")}
                          </label>
                          <select
                            {...field}
                            className="form-select"
                            onChange={(e) => {
                              handleCountryChange(e, form.setFieldValue);
                            }}
                          >
                            <option value="">{t("register.select")}</option>
                            {countries.map((c) => (
                              <option key={c.isoCode} value={c.isoCode}>
                                {c.name}
                              </option>
                            ))}
                          </select>
                          <ErrorMessage
                            name="country"
                            component={ErrorComponent}
                          />
                        </div>
                      )}
                    </Field>

                    {/* Mostrar ProvinceMunicipalitySelect si el país es España, si no los otros campos */}
                    <Field>
                      {({ form }) =>
                        form.values.country === "ES" ? (
                          <ProvinceMunicipalitySelect colSize="col-md-4" />
                        ) : (
                          <>
                            <Field name="province">
                              {({ field, form }) => (
                                <div className="col-md-4">
                                  <label className="form-label">
                                    {t("register.caprovince")}
                                  </label>
                                  <select
                                    {...field}
                                    className="form-select"
                                    onChange={(e) =>
                                      handleStateChange(
                                        e,
                                        form.setFieldValue,
                                        form.values.country
                                      )
                                    }
                                  >
                                    <option value="">
                                      {t("register.select")}
                                    </option>
                                    {states.map((s) => (
                                      <option key={s.isoCode} value={s.isoCode}>
                                        {s.name}
                                      </option>
                                    ))}
                                  </select>
                                  <ErrorMessage
                                    name="province"
                                    component={ErrorComponent}
                                  />
                                </div>
                              )}
                            </Field>

                            <Field name="city">
                              {({ field }) => (
                                <div className="col-md-4">
                                  <label className="form-label">
                                    {t("register.city")}
                                  </label>
                                  <select {...field} className="form-select">
                                    <option value="">
                                      {t("register.select")}
                                    </option>
                                    {cities.map((c) => (
                                      <option key={c.name} value={c.name}>
                                        {c.name}
                                      </option>
                                    ))}
                                  </select>
                                  <ErrorMessage
                                    name="city"
                                    component={ErrorComponent}
                                  />
                                </div>
                              )}
                            </Field>
                          </>
                        )
                      }
                    </Field>
                  </div>

                  <PasswordFields />

                  {/* reCAPTCHA */}
                  <div className="my-3 d-flex justify-content-center">
                    <ReCAPTCHA
                      sitekey={RECAPTCHA_SITE_KEY}
                      onChange={(token) =>
                        setFieldValue("recaptchaToken", token || "")
                      }
                      onExpired={() => setFieldValue("recaptchaToken", "")}
                    />
                  </div>
                  <ErrorMessage name="recaptchaToken" component={ErrorComponent} />

                  <div className="d-flex justify-content-center align-items-center gap-5 mt-3">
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

export default RegisterUserComponent;
