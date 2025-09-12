import React, { useEffect, useMemo, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useTranslation } from "react-i18next";
import { Formik, Form, Field, useFormikContext } from "formik";
import LanguageSelector from "../../common/LanguageSelector";
import defaultLogo from "../../src/assets/logo-noname.png";
import { loginSuccess } from "../../src/redux/slices/authSlice";
import { useNavigate } from "react-router-dom";
import { GoogleMap, Marker } from "@react-google-maps/api";
import { useAuthFetchJSON } from "../../src/customHooks/useAuthFetchJSON";
import { useToast } from "../../src/customHooks/useToast";
import Loader from "../../common/Loader";

const API = import.meta.env.VITE_API_URL;

/* ---------- Helpers ---------- */
const pickAny = (obj, ...keys) =>
  keys.reduce((acc, k) => acc ?? obj?.[k], undefined);

const getComp = (acs, type) =>
  (acs || []).find((c) => (c.types || []).includes(type))?.long_name || "";

const parseAddressComponents = (acs) => ({
  street: getComp(acs, "route"),
  street_number: getComp(acs, "street_number"),
  postal_code: getComp(acs, "postal_code"),
  city:
    getComp(acs, "locality") ||
    getComp(acs, "postal_town") ||
    getComp(acs, "administrative_area_level_3"),
  province:
    getComp(acs, "administrative_area_level_2") ||
    getComp(acs, "administrative_area_level_1"),
});

/* ---------- Autocomplete embebido ---------- */
const InlineAddressAutocomplete = ({
  label = "Dirección (autocompletar)",
  countryRestriction = ["es"],
}) => {
  const inputRef = useRef(null);
  const { setFieldValue, values } = useFormikContext();

  useEffect(() => {
    if (!window.google?.maps?.places || !inputRef.current) return;

    const ac = new window.google.maps.places.Autocomplete(inputRef.current, {
      fields: ["address_components", "geometry", "formatted_address"],
      types: ["address"],
      ...(countryRestriction?.length
        ? { componentRestrictions: { country: countryRestriction } }
        : {}),
    });

    const onChange = () => {
      const place = ac.getPlace();
      if (!place?.geometry) return;

      const lat = place.geometry.location.lat();
      const lng = place.geometry.location.lng();
      const parsed = parseAddressComponents(place.address_components || []);

      // canónico (snake_case)
      setFieldValue("full_address", place.formatted_address || "");
      setFieldValue("street", parsed.street || "");
      setFieldValue("street_number", parsed.street_number || "");
      setFieldValue("postal_code", parsed.postal_code || "");
      setFieldValue("city", parsed.city || "");
      setFieldValue("province", parsed.province || "");
      setFieldValue("latitude", lat);
      setFieldValue("longitude", lng);

      // compat camelCase (registro nuevo)
      setFieldValue("fullAddress", place.formatted_address || "");
      setFieldValue("streetNumber", parsed.street_number || "");
      setFieldValue("postalCode", parsed.postal_code || "");
    };

    ac.addListener("place_changed", onChange);

    const preventEnter = (e) => e.key === "Enter" && e.preventDefault();
    inputRef.current.addEventListener("keydown", preventEnter);

    return () => {
      window.google?.maps?.event?.clearInstanceListeners?.(ac);
      inputRef.current?.removeEventListener("keydown", preventEnter);
    };
  }, [setFieldValue, countryRestriction]);

  return (
    <div className="mb-3">
      <label className="form-label fw-semibold">{label}</label>
      <input
        ref={inputRef}
        type="text"
        className="form-control modern-input"
        placeholder="Escribe y elige una dirección…"
        defaultValue={values.full_address || values.fullAddress || ""}
        autoComplete="off"
      />
    </div>
  );
};

const ProfilePage = () => {
  const showToast = useToast();
  const fetchJSON = useAuthFetchJSON(showToast);
  const { t } = useTranslation();
  const { userData } = useSelector((state) => state.auth);

  const [isEditing, setIsEditing] = useState(false);
  const [logo, setLogo] = useState(null);
  const [preview, setPreview] = useState(null);
  const [successMessage, setSuccessMessage] = useState("");
  const [isGeocoding, setIsGeocoding] = useState(false);
  const [geoError, setGeoError] = useState("");

  const dispatch = useDispatch();
  const navigate = useNavigate();

  useEffect(() => {
    if (userData?.logo && !userData.logo.startsWith("blob:")) {
      // si backend devuelve path absoluto, ajusta según necesites:
      const url = userData.logo.startsWith("http")
        ? userData.logo
        : `${API}${userData.logo}`;
      setPreview(url);
    } else {
      setPreview(null);
    }
  }, [userData]);

  if (!userData)
    return (
      <Loader
        show={true}
        logo="/images/mi-logo.png"
        text={t("profile.loading")}
      />
    );

  // Coordenadas iniciales (GeoJSON: [lng, lat])
  const initialLat = userData?.location?.coordinates?.[1] ?? 40.4168;
  const initialLng = userData?.location?.coordinates?.[0] ?? -3.7038;

  const mapContainerStyle = useMemo(
    () => ({ width: "100%", height: 240, borderRadius: "12px" }),
    []
  );

  // Campos (nombre canónico + alias para leer)
  const fields = [
    {
      name: "agency_type",
      alts: ["destination"],
      label: t("profile.agency_type"),
    },
    { name: "name", alts: ["companyName"], label: t("profile.name") },
    { name: "cif", label: t("profile.cif"), readOnly: true },
    {
      name: "social_name",
      alts: ["socialReason"],
      label: t("profile.social_name"),
      readOnly: true,
    },
    { name: "email", alts: ["entityEmail"], label: t("profile.email") },
    { name: "phone", alts: ["entityPhone"], label: t("profile.phone") },
    { name: "street", label: t("profile.street"), readOnly: true },
    {
      name: "street_number",
      alts: ["streetNumber"],
      label: t("profile.street_number"),
      readOnly: true,
    },
    {
      name: "postal_code",
      alts: ["postalCode"],
      label: t("profile.postal_code"),
      readOnly: true,
    },
    { name: "city", label: t("profile.city"), readOnly: true },
    { name: "province", label: t("profile.province"), readOnly: true },
    { name: "description", label: t("profile.description") },
  ];

  const initialValues = fields.reduce(
    (acc, f) => {
      acc[f.name] = pickAny(userData, f.name, ...(f.alts || [])) ?? "";
      return acc;
    },
    {
      full_address: pickAny(userData, "full_address", "fullAddress") || "",
      latitude: userData?.location?.coordinates?.[1] ?? initialLat,
      longitude: userData?.location?.coordinates?.[0] ?? initialLng,
      // compat camel
      fullAddress: pickAny(userData, "fullAddress", "full_address") || "",
      streetNumber: pickAny(userData, "streetNumber", "street_number") || "",
      postalCode: pickAny(userData, "postalCode", "postal_code") || "",
    }
  );

  return (
    <div className="container py-4 py-md-5">
      {/* Header responsive */}
      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
        <div className="flex-grow-1">
          <h2 className="page-title m-0">{t("profile.title")}</h2>
          <p className="text-muted small mb-0">
            {t("profile.subtitle", "Gestiona los datos de tu organización")}
          </p>
        </div>
        {!isEditing && (
          <button
            className="btn btn-primary btn-modern w-100 w-md-auto mt-2 mt-md-0"
            onClick={() => setIsEditing(true)}
          >
            <i className="fas fa-edit me-2"></i> {t("profile.edit")}
          </button>
        )}
      </div>

      {/* Card principal */}
      <div className="card border-0 shadow-modern rounded-4 overflow-hidden">
        {/* Cabecera con avatar */}
        <div className="card-header bg-gradient-soft py-3">
          <div className="d-flex align-items-center gap-3 flex-wrap">
            <div className="avatar-wrap mx-auto mx-md-0">
              <img
                src={preview || defaultLogo}
                alt="Logo"
                className="rounded-3 border object-fit-contain"
                style={{ width: 56, height: 56, background: "#fff" }}
              />
            </div>
            <div className="flex-grow-1 text-center text-md-start min-w-0">
              <div className="fw-semibold text-truncate">
                {userData?.name || t("profile.title")}
              </div>
              <div className="text-muted small text-truncate">
                {userData?.email || "-"} · {userData?.phone || "-"}
              </div>
            </div>
          </div>
        </div>

        <div className="card-body p-3 p-md-4">
          {successMessage && (
            <div className="alert alert-success modern-alert" role="alert">
              {successMessage}
            </div>
          )}

          <Formik
            enableReinitialize
            initialValues={initialValues}
            onSubmit={async (values) => {
              try {
                // Payload robusto: envía canónico + compat camelCase
                const payload = {
                  // canónicos
                  agency_type: values.agency_type || values.destination || "",
                  name: values.name || values.companyName || "",
                  social_name: values.social_name || values.socialReason || "",
                  email: values.email || values.entityEmail || "",
                  phone: values.phone || values.entityPhone || "",
                  description: values.description || "",

                  street: values.street || "",
                  street_number:
                    values.street_number || values.streetNumber || "",
                  postal_code: values.postal_code || values.postalCode || "",
                  city: values.city || "",
                  province: values.province || "",
                  full_address: values.full_address || values.fullAddress || "",
                  latitude: values.latitude,
                  longitude: values.longitude,

                  // compat camel (mientras unificas backend)
                  destination: values.agency_type || values.destination || "",
                  companyName: values.name || values.companyName || "",
                  socialReason: values.social_name || values.socialReason || "",
                  entityEmail: values.email || values.entityEmail || "",
                  entityPhone: values.phone || values.entityPhone || "",
                  fullAddress: values.full_address || values.fullAddress || "",
                  streetNumber:
                    values.street_number || values.streetNumber || "",
                  postalCode: values.postal_code || values.postalCode || "",
                };

                const res = await fetchJSON(
                  `${API}/entity/update/${userData._id}`,
                  {
                    method: "PUT",
                    body: payload, // useAuthFetchJSON serializa JSON
                  }
                );

                const newToken =
                  res?.token ||
                  res?.token_refresh ||
                  localStorage.getItem("token");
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
                setSuccessMessage(
                  t("profile.saved_ok") ||
                    "Los cambios se han guardado correctamente."
                );
                setTimeout(() => setSuccessMessage(""), 1500);
              } catch (err) {
                console.error("Error en la actualización:", err);
                alert(
                  t("profile.save_error") ||
                    "Hubo un error al guardar los datos."
                );
              }
            }}
          >
            {({ values, setFieldValue }) => {
              const center = {
                lat: Number(values.latitude) || initialLat,
                lng: Number(values.longitude) || initialLng,
              };

              return (
                <Form>
                  <div className="row g-4">
                    {/* Columna izquierda */}
                    <div className="col-12 col-lg-8">
                      <div className="card section-card">
                        <div className="card-body">
                          <h5 className="section-title d-flex align-items-center gap-2">
                            <i className="fa fa-building text-primary"></i>
                            {t("profile.org_data", "Datos de la entidad")}
                          </h5>

                          <div className="row g-3">
                            {fields.map((field) => (
                              <div
                                key={field.name}
                                className={`col-12 ${
                                  field.name === "description"
                                    ? ""
                                    : "col-md-6 col-xxl-4"
                                }`}
                              >
                                <label className="form-label small text-muted mb-1">
                                  {field.label}
                                </label>

                                {isEditing ? (
                                  field.name === "description" ? (
                                    <Field
                                      as="textarea"
                                      name="description"
                                      className="form-control form-control-sm modern-input"
                                      rows={4}
                                      placeholder={
                                        t("profile.description_placeholder") ||
                                        "Escribe una descripción de tu organización"
                                      }
                                      style={{
                                        resize: "vertical",
                                        minHeight: 100,
                                        maxHeight: 300,
                                      }}
                                    />
                                  ) : (
                                    <Field
                                      name={field.name}
                                      className="form-control form-control-sm modern-input"
                                      readOnly={field.readOnly}
                                      disabled={field.readOnly}
                                      title={
                                        field.readOnly
                                          ? t("profile.readonly_hint") ||
                                            "Este campo no puede editarse"
                                          : undefined
                                      }
                                    />
                                  )
                                ) : field.name === "description" ? (
                                  <div
                                    className="read-cell"
                                    style={{
                                      whiteSpace: "pre-wrap",
                                      wordBreak: "break-word",
                                      overflowWrap: "break-word",
                                      lineHeight: 1.5,
                                    }}
                                  >
                                    {values.description || "-"}
                                  </div>
                                ) : (
                                  <div className="read-cell">
                                    {values[field.name] || "-"}
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>

                          {/* Autocomplete */}
                          {isEditing && (
                            <div className="mt-3">
                              <InlineAddressAutocomplete
                                label={
                                  t("profile.address_autocomplete") ||
                                  "Dirección (autocompletar)"
                                }
                              />
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Ubicación */}
                      <div className="card  mt-3 p-0">
                        <div className="card-body">
                          <h5 className="section-title d-flex align-items-center gap-2">
                            <i className="fa fa-location-dot text-primary"></i>
                            {t("profile.location") || "Ubicación"}
                          </h5>

                          <div className="map-shell">
                            <GoogleMap
                              mapContainerStyle={mapContainerStyle}
                              center={center}
                              zoom={14}
                              options={{
                                disableDefaultUI: true,
                                zoomControl: true,
                                draggable: false, // No se puede arrastrar
                                scrollwheel: false, // No zoom con la rueda del ratón
                                disableDoubleClickZoom: true, // No zoom al hacer doble clic
                              }}
                            >
                              <Marker position={center} draggable={false} />
                            </GoogleMap>
                          </div>

                          <small className="text-muted d-block mt-2">
                            {isGeocoding ? (
                              <>
                                <span className="spinner-border spinner-border-sm me-2" />
                                {t("profile.geocoding") ||
                                  "Actualizando dirección…"}
                              </>
                            ) : (
                              values.full_address ||
                              values.fullAddress ||
                              `${values.street || ""} ${
                                values.street_number ||
                                values.streetNumber ||
                                ""
                              }, ${
                                values.postal_code || values.postalCode || ""
                              } ${values.city || ""}`
                            )}
                          </small>

                          {geoError && (
                            <div className="alert alert-warning py-2 mt-2 mb-0">
                              {geoError}
                            </div>
                          )}

                          {/* Hidden fields canónicos */}
                          <Field type="hidden" name="full_address" />
                          <Field type="hidden" name="latitude" />
                          <Field type="hidden" name="longitude" />
                          {/* Compat camel */}
                          <Field type="hidden" name="fullAddress" />
                          <Field type="hidden" name="streetNumber" />
                          <Field type="hidden" name="postalCode" />
                        </div>
                      </div>

                      {/* Botonera */}
                      {isEditing && (
                        <div className="d-flex flex-column flex-md-row gap-2 mt-3">
                          <button
                            type="submit"
                            className="btn btn-primary w-100 w-md-auto"
                          >
                            <i className="fa fa-save me-2"></i>
                            {t("profile.save_changes")}
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline-secondary w-100 w-md-auto"
                            onClick={() => {
                              setIsEditing(false);
                              setFieldValue(
                                "latitude",
                                userData?.location?.coordinates?.[1] ??
                                  initialLat
                              );
                              setFieldValue(
                                "longitude",
                                userData?.location?.coordinates?.[0] ??
                                  initialLng
                              );
                              setFieldValue(
                                "full_address",
                                pickAny(
                                  userData,
                                  "full_address",
                                  "fullAddress"
                                ) || ""
                              );
                              setFieldValue("street", userData.street || "");
                              setFieldValue(
                                "street_number",
                                pickAny(
                                  userData,
                                  "street_number",
                                  "streetNumber"
                                ) || ""
                              );
                              setFieldValue(
                                "postal_code",
                                pickAny(
                                  userData,
                                  "postal_code",
                                  "postalCode"
                                ) || ""
                              );
                              setFieldValue("city", userData.city || "");
                              setFieldValue(
                                "province",
                                userData.province || ""
                              );
                              setFieldValue(
                                "description",
                                userData.description || ""
                              );
                            }}
                          >
                            {t("profile.cancel")}
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Columna derecha: Logo */}
                    <div className="col-12 col-lg-4">
                      <div className="card section-card h-100">
                        <div className="card-body d-flex flex-column">
                          <h5 className="section-title d-flex align-items-center gap-2">
                            <i className="fa fa-image text-primary"></i>
                            {t("profile.logo_label") || "Organization Logo"}
                          </h5>

                          {isEditing ? (
                            <>
                              <label
                                htmlFor="logoInput"
                                className="dropzone border rounded-3 d-flex align-items-center justify-content-center text-center p-4"
                                style={{ cursor: "pointer" }}
                              >
                                <div>
                                  <i className="fa fa-upload fa-lg mb-2 text-primary"></i>
                                  <div className="small">
                                    {t("profile.logo_hint") ||
                                      "PNG o JPG hasta 1080x1080"}
                                  </div>
                                </div>
                              </label>

                              <input
                                id="logoInput"
                                type="file"
                                accept="image/png, image/jpeg"
                                className="d-none"
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (!file) return;
                                  const objectUrl = URL.createObjectURL(file);
                                  const img = new Image();
                                  img.src = objectUrl;
                                  img.onload = () => {
                                    if (img.width > 5000 || img.height > 5000) {
                                      alert(
                                        "La imagen debe tener 5000x5000 píxeles o menos."
                                      );
                                      e.target.value = null;
                                      URL.revokeObjectURL(objectUrl);
                                    } else {
                                      setPreview(objectUrl);
                                      setLogo(file);
                                    }
                                  };
                                }}
                              />

                              {preview && (
                                <img
                                  src={preview}
                                  alt="Preview"
                                  className="img-thumbnail mt-3 shadow-sm mx-auto"
                                  style={{ maxWidth: 220, maxHeight: 220 }}
                                />
                              )}
                            </>
                          ) : (
                            <div className="text-center">
                              <img
                                src={preview || defaultLogo}
                                alt="Logo"
                                className="img-thumbnail mt-2 shadow-sm"
                                style={{ maxWidth: 220, maxHeight: 220 }}
                              />
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Idiomas */}
                  <div className="mt-4">
                    <LanguageSelector />
                  </div>
                </Form>
              );
            }}
          </Formik>
        </div>
      </div>
    </div>
  );
};

export default ProfilePage;
