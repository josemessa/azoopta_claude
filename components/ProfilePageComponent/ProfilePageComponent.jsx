import React from "react";
import { useSelector } from "react-redux";
import { useTranslation } from "react-i18next";
import { Formik, Form, Field } from "formik";

const ProfilePage = () => {
  const { t } = useTranslation();
  const { entityData } = useSelector((state) => state.auth);

  if (!entityData) return <p>{t("profile.loading")}</p>;

  return (
    <div className="container mt-5">
      <h2 className="mb-4">{t("profile.title")}</h2>

      <Formik
        enableReinitialize
        initialValues={{
          name: entityData.name || "",
          email: entityData.email || "",
          phone: entityData.phone || "",
          agency_type: entityData.agency_type || "",
          social_name: entityData.social_name || "",
          city: entityData.city || "",
          province: entityData.province || "",
          postal_code: entityData.postal_code || "",
        }}
        onSubmit={(values) => {
          console.log("Datos actualizados:", values);
          // Aquí harías una petición PUT/POST para actualizar
        }}
      >
        <Form className="row g-3">
          <div className="col-md-6">
            <label className="form-label">{t("profile.name")}</label>
            <Field name="name" className="form-control" />
          </div>

          <div className="col-md-6">
            <label className="form-label">{t("profile.email")}</label>
            <Field name="email" type="email" className="form-control" />
          </div>

          <div className="col-md-6">
            <label className="form-label">{t("profile.phone")}</label>
            <Field name="phone" className="form-control" />
          </div>

          <div className="col-md-6">
            <label className="form-label">{t("profile.agency_type")}</label>
            <Field name="agency_type" className="form-control" />
          </div>

          <div className="col-md-6">
            <label className="form-label">{t("profile.social_name")}</label>
            <Field name="social_name" className="form-control" />
          </div>

          <div className="col-md-4">
            <label className="form-label">{t("profile.city")}</label>
            <Field name="city" className="form-control" />
          </div>

          <div className="col-md-4">
            <label className="form-label">{t("profile.province")}</label>
            <Field name="province" className="form-control" />
          </div>

          <div className="col-md-4">
            <label className="form-label">{t("profile.postal_code")}</label>
            <Field name="postal_code" className="form-control" />
          </div>

          <div className="col-12">
            <button type="submit" className="btn btn-primary">
              {t("profile.save_changes")}
            </button>
          </div>
        </Form>
      </Formik>
    </div>
  );
};

export default ProfilePage;
