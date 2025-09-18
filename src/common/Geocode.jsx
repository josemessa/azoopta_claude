import React from "react";
import { Field, ErrorMessage, useFormikContext } from "formik";
import ProvinceMunicipalitySelect from "./ProvinceMunicipalitySelect";

// Helpers para extraer municipio/provincia del Geocoder
const get = (ac, type) => (ac.find(c => (c.types||[]).includes(type))?.long_name) || "";
const getShort = (ac, type) => (ac.find(c => (c.types||[]).includes(type))?.short_name) || "";

const getProvince = (ac) =>
  get(ac, "administrative_area_level_2") || get(ac, "administrative_area_level_1");

const getProvinceCode = (ac) =>
  getShort(ac, "administrative_area_level_2") || null;

const getMunicipality = (ac) =>
  get(ac, "administrative_area_level_3") ||
  get(ac, "administrative_area_level_4") ||
  get(ac, "locality") ||
  get(ac, "postal_town");

function buildAddressString({ street, streetNumber, postalCode, city, province }) {
  // Ej: "Calle Geranio 15, 29649 Mijas, Málaga, España"
  const line1 = [street, streetNumber].filter(Boolean).join(" ");
  const line2 = [postalCode, city].filter(Boolean).join(" ");
  return [line1, line2, province, "España"].filter(Boolean).join(", ");
}

export default function AddressManual() {
  const { values, setFieldValue, setFieldError, setFieldTouched } = useFormikContext();
  const [loading, setLoading] = React.useState(false);
  const [msg, setMsg] = React.useState(null);

  const handleGeocode = async () => {
    setLoading(true);
    setMsg(null);

    try {
      const address = buildAddressString(values);
      // Geocoder JS del Maps SDK (no hace falta Places)
      const geocoder = new window.google.maps.Geocoder();

      geocoder.geocode(
        {
          address,
          componentRestrictions: { country: "ES" },
        },
        (results, status) => {
          setLoading(false);
          setFieldTouched("street", true, false);
          setFieldTouched("city", true, false);
          setFieldTouched("province", true, false);

          if (status !== "OK" || !results || !results.length) {
            setFieldError("street", "No se pudo localizar esta dirección");
            setMsg("No se pudo localizar esta dirección. Revisa los datos.");
            // Limpia coords si había algo previo
            setFieldValue("latitude", null, false);
            setFieldValue("longitude", null, false);
            return;
          }

          const r = results[0];
          const ac = r.address_components || [];
          const lat = r.geometry.location.lat();
          const lng = r.geometry.location.lng();

          // Normaliza municipio/provincia
          const city = getMunicipality(ac) || values.city || "";
          const province = getProvince(ac) || values.province || "";
          const provinceCode = getProvinceCode(ac);

          // Guarda coords y normalizados
          setFieldValue("latitude", Number(lat), true);
          setFieldValue("longitude", Number(lng), true);
          setFieldValue("city", city, true);
          setFieldValue("province", province, true);
          setFieldValue("provinceCode", provinceCode, true);

          // Opcional: guarda la dirección formateada
          setFieldValue("fullAddress", r.formatted_address, true);

          setMsg("Dirección validada ✅");
        }
      );
    } catch (e) {
      setLoading(false);
      setFieldError("street", "Error de geocodificación");
      setMsg("Error de geocodificación. Inténtalo de nuevo.");
    }
  };

  // Si el usuario edita algo, invalida coords previas
  const invalidateCoords = () => {
    setFieldValue("latitude", null, false);
    setFieldValue("longitude", null, false);
  };

  return (
    <div className="mb-3">
      <label className="form-label fw-semibold text-uppercase text-primary">Dirección</label><br></br>
      <small className="text-danger">Ajuste la direccion hasta que el mapa muestre el punto exacto de la ubicación</small>

      <div className="row g-2">
        <div className="col-md-6">
          <label className="form-label">Calle</label>
          <Field name="street" className="form-control" onChange={(e)=>{ invalidateCoords(); setFieldValue("street", e.target.value); }} />
          <ErrorMessage name="street" component="div" className="invalid-feedback d-block" />
        </div>
        <div className="col-md-2">
          <label className="form-label">Nº</label>
          <Field name="streetNumber" className="form-control" onChange={(e)=>{ invalidateCoords(); setFieldValue("streetNumber", e.target.value); }} />
        </div>
        <div className="col-md-4">
          <label className="form-label">Código postal</label>
          <Field name="postalCode" className="form-control" onChange={(e)=>{ invalidateCoords(); setFieldValue("postalCode", e.target.value); }} />
          <ErrorMessage name="postalCode" component="div" className="invalid-feedback d-block" />
        </div>

     
        <div className="w-100 d-flex justify-content-center align-items-center"> 
          <button type="button" className="btn  btn-outline-primary w-100" onClick={handleGeocode} disabled={loading}>
            {loading ? "Validando…" : "Validar dirección"}
          </button>
        </div>
      </div>

      {msg && <div className="form-text mt-1">{msg}</div>}

      {/* Campos ocultos para backend */}
      <Field type="hidden" name="latitude" />
      <Field type="hidden" name="longitude" />
      <Field type="hidden" name="provinceCode" />
      <Field type="hidden" name="fullAddress" />
    </div>
  );
}
