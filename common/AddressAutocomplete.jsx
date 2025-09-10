import React, { useEffect, useRef } from "react";
import { useFormikContext } from "formik";

function getField(ac, type) {
  const comp = ac.find(c => (c.types || []).includes(type));
  return comp ? comp.long_name : "";
}
function getStreet(ac) {
  const route = getField(ac, "route");
  const subpremise = getField(ac, "subpremise");
  return [route, subpremise].filter(Boolean).join(" ");
}
const getStreetNumber = ac => getField(ac, "street_number");
const getCity = ac =>
  getField(ac, "locality") ||
  getField(ac, "postal_town") ||
  getField(ac, "administrative_area_level_3");
const getProvince = ac =>
  getField(ac, "administrative_area_level_2") ||
  getField(ac, "administrative_area_level_1");
const getPostalCode = ac => getField(ac, "postal_code");

const hasMinimum = ({ city, province, postalCode }) => {
  const okCP = postalCode && /^\d{5}$/.test(postalCode);
  const okCityProv = !!city && !!province;
  return okCP || okCityProv;
};

const AddressAutocomplete = ({
  label = "Dirección (autocompletar)",
  name = "fullAddress",
  className = "form-control",
  placeholder = "Escribe la dirección…",
}) => {
  const inputRef = useRef(null);
  const { values, errors, touched, setFieldValue, setFieldTouched, setFieldError } = useFormikContext();

  // Inicializa Google Places
  useEffect(() => {
    if (!window.google?.maps?.places || !inputRef.current) return;

    const options = {
      componentRestrictions: { country: ["es"] },
      fields: ["address_components", "geometry", "formatted_address", "name"],
      types: ["address"],
    };
    const autocomplete = new window.google.maps.places.Autocomplete(inputRef.current, options);

    const onPlace = () => {
      const place = autocomplete.getPlace();
      if (!place || !place.address_components || !place.geometry) return;

      const ac = place.address_components;
      const lat = place.geometry.location.lat();
      const lng = place.geometry.location.lng();

      const street = getStreet(ac) || values.street || "";
      const streetNumber = getStreetNumber(ac) || values.streetNumber || "";
      const city = getCity(ac) || values.city || "";
      const province = getProvince(ac) || values.province || "";
      const postal = getPostalCode(ac) || values.postalCode || "";

      const fullAddress = place.formatted_address || `${street} ${streetNumber}`.trim();

      // Rellenar Formik
      setFieldValue("fullAddress", fullAddress);
      setFieldValue("street", street);
      setFieldValue("streetNumber", streetNumber);
      setFieldValue("city", city);
      setFieldValue("province", province);
      setFieldValue("postalCode", postal);
      setFieldValue("latitude", Number.isFinite(lat) ? lat : "");
      setFieldValue("longitude", Number.isFinite(lng) ? lng : "");
      setFieldTouched("fullAddress", true, false);

      // Error visible si no hay mínimos
      if (!hasMinimum({ city, province, postalCode: postal })) {
        setFieldError("fullAddress", "Dirección incompleta: añade ciudad/provincia o código postal");
      } else {
        setFieldError("fullAddress", undefined);
      }
    };

    autocomplete.addListener("place_changed", onPlace);

    // Evitar submit con Enter dentro del input
    const handleKeyDown = e => { if (e.key === "Enter") e.preventDefault(); };
    inputRef.current.addEventListener("keydown", handleKeyDown);

    return () => {
      window.google?.maps?.event?.clearInstanceListeners?.(autocomplete);
      inputRef.current?.removeEventListener("keydown", handleKeyDown);
    };
  }, [setFieldValue, setFieldTouched, setFieldError, values.street, values.streetNumber, values.city, values.province, values.postalCode]);

  // Controlado por Formik (para que valide aunque el usuario teclee y no seleccione sugerencia)
  const onChange = (e) => {
    setFieldValue("fullAddress", e.target.value);
    // si borra el campo, deja limpio el error para que Yup decida
    if (!e.target.value) setFieldError("fullAddress", undefined);
  };

  const onBlur = () => setFieldTouched("fullAddress", true);

  const isInvalid = touched.fullAddress && !!errors.fullAddress;

  return (
    <div className="mb-2">
      <label className="form-label">{label}</label>
      <input
        ref={inputRef}
        name={name}
        className={`${className} ${isInvalid ? "is-invalid" : ""}`}
        type="text"
        placeholder={placeholder}
        value={values.fullAddress || ""}
        onChange={onChange}
        onBlur={onBlur}
        autoComplete="off"
        aria-invalid={isInvalid ? "true" : "false"}
        aria-describedby="fullAddress-feedback"
      />
      {isInvalid && (
        <div id="fullAddress-feedback" className="invalid-feedback d-block">
          {errors.fullAddress}
        </div>
      )}
    </div>
  );
};

export default AddressAutocomplete;
