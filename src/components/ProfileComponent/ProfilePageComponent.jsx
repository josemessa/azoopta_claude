import React, { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useTranslation } from "react-i18next";
import { Formik, Form, Field } from "formik";
import LanguageSelector from "../../common/LanguageSelector";
import defaultLogo from "../../assets/logo-noname.png";
import { loginSuccess } from "../../redux/slices/authSlice";
import { useNavigate } from "react-router-dom";
import { GoogleMap, Marker } from "@react-google-maps/api";
import { useAuthFetchJSON } from "../../customHooks/useAuthFetchJSON";
import { useToast } from "../../customHooks/useToast";
import Loader from "../../common/Loader";
import Geocode from "../../common/Geocode";

const API = import.meta.env.VITE_API_URL;

/* ---------- Helpers ---------- */
const pickAny = (obj, ...keys) =>
  keys.reduce(
    (acc, k) => (acc !== undefined && acc !== null ? acc : obj?.[k]),
    undefined
  );

// Normaliza strings para comparar (quita acentos, minúsculas)
const norm = (s = "") =>
  s
    .toString()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

/** Mapa CP(2 dígitos) -> Provincia (España) */
const ES_CP_PROVINCES = {
  "01": "Álava",
  "02": "Albacete",
  "03": "Alicante",
  "04": "Almería",
  "05": "Ávila",
  "06": "Badajoz",
  "07": "Illes Balears",
  "08": "Barcelona",
  "09": "Burgos",
  10: "Cáceres",
  11: "Cádiz",
  12: "Castellón",
  13: "Ciudad Real",
  14: "Córdoba",
  15: "A Coruña",
  16: "Cuenca",
  17: "Girona",
  18: "Granada",
  19: "Guadalajara",
  20: "Gipuzkoa",
  21: "Huelva",
  22: "Huesca",
  23: "Jaén",
  24: "León",
  25: "Lleida",
  26: "La Rioja",
  27: "Lugo",
  28: "Madrid",
  29: "Málaga",
  30: "Murcia",
  31: "Navarra",
  32: "Ourense",
  33: "Asturias",
  34: "Palencia",
  35: "Las Palmas",
  36: "Pontevedra",
  37: "Salamanca",
  38: "Santa Cruz de Tenerife",
  39: "Cantabria",
  40: "Segovia",
  41: "Sevilla",
  42: "Soria",
  43: "Tarragona",
  44: "Teruel",
  45: "Toledo",
  46: "València",
  47: "Valladolid",
  48: "Bizkaia",
  49: "Zamora",
  50: "Zaragoza",
  51: "Ceuta",
  52: "Melilla",
};

const provinceMatchesPostal = (postalCode, province) => {
  if (!postalCode || !/^\d{5}$/.test(postalCode)) return true; // si no hay CP, no bloqueamos aquí
  const prefix = postalCode.slice(0, 2);
  const expected = ES_CP_PROVINCES[prefix];
  if (!expected) return true;
  return norm(province).includes(norm(expected));
};

// Campos de dirección que se ocultan en edición (los gestiona Geocode)
const READONLY_ADDRESS_FIELDS = new Set([
  "street",
  "street_number",
  "postal_code",
  "city",
  "province",
]);
const HIDE_WHEN_EDITING = new Set(["agency_type", "cif", "social_name"]);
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
  const [geocodeStatus, setGeocodeStatus] = useState("idle"); // 'idle' | 'ok' | 'error'

  const dispatch = useDispatch();
  const navigate = useNavigate();

  useEffect(() => {
    if (userData?.logo && !userData.logo.startsWith("blob:")) {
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
    () => ({ width: "100%", height: 500, borderRadius: "12px" }),
    []
  );

  // Campos editables/solo lectura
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
    // Dirección (rellena Geocode; en edición se ocultan)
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

  // Iniciales (snake + camel)
  const initialValues = fields.reduce(
    (acc, f) => {
      acc[f.name] = pickAny(userData, f.name, ...(f.alts || [])) ?? "";
      return acc;
    },
    {
      fullAddress: pickAny(userData, "fullAddress", "full_address") || "",
      street: pickAny(userData, "street") || "",
      streetNumber: pickAny(userData, "streetNumber", "street_number") || "",
      postalCode: pickAny(userData, "postalCode", "postal_code") || "",
      city: pickAny(userData, "city") || "",
      province: pickAny(userData, "province") || "",
      provinceCode: pickAny(userData, "provinceCode") || "",
      latitude: userData?.location?.coordinates?.[1] ?? initialLat,
      longitude: userData?.location?.coordinates?.[0] ?? initialLng,
      full_address: pickAny(userData, "full_address", "fullAddress") || "",
      street_number: pickAny(userData, "street_number", "streetNumber") || "",
      postal_code: pickAny(userData, "postal_code", "postalCode") || "",
      placeId: pickAny(userData, "placeId") || "",
      paypal_email: userData?.paypal_email || "",
      stripe_account_id: userData?.stripe_account_id || "",
      thank_you_message: userData?.thank_you_message || "",
    }
  );

  // Si ya hay dirección/coords válidas al cargar, la damos por verificada
  useEffect(() => {
    const lat = Number(initialValues.latitude);
    const lng = Number(initialValues.longitude);
    const hasMinAddress =
      !!initialValues.street &&
      !!initialValues.city &&
      !!initialValues.province;
    if (
      Number.isFinite(lat) &&
      lat >= -90 &&
      lat <= 90 &&
      Number.isFinite(lng) &&
      lng >= -180 &&
      lng <= 180 &&
      hasMinAddress
    ) {
      setGeocodeStatus("ok");
    } else {
      setGeocodeStatus("idle");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userData?._id]);

  // Validación estricta antes de enviar
  const validate = (values) => {
    const errors = {};
    const lat = Number(values.latitude);
    const lng = Number(values.longitude);

    if (geocodeStatus !== "ok") {
      errors.fullAddress =
        t("profile.errors.address_not_verified") ||
        "La dirección no está verificada.";
    }

    if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
      errors.latitude =
        t("profile.errors.required_coords_lat") || "Latitud inválida.";
    }
    if (!Number.isFinite(lng) || lng < -180 || lng > 180) {
      errors.longitude =
        t("profile.errors.required_coords_lng") || "Longitud inválida.";
    }

    if (!values.street?.trim())
      errors.street =
        t("register.errors.required_street") || "Calle requerida.";
    if (!values.city?.trim())
      errors.city = t("register.errors.required_city") || "Ciudad requerida.";
    if (!values.province?.trim())
      errors.province =
        t("register.errors.required_province") || "Provincia requerida.";

    if (!values.postalCode?.trim()) {
      errors.postalCode =
        t("register.errors.required_postal") || "Código postal requerido.";
    } else if (!/^\d{5}$/.test(values.postalCode)) {
      errors.postalCode =
        t("register.errors.invalid_postal") || "Código postal inválido.";
    }

    // Coherencia CP ↔ Provincia (España)
    if (
      values.postalCode &&
      values.province &&
      !provinceMatchesPostal(values.postalCode, values.province)
    ) {
      const msg =
        t("profile.errors.postal_province_mismatch") ||
        "El código postal no corresponde con la provincia seleccionada.";
      errors.province = msg;
      errors.postalCode = errors.postalCode || msg;
    }

    return errors;
  };
  const buildAddressString = ({
    street,
    streetNumber,
    postalCode,
    city,
    province,
  }) => {
    const line1 = [street, streetNumber].filter(Boolean).join(" ");
    const line2 = [postalCode, city].filter(Boolean).join(" ");
    return [line1, line2, province, "España"].filter(Boolean).join(", ");
  };
  const mirrorAddressFields = (vals, setFieldValue) => {
    const pairs = [
      ["street", "street"],
      ["streetNumber", "street_number"],
      ["postalCode", "postal_code"],
      ["city", "city"],
      ["province", "province"],
      ["fullAddress", "full_address"],
      ["provinceCode", "province_code"],
    ];

    for (const [camel, snake] of pairs) {
      const vCamel = vals[camel] ?? "";
      const vSnake = vals[snake] ?? "";

      if (vCamel && vCamel !== vSnake) setFieldValue(snake, vCamel);
      if (vSnake && vSnake !== vCamel) setFieldValue(camel, vSnake);
    }
  };

  return (
    <div className="py-4 py-md-5">
      {/* Header */}
      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
        <div className="flex-grow-1">
          <h2 className="page-title m-0">{t("profile.title")}</h2>
          <p className="text-muted small mb-0">
            {t("profile.subtitle", "Gestiona los datos de tu organización")}
          </p>
        </div>
        {!isEditing && (
          <button
            className="btn btn-primary btn-modern w-md-auto mt-2 mt-md-0"
            onClick={() => setIsEditing(true)}
          >
            <i className="fas fa-edit me-2"></i> {t("profile.edit")}
          </button>
        )}
      </div>

      <Formik
        enableReinitialize
        initialValues={initialValues}
        validate={validate}
        onSubmit={async (values, { setSubmitting }) => {
          try {
            // 1) Espejo camel <-> snake
            mirrorAddressFields(values, (k, v) => (values[k] = v));

            // 2) Normaliza strings
            const normStr = (s) =>
              typeof s === "string" ? s.replace(/\s+/g, " ").trim() : s;
            [
              "street",
              "street_number",
              "postal_code",
              "city",
              "province",
              "full_address",
              "province_code",
            ].forEach((k) => {
              values[k] = normStr(values[k] ?? "");
            });
            values.latitude = Number(values.latitude);
            values.longitude = Number(values.longitude);

            // 3) Recompón SIEMPRE el full_address desde los snake actuales
            const line1 = [values.street, values.street_number]
              .filter(Boolean)
              .join(" ");
            const line2 = [values.postal_code, values.city]
              .filter(Boolean)
              .join(" ");
            values.full_address = [line1, line2, values.province, "España"]
              .filter(Boolean)
              .join(", ");

            // 4) Payload solo snake
            const payload = {
              agency_type: values.agency_type || values.destination || "",
              name: values.name || values.companyName || "",
              social_name: values.social_name || values.socialReason || "",
              email: values.email || values.entityEmail || "",
              phone: values.phone || values.entityPhone || "",
              description: values.description || "",

              street: values.street,
              street_number: values.street_number,
              postal_code: values.postal_code,
              city: values.city,
              province: values.province,
              province_code: values.province_code || values.provinceCode || "",
              country: "ES",
              placeId: values.placeId || "",
              full_address: values.full_address,

              latitude: values.latitude,
              longitude: values.longitude,
              paypal_email: values.paypal_email || "",
              stripe_account_id: values.stripe_account_id || "",
              thank_you_message: values.thank_you_message || "",
            };

            let options;
            if (logo) {
              const fd = new FormData();
              fd.append("logo", logo);
              Object.entries(payload).forEach(([k, v]) =>
                fd.append(k, String(v ?? ""))
              );
              options = { method: "PUT", body: fd, isFormData: true };
            } else {
              options = { method: "PUT", body: payload };
            }

            const res = await fetchJSON(
              `${API}/entity/update/${userData._id}`,
              options
            );
            // --- REFRESH STORAGE + STORE ---
            const newToken =
              res?.token || res?.token_refresh || localStorage.getItem("token");

            if (newToken) localStorage.setItem("token", newToken);

            // Guarda la entidad actualizada en localStorage
            if (res?.data) {
              localStorage.setItem("authData", JSON.stringify(res.data));

              // Actualiza Redux para que userData se regenere (y los initialValues futuros también)
              dispatch(
                loginSuccess({
                  entity: res.data,
                  token: newToken,
                })
              );

              // Actualiza la previsualización del logo si cambió
              const newLogo = res.data.logo;
              const nextPreview = newLogo
                ? newLogo.startsWith("http")
                  ? newLogo
                  : `${API}${newLogo}`
                : null;
              setPreview(nextPreview);
            }

            // Feedback UI
            setIsEditing(false);
            setSuccessMessage(
              t("profile.saved_ok") ||
              "Los cambios se han guardado correctamente."
            );
            setTimeout(() => setSuccessMessage(""), 1500);
            if (res?.data) {
              resetForm({
                values: {
                  ...values,
                  // refleja siempre desde res.data (snake/camel donde toque)
                  full_address: res.data.full_address || "",
                  street: res.data.street || "",
                  street_number: res.data.street_number || "",
                  postal_code: res.data.postal_code || "",
                  city: res.data.city || "",
                  province: res.data.province || "",
                  province_code: res.data.province_code || "",
                  latitude:
                    res.data?.location?.coordinates?.[1] ?? values.latitude,
                  longitude:
                    res.data?.location?.coordinates?.[0] ?? values.longitude,
                  // compat camel
                  fullAddress: res.data.full_address || "",
                  streetNumber: res.data.street_number || "",
                  postalCode: res.data.postal_code || "",
                  provinceCode: res.data.province_code || "",
                  placeId: res.data.placeId || "",
                },
              });
            }
          } catch (e) {
            console.error(e);
          } finally {
            setSubmitting(false);
          }
        }}
      >
        {({ values, resetForm, setFieldValue, errors }) => {
          const center = {
            lat: Number(values.latitude) || initialLat,
            lng: Number(values.longitude) || initialLng,
          };

          return (
            <Form>
              <div className="row g-4">
                {/* IZQUIERDA: Datos + Logo */}
                <div className="col-12 col-lg-8">
                  <div className="card border-0 shadow-modern rounded-4 overflow-hidden">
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
                        {/* Logo */}
                        <div className="col-12 col-md-4">
                          <h5 className="section-title d-flex align-items-center gap-2 mb-3">
                            <i className="fa fa-image text-primary"></i>
                            {t("profile.logo_label") || "Logo representativo"}
                          </h5>

                          {isEditing ? (
                            <>
                              <label
                                htmlFor="logoInput"
                                className="dropzone border rounded-3 d-flex align-items-center justify-content-center text-center p-4"
                                style={{ cursor: "pointer", minHeight: 140 }}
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
                                  className="img-thumbnail mt-3 shadow-sm mx-auto d-block"
                                  style={{ maxWidth: 240, maxHeight: 240 }}
                                />
                              )}
                            </>
                          ) : (
                            <div className="text-center">
                              <img
                                src={preview || defaultLogo}
                                alt="Logo"
                                className="img-thumbnail mt-2 shadow-sm"
                                style={{ maxWidth: 240, maxHeight: 240 }}
                              />
                            </div>
                          )}
                        </div>

                        {/* Campos */}
                        <div className="col-12 col-md-8">
                          <h5 className="section-title d-flex align-items-center gap-2 mb-3">
                            <i className="fa fa-building text-primary"></i>
                            {t("profile.org_data", "Datos de la entidad")}
                          </h5>

                          <div className="row g-3">
                            {fields.map((field) => {
                              // Ocultar dirección en edición (se gestiona con Geocode)
                              if (
                                isEditing &&
                                (READONLY_ADDRESS_FIELDS.has(field.name) ||
                                  HIDE_WHEN_EDITING.has(field.name))
                              ) {
                                return null;
                              }

                              return (
                                <div
                                  key={field.name}
                                  className={`col-12 ${field.name === "description"
                                    ? ""
                                    : "col-sm-6"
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
                                          t(
                                            "profile.description_placeholder"
                                          ) ||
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
                              );
                            })}
                          </div>

                          {/* Geocode visible sólo en edición */}
                          {isEditing && (
                            <div className="mt-3">
                              <Geocode
                                country="ES"
                                label={
                                  t("register.address_autocomplete") ||
                                  "Dirección (autocompletar)"
                                }
                                onStart={() => {
                                  setIsGeocoding(true);
                                  setGeoError("");
                                  setGeocodeStatus("idle");
                                }}
                                onError={(msg) => {
                                  setIsGeocoding(false);
                                  setGeoError(
                                    msg ||
                                    t("profile.geocode_error") ||
                                    "No se pudo validar la dirección."
                                  );
                                  setGeocodeStatus("error");
                                }}
                                onDone={() => {
                                  setIsGeocoding(false);
                                  setTimeout(() => {
                                    mirrorAddressFields(values, setFieldValue);

                                    // 👇 Forzamos coherencia streetNumber -> street_number
                                    if (
                                      values.streetNumber &&
                                      !values.street_number
                                    ) {
                                      setFieldValue(
                                        "street_number",
                                        values.streetNumber
                                      );
                                    }
                                    if (
                                      values.street_number &&
                                      !values.streetNumber
                                    ) {
                                      setFieldValue(
                                        "streetNumber",
                                        values.street_number
                                      );
                                    }

                                    // CP vs provincia
                                    const postal =
                                      values.postalCode ||
                                      values.postal_code ||
                                      "";
                                    const prov = values.province || "";
                                    const ok = provinceMatchesPostal(
                                      postal,
                                      prov
                                    );

                                    if (!ok) {
                                      setGeoError(
                                        t(
                                          "profile.errors.postal_province_mismatch"
                                        ) ||
                                        "El código postal no corresponde con la provincia seleccionada."
                                      );
                                      setGeocodeStatus("error");
                                    } else {
                                      setGeoError("");
                                      setGeocodeStatus("ok");
                                    }
                                  }, 0);
                                }}
                              />
                              {(geoError || geocodeStatus === "error") && (
                                <div className="text-danger small mt-2">
                                  {geoError ||
                                    t("profile.errors.address_not_verified") ||
                                    "La dirección no está verificada."}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                        {/* Donaciones */}
                        <div className="col-12 mt-4">
                          <div className="card border-0 shadow-modern rounded-4 overflow-hidden">
                            <div className="card-body p-3 p-md-4">
                              <h5 className="section-title d-flex align-items-center gap-2 mb-3">
                                <i className="fa fa-hand-holding-heart text-success"></i>
                                {t("profile.donations", "Donaciones")}
                              </h5>

                              <div className="row g-3">
                                {/* PayPal email */}
                                <div className="col-12 col-md-6">
                                  <label className="form-label small text-muted mb-1">
                                    {t("profile.paypal_email", "Cuenta de PayPal")}
                                  </label>
                                  {isEditing ? (
                                    <Field
                                      name="paypal_email"
                                      type="email"
                                      className="form-control form-control-sm modern-input"
                                      placeholder="donaciones@refugio.com"
                                    />
                                  ) : (
                                    <div className="read-cell">
                                      {values.paypal_email || "-"}
                                    </div>
                                  )}
                                </div>

                                {/* Stripe account ID */}
                                <div className="col-12 col-md-6">
                                  <label className="form-label small text-muted mb-1">
                                    {t("profile.stripe_account_id", "Cuenta Stripe (ID)")}
                                  </label>
                                  {isEditing ? (
                                    <Field
                                      name="stripe_account_id"
                                      type="text"
                                      className="form-control form-control-sm modern-input"
                                      placeholder="acct_1234abcd..."
                                    />
                                  ) : (
                                    <div className="read-cell">
                                      {values.stripe_account_id || "-"}
                                    </div>
                                  )}
                                </div>

                                {/* Mensaje de agradecimiento */}
                                <div className="col-12">
                                  <label className="form-label small text-muted mb-1">
                                    {t("profile.thank_you_message", "Mensaje de agradecimiento")}
                                  </label>
                                  {isEditing ? (
                                    <Field
                                      as="textarea"
                                      name="thank_you_message"
                                      className="form-control form-control-sm modern-input"
                                      rows={3}
                                      placeholder={t("profile.thank_you_message_placeholder", "Ej: ¡Gracias por apoyar a nuestros peludos! 💚")}
                                    />
                                  ) : (
                                    <div className="read-cell">
                                      {values.thank_you_message || "-"}
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>

                      </div>

                      {/* Acciones */}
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
                              setGeoError("");
                              setGeocodeStatus("idle");
                              // restaurar valores iniciales
                              resetForm({
                                values: {
                                  ...initialValues,
                                  latitude:
                                    userData?.location?.coordinates?.[1] ??
                                    initialLat,
                                  longitude:
                                    userData?.location?.coordinates?.[0] ??
                                    initialLng,
                                },
                              });
                            }}
                          >
                            {t("profile.cancel")}
                          </button>
                        </div>
                      )}

                      {/* Hidden fields */}
                      <Field type="hidden" name="fullAddress" />
                      <Field type="hidden" name="street" />
                      <Field type="hidden" name="streetNumber" />
                      <Field type="hidden" name="postalCode" />
                      <Field type="hidden" name="city" />
                      <Field type="hidden" name="province" />
                      <Field type="hidden" name="provinceCode" />
                      <Field type="hidden" name="latitude" />
                      <Field type="hidden" name="longitude" />
                      <Field type="hidden" name="placeId" />
                      {/* Compat (snake) */}
                      <Field type="hidden" name="full_address" />
                      <Field type="hidden" name="street_number" />
                      <Field type="hidden" name="postal_code" />
                    </div>
                  </div>
                </div>

                {/* DERECHA: Mapa */}
                <div className="col-12 col-lg-4">
                  <div className="card border-0 shadow-modern rounded-4 overflow-hidden h-100">
                    <div className="card-body p-3 p-md-4">
                      <h5 className="section-title d-flex align-items-center gap-2 mb-3">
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
                            draggable: false,
                            scrollwheel: false,
                            disableDoubleClickZoom: true,
                            gestureHandling: "none",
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
                          values.fullAddress ||
                          values.full_address ||
                          `${values.street || ""} ${values.streetNumber || values.street_number || ""
                          }, ${values.postalCode || values.postal_code || ""} ${values.city || ""
                          }`
                        )}
                      </small>

                      {geoError && (
                        <div className="alert alert-warning py-2 mt-2 mb-0">
                          {geoError}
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
      <footer className="text-center mt-3 small">
        © {new Date().getFullYear()} Azoopta. Todos los derechos reservados.
      </footer>
    </div>
  );
};

export default ProfilePage;
