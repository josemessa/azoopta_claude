// AddressSection.jsx
import React from "react";
import { Field, ErrorMessage, useFormikContext } from "formik";

const get = (ac, type) =>
  ac.find((c) => (c.types || []).includes(type))?.long_name || "";
const getShort = (ac, type) =>
  ac.find((c) => (c.types || []).includes(type))?.short_name || "";

const getProvince = (ac) =>
  get(ac, "administrative_area_level_2") ||
  get(ac, "administrative_area_level_1");

const getMunicipality = (ac) =>
  get(ac, "administrative_area_level_3") ||
  get(ac, "administrative_area_level_4") ||
  get(ac, "locality") ||
  get(ac, "postal_town");

function buildAddressString({ street, streetNumber, postalCode }) {
  // ej: "Calle Geranio 15, 29649, España"
  const line1 = [street, streetNumber].filter(Boolean).join(" ");
  return [line1, postalCode, "España"].filter(Boolean).join(", ");
}

export default function AddressSection({ setGeocodeStatus, setGeoError }) {
  const { values, setFieldValue, setFieldError, setFieldTouched } =
    useFormikContext();
  const [loading, setLoading] = React.useState(false);
  const [msg, setMsg] = React.useState(null);

  const invalidateCoords = () => {
    setFieldValue("latitude", "", false);
    setFieldValue("longitude", "", false);
    setGeocodeStatus("idle");
    setGeoError("");
    setMsg(null);
  };

  const handleGeocode = async () => {
    setLoading(true);
    setMsg(null);
    setGeoError("");
    setGeocodeStatus("idle");

    try {
      const address = buildAddressString(values);
      const geocoder = new window.google.maps.Geocoder();

      geocoder.geocode(
        { address, componentRestrictions: { country: "ES" } },
        (results, status) => {
          setLoading(false);
          setFieldTouched("street", true, false);
          setFieldTouched("postalCode", true, false);

          if (status !== "OK" || !results?.length) {
            setFieldError("street", "No se pudo localizar esta dirección");
            setMsg("No se pudo localizar esta dirección. Revisa los datos.");
            setFieldValue("latitude", "", false);
            setFieldValue("longitude", "", false);
            setGeocodeStatus("error");
            return;
          }

          const r = results[0];
          const ac = r.address_components || [];
          const lat = r.geometry.location.lat();
          const lng = r.geometry.location.lng();

          const city = getMunicipality(ac) || values.city || "";
          const province = getProvince(ac) || values.province || "";
          const provinceCode =
            getShort(ac, "administrative_area_level_2") || null;

          // Guardar todo en Formik
          setFieldValue("latitude", Number(lat), true);
          setFieldValue("longitude", Number(lng), true);
          setFieldValue("city", city, true);
          setFieldValue("province", province, true);
          setFieldValue("provinceCode", provinceCode, true);
          setFieldValue("fullAddress", r.formatted_address, true);
          setFieldValue("placeId", r.place_id || "", true);

          setMsg("Dirección validada ✅");
          setGeocodeStatus("ok");
        }
      );
    } catch (e) {
      setLoading(false);
      setFieldError("street", "Error de geocodificación");
      setMsg("Error de geocodificación. Inténtalo de nuevo.");
      setGeocodeStatus("error");
    }
  };

  return (
    <div className="mb-3">
      <label className="form-label fw-semibold text-uppercase text-primary">
        Dirección
      </label>

      <div className="row g-2">
        <div className="col-md-6">
          <label className="form-label">Calle</label>
          <Field
            name="street"
            className="form-control"
            onChange={(e) => {
              setFieldValue("street", e.target.value);
              invalidateCoords();
            }}
          />
          <ErrorMessage
            name="street"
            component="div"
            className="invalid-feedback d-block"
          />
        </div>

        <div className="col-md-2">
          <label className="form-label">Nº</label>
          <Field
            name="streetNumber"
            className="form-control"
            onChange={(e) => {
              invalidateCoords();
              const val = e.target.value;
              setFieldValue("streetNumber", val); // camelCase
              setFieldValue("street_number", val); // snake_case
            }}
          />
        </div>

        <div className="col-md-4">
          <label className="form-label">Código postal</label>
          <Field
            name="postalCode"
            className="form-control"
            onChange={(e) => {
              setFieldValue("postalCode", e.target.value);
              invalidateCoords();
            }}
          />
          <ErrorMessage
            name="postalCode"
            component="div"
            className="invalid-feedback d-block"
          />
        </div>

        <div className="col-md-3">
          <label className="form-label">Municipio</label>
          <Field name="city" className="form-control" disabled />
        </div>
        <div className="col-md-3">
          <label className="form-label">Provincia</label>
          <Field name="province" className="form-control" disabled />
        </div>

        <div className="col-md-3 d-none">
          <label className="form-label">Latitud</label>
          <Field name="latitude" className="form-control" disabled />
        </div>
        <div className="col-md-3 d-none">
          <label className="form-label">Longitud</label>
          <Field name="longitude" className="form-control" disabled />
        </div>

        <div className="col-md-3 d-flex align-items-end">
          <button
            type="button"
            className="btn btn-outline-primary w-100"
            onClick={handleGeocode}
            disabled={loading}
          >
            {loading ? "Validando…" : "Validar dirección"}
          </button>
        </div>
      </div>

      {msg && <div className="form-text mt-1">{msg}</div>}

      {/* Hidden extra */}
      <Field type="hidden" name="provinceCode" />
      <Field type="hidden" name="fullAddress" />
      <Field type="hidden" name="placeId" />
    </div>
  );
}
