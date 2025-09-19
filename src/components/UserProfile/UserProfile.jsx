// components/UserProfile/EditUserProfile.jsx
import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useTranslation } from "react-i18next";
import { Formik, Form, Field } from "formik";
import { loginSuccess } from "../../redux/slices/authSlice";
import { useAuthFetchJSON } from "../../customHooks/useAuthFetchJSON";
import { useToast } from "../../customHooks/useToast";
import defaultAvatar from "../../assets/logo-noname.png";
import Loader from "../../common/Loader";
import { useNavigate } from "react-router-dom";

const API = import.meta.env.VITE_API_URL;

// Helper para coger el valor de varias keys posibles
const pickAny = (obj, ...keys) =>
  keys.reduce((acc, k) => (acc !== undefined && acc !== null ? acc : obj?.[k]), undefined);

const EditUserProfile = ({ userFromProps }) => {
  const showToast = useToast();
  const fetchJSON = useAuthFetchJSON(showToast);
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const navigate = useNavigate();

  // Si viene desde Redux
  const { userData: authUser } = useSelector((s) => s.auth || {});
  const user = userFromProps || authUser;

  const [isEditing, setIsEditing] = useState(false);
  const [avatar, setAvatar] = useState(null);
  const [preview, setPreview] = useState(null);
  const [successMessage, setSuccessMessage] = useState("");
  const [counts, setCounts] = useState({
    favourites_count: 0,
    requests_count: 0,
    requests_breakdown: null, // opcional
  });
  const [loadingCounts, setLoadingCounts] = useState(false);
  useEffect(() => {
    if (!user) return;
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
  useEffect(() => {
    let abort = false;
    (async () => {
      if (!user?._id) return;
      try {
        setLoadingCounts(true);
        const res = await fetchJSON(`${API}/user/me/overview`, { method: "GET" });
        if (!abort && res?.data) {
          setCounts({
            favourites_count: res.data.favourites_count ?? 0,
            requests_count: res.data.requests_count ?? 0,
            requests_breakdown: res.data.requests_breakdown ?? null,
          });
        }
      } catch (e) {
        console.error(e);
        // opcional: toast
        showToast?.("No se pudieron cargar tus conteos.", { type: "warning" });
      } finally {
        !abort && setLoadingCounts(false);
      }
    })();
    return () => { abort = true; };
  }, [user?._id]);

  // Campos visibles/editables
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
  };

  const validate = (values) => {
    const errors = {};
    if (!values.firstName?.trim()) errors.firstName = t("errors.required", "Campo requerido");
    if (!values.lastName?.trim()) errors.lastName = t("errors.required", "Campo requerido");

    if (!values.email?.trim()) {
      errors.email = t("errors.required", "Campo requerido");
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i.test(values.email)) {
      errors.email = t("errors.invalid_email", "Email inválido");
    }

    if (values.postalCode && !/^\d{5}$/.test(values.postalCode)) {
      errors.postalCode = t("register.errors.invalid_postal", "Código postal inválido");
    }

    return errors;
  };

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
            // 1) Subida de avatar (si hay nuevo)
            let avatarPath = null;
            if (avatar) {
              const fd = new FormData();
              fd.append("file", avatar);
              const upRes = await fetchJSON(`${API}/user/${user._id}/avatar`, {
                method: "POST",
                body: fd,
              });
              avatarPath = upRes?.path || upRes?.url || null;
            }

            // 2) Payload de actualización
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
              ...(avatarPath ? { avatar: avatarPath } : {}),
            };

            const res = await fetchJSON(`${API}/user/update/${user._id}`, {
              method: "PUT",
              body: payload,
            });

            const newToken =
              res?.token || res?.token_refresh || localStorage.getItem("token");
            if (newToken) localStorage.setItem("token", newToken);

            if (res?.data) {
              localStorage.setItem("authData", JSON.stringify(res.data));
              dispatch(
                loginSuccess({
                  entity: res.data,
                  token: newToken,
                })
              );
            }

            setIsEditing(false);
            setSuccessMessage(t("profile.saved_ok", "Cambios guardados correctamente."));
            setTimeout(() => setSuccessMessage(""), 1500);
            setAvatar(null);
            if (avatarPath)
              setPreview(
                avatarPath.startsWith("http") ? avatarPath : `${API}${avatarPath}`
              );
            resetForm({ values });
          } catch (err) {
            console.error(err);
            alert(t("profile.save_error", "Hubo un error al guardar los datos."));
          } finally {
            setSubmitting(false);
          }
        }}
      >
        {({ values, errors, touched, isSubmitting }) => (
          <Form>
            <div className="row g-4">
              {/* IZQUIERDA: Avatar + Datos */}
              <div className="col-12 col-lg-8">
                <div className={`${cardStyle}`}>
                  <div className="card-body p-3 p-md-4">
                    {successMessage && (
                      <div className="alert alert-success modern-alert" role="alert">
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
                              className={`col-12 ${field.name === "street" ? "" : "col-sm-6"
                                }`}
                            >
                              <label className="form-label small text-muted mb-1">
                                {field.label}
                              </label>

                              {isEditing ? (
                                <Field
                                  name={field.name}
                                  type={field.type || "text"}
                                  className={`form-control form-control-sm modern-input ${errors[field.name] && touched[field.name]
                                      ? "is-invalid"
                                      : ""
                                    }`}
                                />
                              ) : (
                                <div className="read-cell">
                                  {values[field.name] || "-"}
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

              {/* DERECHA: Info de registro */}
              <div className="col-12 col-lg-4">
                <div className={`${cardStyle} h-100`}>
                  <div className="card-body p-3 p-md-4">
                    <h5 className="section-title d-flex align-items-center gap-2 mb-3">
                      <i className="fa fa-circle-info text-primary" />
                      {t("user.meta", "Información de la cuenta")}
                    </h5>
                    <ul className="list-unstyled small m-0">

                      <li className="mb-2">
                        <strong>{t("user.registeredAt", "Registrado")}:</strong>{" "}
                        {user?.registeredAt
                          ? new Date(
                            user.registeredAt.$date || user.registeredAt
                          ).toLocaleString()
                          : "-"}
                      </li>

                      <ul className="list-unstyled">
  <li className="mb-3">
    <div className="d-flex justify-content-between align-items-center p-3 bg-light rounded shadow-sm">
      <div>
        <div className="fw-bold">{t("user.favourites_count", "Favoritos")}</div>
        <div className="fs-5 text-primary">
          {loadingCounts ? "…" : counts.favourites_count}
        </div>
      </div>
      <button
        type="button"
        className="btn btn-outline-primary btn-sm"
        onClick={() => navigate("/favourites")}
      >
        <i className="fa fa-heart me-1" />
        {t("user.view_favourites", "Ver favoritos")}
      </button>
    </div>
  </li>

  <li className="mb-3">
    <div className="d-flex justify-content-between align-items-center p-3 bg-light rounded shadow-sm">
      <div>
        <div className="fw-bold">{t("user.requests_count", "Solicitudes")}</div>
        <div className="fs-5 text-success">
          {loadingCounts ? "…" : counts.requests_count}
        </div>
        {/* Desglose opcional */}
        {/* {counts.requests_breakdown && (
          <div className="mt-1">
            {Object.entries(counts.requests_breakdown).map(([status, n]) => (
              <span key={status} className="badge bg-light text-dark me-2">
                {status}: {n}
              </span>
            ))}
          </div>
        )} */}
      </div>
      <button
        type="button"
        className="btn btn-outline-success btn-sm"
        onClick={() => navigate("/myrequests")}
      >
        <i className="fa fa-envelope-open me-1" />
        {t("dropdown.view_requests", "Ver solicitudes")}
      </button>
    </div>
  </li>
</ul>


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
