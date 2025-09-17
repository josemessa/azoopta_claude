// components/UserProfile/EditUserProfile.jsx
import React, { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useTranslation } from "react-i18next";
import { Formik, Form, Field } from "formik";
import { loginSuccess } from "../../src/redux/slices/authSlice";
import { useAuthFetchJSON } from "../../src/customHooks/useAuthFetchJSON";
import { useToast } from "../../src/customHooks/useToast";
import Loader from "../../common/Loader";
import defaultAvatar from "../../src/assets/logo-noname.png"; // cámbialo por tu avatar por defecto

const API = import.meta.env.VITE_API_URL;

// Helpers
const pickAny = (obj, ...keys) =>
  keys.reduce(
    (acc, k) => (acc !== undefined && acc !== null ? acc : obj?.[k]),
    undefined
  );

const EditUserProfile = ({ userFromProps }) => {
  const showToast = useToast();
  const fetchJSON = useAuthFetchJSON(showToast);
  const { t } = useTranslation();
  const dispatch = useDispatch();

  // Si te llega por Redux:
  const { userData: authUser } = useSelector((s) => s.auth || {});
  const user = userFromProps || authUser;

  const [isEditing, setIsEditing] = useState(false);
  const [avatar, setAvatar] = useState(null);
  const [preview, setPreview] = useState(null);
  const [successMessage, setSuccessMessage] = useState("");

  useEffect(() => {
    if (!user) return;
    // Si tu backend guarda la URL del avatar en user.avatar
    const url = user?.avatar
      ? user.avatar.startsWith("http")
        ? user.avatar
        : `${API}${user.avatar}`
      : null;
    setPreview(url);
  }, [user]);

  if (!user) {
    return (
      <Loader
        show={true}
        logo="/images/mi-logo.png"
        text={t("profile.loading", "Cargando…")}
      />
    );
  }

  // Campos del usuario
  const fields = [
    { name: "firstName", label: t("user.firstName", "Nombre") },
    { name: "lastName", label: t("user.lastName", "Apellidos") },
    { name: "email", label: t("user.email", "Email") },
    { name: "phone", label: t("user.phone", "Teléfono") },
    { name: "street", label: t("user.street", "Calle") },
    { name: "postalCode", label: t("user.postalCode", "Código postal") },
    { name: "city", label: t("user.city", "Ciudad") },
    { name: "province", label: t("user.province", "Provincia") },
    { name: "country", label: t("user.country", "País") },
    // Contraseña NUEVA opcional (jamás mostrar la hash actual)
  ];

  const initialValues = {
    firstName: pickAny(user, "firstName", "firstname") || "",
    lastName: pickAny(user, "lastName", "lastname") || "",
    email: user?.email || "",
    phone: user?.phone || "",
    street: user?.street || "",
    postalCode: user?.postalCode || "",
    city: user?.city || "",
    province: user?.province || "",
    country: user?.country || "ES",
    newPassword: "",
  };

  const validate = (values) => {
    const errors = {};
    if (!values.firstName?.trim())
      errors.firstName = t("errors.required", "Campo requerido");
    if (!values.lastName?.trim())
      errors.lastName = t("errors.required", "Campo requerido");

    if (!values.email?.trim()) {
      errors.email = t("errors.required", "Campo requerido");
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i.test(values.email)) {
      errors.email = t("errors.invalid_email", "Email inválido");
    }

    if (values.postalCode && !/^\d{5}$/.test(values.postalCode)) {
      errors.postalCode = t(
        "register.errors.invalid_postal",
        "Código postal inválido"
      );
    }

    if (values.newPassword && values.newPassword.length < 6) {
      errors.newPassword = t("errors.min_length", "Mínimo 6 caracteres");
    }

    return errors;
  };

  // Estilo tarjeta
  const cardStyle = "card border-0 shadow-modern rounded-4 overflow-hidden";

  return (
    <div className="py-4 py-md-5">
      {/* Header */}
      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
        <div className="flex-grow-1">
          <h2 className="page-title m-0">
            {t("user.profile_title", "Perfil de usuario")}
          </h2>
          <p className="text-muted small mb-0">
            {t("user.profile_subtitle", "Gestiona tus datos personales")}
          </p>
        </div>
        {!isEditing && (
          <button
            className="btn btn-primary btn-modern w-md-auto mt-2 mt-md-0"
            onClick={() => setIsEditing(true)}
          >
            <i className="fas fa-edit me-2" /> {t("profile.edit", "Editar")}
          </button>
        )}
      </div>

      <Formik
        enableReinitialize
        initialValues={initialValues}
        validate={validate}
        onSubmit={async (values, { setSubmitting, resetForm }) => {
          try {
            // 1) Si hay avatar nuevo, súbelo primero (FormData)
            let avatarPath = null;
            if (avatar) {
              const fd = new FormData();
              fd.append("file", avatar);
              // Ajusta esta URL a tu backend:
              // p.ej. POST /users/:id/avatar  => devuelve { path: "/uploads/avatars/xxx.png" }
              const up = await fetch(`${API}/users/${user._id}/avatar`, {
                method: "POST",
                headers: {
                  Authorization: `Bearer ${
                    localStorage.getItem("token") || ""
                  }`,
                },
                body: fd,
              });
              const upRes = await up.json();
              if (!up.ok) {
                throw new Error(upRes?.message || "No se pudo subir el avatar");
              }
              avatarPath = upRes?.path || upRes?.url || null;
            }

            // 2) Payload de actualización (JSON)
            const payload = {
              firstName: values.firstName,
              lastName: values.lastName,
              email: values.email,
              phone: values.phone,
              street: values.street,
              postalCode: values.postalCode,
              city: values.city,
              province: values.province,
              country: values.country,
              ...(values.newPassword ? { password: values.newPassword } : {}), // solo si cambia
              ...(avatarPath ? { avatar: avatarPath } : {}),
            };

            // Ajusta esta URL a tu backend:
            const res = await fetchJSON(`${API}/users/update/${user._id}`, {
              method: "PUT",
              body: payload,
            });

            const newToken =
              res?.token || res?.token_refresh || localStorage.getItem("token");
            if (newToken) localStorage.setItem("token", newToken);

            if (res?.data) {
              // Actualiza Redux (si manejas el user dentro de auth)
              localStorage.setItem("authData", JSON.stringify(res.data));
              dispatch(
                loginSuccess({
                  entity: res.data, // o { user: res.data } según tu slice
                  token: newToken,
                })
              );
            }

            setIsEditing(false);
            setSuccessMessage(
              t("profile.saved_ok", "Cambios guardados correctamente.")
            );
            setTimeout(() => setSuccessMessage(""), 1500);
            setAvatar(null);
            if (avatarPath)
              setPreview(
                avatarPath.startsWith("http")
                  ? avatarPath
                  : `${API}${avatarPath}`
              );
            resetForm({ values: { ...values, newPassword: "" } });
          } catch (err) {
            console.error(err);
            alert(
              t("profile.save_error", "Hubo un error al guardar los datos.")
            );
          } finally {
            setSubmitting(false);
          }
        }}
      >
        {({ values, errors, touched, isSubmitting, resetForm }) => (
          <Form>
            <div className="row g-4">
              {/* IZQUIERDA: Avatar + Datos */}
              <div className="col-12 col-lg-8">
                <div className={`${cardStyle}`}>
                  <div className="card-body p-3 p-md-4">
                    {successMessage && (
                      <div
                        className="alert alert-success modern-alert"
                        role="alert"
                      >
                        {successMessage}
                      </div>
                    )}

                    <div className="row g-4">
                      {/* Avatar */}
                      <div className="col-12 col-md-4">
                        <h5 className="section-title d-flex align-items-center gap-2 mb-3">
                          <i className="fa fa-user-circle text-primary" />
                          {t("user.avatar_label", "Foto de perfil")}
                        </h5>

                        {isEditing ? (
                          <>
                            <label
                              htmlFor="avatarInput"
                              className="dropzone border rounded-3 d-flex align-items-center justify-content-center text-center p-4"
                              style={{ cursor: "pointer", minHeight: 140 }}
                            >
                              <div>
                                <i className="fa fa-upload fa-lg mb-2 text-primary" />
                                <div className="small">
                                  {t(
                                    "user.avatar_hint",
                                    "PNG o JPG (máx. 5MB, hasta 5000x5000)"
                                  )}
                                </div>
                              </div>
                            </label>

                            <input
                              id="avatarInput"
                              type="file"
                              accept="image/png, image/jpeg"
                              className="d-none"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (!file) return;
                                if (file.size > 5 * 1024 * 1024) {
                                  alert(
                                    t(
                                      "user.avatar_size_error",
                                      "La imagen no puede superar 5MB."
                                    )
                                  );
                                  e.target.value = null;
                                  return;
                                }
                                const objectUrl = URL.createObjectURL(file);
                                const img = new Image();
                                img.src = objectUrl;
                                img.onload = () => {
                                  if (img.width > 5000 || img.height > 5000) {
                                    alert(
                                      t(
                                        "user.avatar_dim_error",
                                        "La imagen debe ser ≤ 5000x5000 píxeles."
                                      )
                                    );
                                    e.target.value = null;
                                    URL.revokeObjectURL(objectUrl);
                                  } else {
                                    setPreview(objectUrl);
                                    setAvatar(file);
                                  }
                                };
                              }}
                            />

                            <div className="text-center">
                              <img
                                src={preview || defaultAvatar}
                                alt="Avatar preview"
                                className="img-thumbnail mt-3 shadow-sm mx-auto d-block rounded-circle"
                                style={{
                                  width: 160,
                                  height: 160,
                                  objectFit: "cover",
                                }}
                              />
                            </div>
                          </>
                        ) : (
                          <div className="text-center">
                            <img
                              src={preview || defaultAvatar}
                              alt="Avatar"
                              className="img-thumbnail mt-2 shadow-sm rounded-circle"
                              style={{
                                width: 160,
                                height: 160,
                                objectFit: "cover",
                              }}
                            />
                          </div>
                        )}
                      </div>

                      {/* Campos */}
                      <div className="col-12 col-md-8">
                        <h5 className="section-title d-flex align-items-center gap-2 mb-3">
                          <i className="fa fa-id-card text-primary" />
                          {t("user.personal_data", "Datos personales")}
                        </h5>

                        <div className="row g-3">
                          {fields.map((field) => (
                            <div
                              key={field.name}
                              className={`col-12 ${
                                ["street", "newPassword"].includes(field.name)
                                  ? ""
                                  : "col-sm-6"
                              }`}
                            >
                              <label className="form-label small text-muted mb-1">
                                {field.label}
                              </label>

                              {isEditing ? (
                                <Field
                                  name={field.name}
                                  type={field.type || "text"}
                                  className={`form-control form-control-sm modern-input ${
                                    errors[field.name] && touched[field.name]
                                      ? "is-invalid"
                                      : ""
                                  }`}
                                />
                              ) : (
                                <div className="read-cell">
                                  {field.name === "newPassword"
                                    ? "••••••"
                                    : values[field.name] || "-"}
                                </div>
                              )}

                              {isEditing &&
                                errors[field.name] &&
                                touched[field.name] && (
                                  <div className="invalid-feedback d-block">
                                    {errors[field.name]}
                                  </div>
                                )}
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Acciones */}
                    {isEditing && (
                      <div className="d-flex flex-column flex-md-row gap-2 mt-3">
                        <button
                          type="submit"
                          className="btn btn-primary w-100 w-md-auto"
                          disabled={isSubmitting}
                        >
                          <i className="fa fa-save me-2" />
                          {isSubmitting
                            ? t("saving", "Guardando…")
                            : t("profile.save_changes", "Guardar cambios")}
                        </button>
                        <button
                          type="button"
                          className="btn btn-outline-secondary w-100 w-md-auto"
                          onClick={() => {
                            setIsEditing(false);
                            setAvatar(null);
                            setPreview(
                              user?.avatar
                                ? user.avatar.startsWith("http")
                                  ? user.avatar
                                  : `${API}${user.avatar}`
                                : null
                            );
                          }}
                        >
                          {t("profile.cancel", "Cancelar")}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* DERECHA: Info de registro (solo lectura) */}
              <div className="col-12 col-lg-4">
                <div className={`${cardStyle} h-100`}>
                  <div className="card-body p-3 p-md-4">
                    <h5 className="section-title d-flex align-items-center gap-2 mb-3">
                      <i className="fa fa-circle-info text-primary" />
                      {t("user.meta", "Información de la cuenta")}
                    </h5>
                    <ul className="list-unstyled small m-0">
                      <li className="mb-2">
                        <strong>{t("user.role", "Rol")}:</strong>{" "}
                        <span className="badge bg-secondary">
                          {user?.role || "user"}
                        </span>
                      </li>
                      <li className="mb-2">
                        <strong>{t("user.registeredAt", "Registrado")}:</strong>{" "}
                        {user?.registeredAt
                          ? new Date(
                              user.registeredAt.$date || user.registeredAt
                            ).toLocaleString()
                          : "-"}
                      </li>

                      <li className="mb-2">
                        <strong>
                          {t("user.favourites_count", "Favoritos")}:
                        </strong>{" "}
                        {Array.isArray(user?.favorites)
                          ? user.favorites.length
                          : 0}
                        <div className="mt-1">
                          <button
                            type="button"
                            className="btn btn-outline-primary btn-sm"
                            onClick={() => navigate("/favourites")}
                          >
                            <i className="fa fa-heart me-1" />
                            {t("user.view_favourites", "Ver mis favoritos")}
                          </button>
                        </div>
                      </li>

                      <li className="mb-2">
                        <strong>
                          {t("user.requests_count", "Solicitudes")}:
                        </strong>{" "}
                        {Array.isArray(user?.requests)
                          ? user.requests.length
                          : 0}
                        <div className="mt-1">
                          <button
                            type="button"
                            className="btn btn-outline-success btn-sm"
                            onClick={() => navigate("/requests")}
                          >
                            <i className="fa fa-envelope-open me-1" />
                            {t("user.view_requests", "Ver mis solicitudes")}
                          </button>
                        </div>
                      </li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </Form>
        )}
      </Formik>
    </div>
  );
};

export default EditUserProfile;
