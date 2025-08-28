import React, { useState, useEffect, useMemo, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useTranslation } from "react-i18next";
import { Formik, Form, Field, useFormikContext } from "formik";
import LanguageSelector from "../../common/LanguageSelector";
import defaultLogo from "../../src/assets/logo-noname.png";
import { loginSuccess } from "../../src/redux/slices/authSlice";
import { useNavigate } from "react-router-dom";
import { GoogleMap, Marker } from "@react-google-maps/api";
/* ---------- Helpers para Google address_components ---------- */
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
/* ---------- Autocomplete embebido para este formulario ---------- */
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
      // Rellenar todos los campos que espera el backend
      setFieldValue("full_address", place.formatted_address || "");
      setFieldValue("street", parsed.street || "");
      setFieldValue("street_number", parsed.street_number || "");
      setFieldValue("postal_code", parsed.postal_code || "");
      setFieldValue("city", parsed.city || "");
      setFieldValue("province", parsed.province || "");
      setFieldValue("latitude", lat);
      setFieldValue("longitude", lng);
    };
    ac.addListener("place_changed", onChange);
    // no enviar el form al pulsar Enter dentro del input
    const preventEnter = (e) => e.key === "Enter" && e.preventDefault();
    inputRef.current.addEventListener("keydown", preventEnter);
    return () => {
      window.google?.maps?.event?.clearInstanceListeners?.(ac);
      inputRef.current?.removeEventListener("keydown", preventEnter);
    };
  }, [setFieldValue, countryRestriction]);
  return (
    <div className="mb-2">
      <label className="form-label">{label}</label>
      <input
        ref={inputRef}
        type="text"
        className="form-control"
        placeholder="Escribe y elige una dirección…"
        defaultValue={values.full_address || ""}
        autoComplete="off"
      />
    </div>
  );
};
const ProfilePage = () => {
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
      setPreview(`http://localhost:3001${userData.logo}`);
    } else {
      setPreview(null);
    }
  }, [userData]);
  if (!userData) return <p>{t("profile.loading")}</p>;
  // Coordenadas iniciales (GeoJSON: [lng, lat])
  const initialLat = userData?.location?.coordinates?.[1] ?? 40.4168;
  const initialLng = userData?.location?.coordinates?.[0] ?? -3.7038;
  const mapContainerStyle = useMemo(
    () => ({ width: "100%", height: "260px", borderRadius: "0.5rem" }),
    []
  );
  const fields = [
    { name: "agency_type", label: t("profile.agency_type") },
    { name: "name", label: t("profile.name") },
    { name: "cif", label: t("profile.cif"), readOnly: true },
    { name: "social_name", label: t("profile.social_name"), readOnly: true },
    { name: "email", label: t("profile.email") },
    { name: "phone", label: t("profile.phone") },
    { name: "street", label: t("profile.street"), readOnly: true },
    {
      name: "street_number",
      label: t("profile.street_number"),
      readOnly: true,
    },
    { name: "postal_code", label: t("profile.postal_code"), readOnly: true },
    { name: "city", label: t("profile.city"), readOnly: true },
    { name: "province", label: t("profile.province"), readOnly: true },
  ];
  // Reverse geocoding al mover/clicar en el mapa
  const reverseGeocodeAndFill = (lat, lng, setFieldValue) => {
    if (!window.google?.maps?.Geocoder) {
      setFieldValue("latitude", lat);
      setFieldValue("longitude", lng);
      return;
    }
    setIsGeocoding(true);
    setGeoError("");
    new window.google.maps.Geocoder().geocode(
      { location: { lat, lng } },
      (results, status) => {
        setIsGeocoding(false);
        if (status !== "OK" || !results?.length) {
          setGeoError(
            t("profile.geo_error") ||
              "No se pudo obtener la dirección para esta posición."
          );
          setFieldValue("latitude", lat);
          setFieldValue("longitude", lng);
          return;
        }
        const r = results[0];
        const parsed = parseAddressComponents(r.address_components || []);
        setFieldValue("full_address", r.formatted_address || "");
        setFieldValue("street", parsed.street || "");
        setFieldValue("street_number", parsed.street_number || "");
        setFieldValue("postal_code", parsed.postal_code || "");
        setFieldValue("city", parsed.city || "");
        setFieldValue("province", parsed.province || "");
        setFieldValue("latitude", lat);
        setFieldValue("longitude", lng);
      }
    );
  };
  // Initial values (incluye dirección completa y coords ocultas)
  const initialValues = fields.reduce(
    (acc, field) => {
      acc[field.name] = userData[field.name] ?? "";
      return acc;
    },
    {
      full_address: userData.full_address || "",
      latitude: initialLat,
      longitude: initialLng,
    }
  );
  return (
    <div className="container mt-4">
      <div className="d-flex justify-content-between align-items-center flex-wrap mb-3">
        <h2 className="mb-2">{t("profile.title")}</h2>
        {!isEditing && (
          <button
            className="btn btn-outline-primary btn-sm d-flex align-items-center"
            onClick={() => setIsEditing(true)}
          >
            <i className="fas fa-edit me-2"></i> {t("profile.edit")}
          </button>
        )}
      </div>
      <div className="card shadow-sm border-0">
        <div className="card-body">
          {successMessage && (
            <div className="alert alert-success" role="alert">
              {successMessage}
            </div>
          )}
          <Formik
            enableReinitialize
            initialValues={initialValues}
            onSubmit={async (values) => {
              try {
                const formData = new FormData();
                Object.entries(values).forEach(([k, v]) =>
                  formData.append(k, v ?? "")
                );
                if (logo) formData.append("logo", logo);
                const response = await fetch(
                  `http://localhost:3001/entity/update/${userData._id}`,
                  {
                    method: "PUT",
                    headers: {
                      Authorization: `Bearer ${localStorage.getItem("token")}`,
                    },
                    body: formData,
                  }
                );
                if (!response.ok) throw new Error("Error al actualizar");
                const result = await response.json();
                const newToken = response.headers.get("refresh-short-token");
                if (newToken) localStorage.setItem("token", newToken);
                localStorage.setItem("authData", JSON.stringify(result.data));
                dispatch(
                  loginSuccess({
                    entity: result.data,
                    token: newToken,
                  })
                );
                setIsEditing(false);
                setSuccessMessage("Los cambios se han guardado correctamente.");
                setTimeout(() => {
                  setSuccessMessage("");
                  navigate("/profile");
                }, 3000);
              } catch (err) {
                console.error("Error en la actualización:", err);
                alert("Hubo un error al guardar los datos.");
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
                  <div className="container p-3 p-md-4">
                    <div className="row">
                      {/* Columna izquierda: formulario + dirección */}
                      <div className="col-md-8">
                        {fields.map((field) => (
                          <div
                            key={field.name}
                            className="d-flex align-items-center mb-2 flex-wrap"
                          >
                            <label
                              className="me-2 fw-semibold text-muted"
                              style={{ minWidth: "150px" }}
                            >
                              {field.label}:
                            </label>
                            {isEditing ? (
                              <Field
                                name={field.name}
                                className="form-control form-control-sm"
                                style={{ maxWidth: "300px" }}
                                readOnly={field.readOnly}
                                disabled={field.readOnly}
                                title={
                                  field.readOnly
                                    ? t("profile.readonly_hint") ||
                                      "Este campo no puede editarse"
                                    : undefined
                                }
                              />
                            ) : (
                              <span>{values[field.name] || "-"}</span>
                            )}
                          </div>
                        ))}
                        {/* --- Autocomplete visible en modo edición --- */}
                        {isEditing && (
                          <InlineAddressAutocomplete
                            label={
                              t("profile.address_autocomplete") ||
                              "Dirección (autocompletar)"
                            }
                          />
                        )}
                        {/* --- Mapa con marcador --- */}
                        <div className="mt-3">
                          <label className="fw-semibold text-muted mb-2">
                            {t("profile.location") || "Ubicación"}
                          </label>
                          <div className="border rounded">
                            <GoogleMap
                              mapContainerStyle={mapContainerStyle}
                              center={center}
                              zoom={14}
                              options={{
                                disableDefaultUI: true,
                                zoomControl: true,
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
                              `${values.street || ""} ${
                                values.street_number || ""
                              }, ${values.postal_code || ""} ${
                                values.city || ""
                              }`
                            )}
                          </small>
                          {geoError && (
                            <div className="alert alert-warning py-1 mt-2 mb-0">
                              {geoError}
                            </div>
                          )}
                        </div>
                        {/* Hidden fields para enviar al backend */}
                        <Field type="hidden" name="full_address" />
                        <Field type="hidden" name="latitude" />
                        <Field type="hidden" name="longitude" />
                        {isEditing && (
                          <div className="d-flex gap-2 mt-4">
                            <button
                              type="submit"
                              className="btn btn-sm btn-secondary"
                            >
                              {t("profile.save_changes")}
                            </button>
                            <button
                              type="button"
                              className="btn btn-sm btn-secondary"
                              onClick={() => {
                                setIsEditing(false);
                                // Restaurar valores originales
                                setFieldValue("latitude", initialLat);
                                setFieldValue("longitude", initialLng);
                                setFieldValue(
                                  "full_address",
                                  userData.full_address || ""
                                );
                                setFieldValue("street", userData.street || "");
                                setFieldValue(
                                  "street_number",
                                  userData.street_number || ""
                                );
                                setFieldValue(
                                  "postal_code",
                                  userData.postal_code || ""
                                );
                                setFieldValue("city", userData.city || "");
                                setFieldValue(
                                  "province",
                                  userData.province || ""
                                );
                              }}
                            >
                              {t("profile.cancel")}
                            </button>
                          </div>
                        )}
                      </div>
                      {/* Columna derecha: logo */}
                      <div className="col-md-4 d-flex flex-column align-items-start mt-4 mt-md-0">
                        <label className="fw-semibold text-muted mb-2">
                          {t("profile.logo_label") || "Organization Logo"}
                        </label>
                        {isEditing ? (
                          <>
                            <input
                              type="file"
                              accept="image/png, image/jpeg"
                              className="form-control mb-2"
                              onChange={(e) => {
                                const file = e.target.files[0];
                                if (file) {
                                  const objectUrl = URL.createObjectURL(file);
                                  const img = new Image();
                                  img.src = objectUrl;
                                  img.onload = () => {
                                    if (img.width > 1080 || img.height > 1080) {
                                      alert(
                                        "La imagen debe tener 1080x1080 píxeles o menos."
                                      );
                                      e.target.value = null;
                                      URL.revokeObjectURL(objectUrl);
                                    } else {
                                      setPreview(objectUrl);
                                      setLogo(file);
                                    }
                                  };
                                }
                              }}
                            />
                            {preview && (
                              <img
                                src={preview}
                                alt="Preview"
                                className="img-thumbnail mt-2"
                                style={{
                                  maxWidth: "200px",
                                  maxHeight: "200px",
                                }}
                              />
                            )}
                          </>
                        ) : (
                          <img
                            src={preview || defaultLogo}
                            alt="Logo"
                            className="img-thumbnail mt-2"
                            style={{ maxWidth: "200px", maxHeight: "200px" }}
                          />
                        )}
                      </div>
                      <LanguageSelector />
                    </div>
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
