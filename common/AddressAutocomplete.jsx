import React, { useEffect, useRef } from "react";
import { useFormikContext } from "formik";

function getField(ac, type) {
  const comp = ac.find(c => (c.types || []).includes(type));
  return comp ? comp.long_name : "";
}

function getStreet(ac) {
  const route = getField(ac, "route");
  const subpremise = getField(ac, "subpremise"); // portal/puerta (a veces)
  return [route, subpremise].filter(Boolean).join(" ");
}

function getStreetNumber(ac) {
  return getField(ac, "street_number");
}

function getCity(ac) {
  // En España suele venir como "locality". Si no, "postal_town" o "administrative_area_level_3"
  return (
    getField(ac, "locality") ||
    getField(ac, "postal_town") ||
    getField(ac, "administrative_area_level_3")
  );
}

function getProvince(ac) {
  // "administrative_area_level_2" suele ser la provincia en ES (p.ej. "Málaga").
  // En ocasiones llega en level_1 como "Andalucía" (CCAA), por eso priorizamos level_2.
  return getField(ac, "administrative_area_level_2") || getField(ac, "administrative_area_level_1");
}

function getPostalCode(ac) {
  return getField(ac, "postal_code");
}

const AddressAutocomplete = ({
  label = "Dirección (autocompletar)",
  name = "fullAddress",
  className = "form-control",
  placeholder = "Escribe la dirección…",
}) => {
  const inputRef = useRef(null);
  const { setFieldValue, values } = useFormikContext();

  useEffect(() => {
    if (!window.google?.maps?.places) return;

    const options = {
      // Consejo: si tu app solo opera en ES, esto mejora las sugerencias
      componentRestrictions: { country: ["es"] },
      fields: ["address_components", "geometry", "formatted_address", "name"],
      types: ["address"],
    };

    const autocomplete = new window.google.maps.places.Autocomplete(inputRef.current, options);

    autocomplete.addListener("place_changed", () => {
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

      // Rellenamos campos del formulario
      setFieldValue("fullAddress", place.formatted_address || `${street} ${streetNumber}`.trim());
      setFieldValue("street", street);
      setFieldValue("streetNumber", streetNumber);
      setFieldValue("city", city);
      setFieldValue("province", province);
      setFieldValue("postalCode", postal);
      setFieldValue("latitude", lat);
      setFieldValue("longitude", lng);

      // ⚠️ Opcional: si tienes un mapa provincias.json con códigos INE,
      // aquí podrías inferir provinceCode por nombre de provincia.
      // setFieldValue("provinceCode", inferProvinceCode(province));
    });

    // Evita enviar formulario con Enter en el input de autocompletar
    const handleKeyDown = (e) => {
      if (e.key === "Enter") e.preventDefault();
    };
    inputRef.current.addEventListener("keydown", handleKeyDown);

    return () => {
      window.google?.maps?.event?.clearInstanceListeners?.(autocomplete);
      inputRef.current?.removeEventListener("keydown", handleKeyDown);
    };
  }, [setFieldValue, values.street, values.streetNumber, values.city, values.province, values.postalCode]);

  return (
    <div className="mb-2">
      <label className="form-label">{label}</label>
      <input
        ref={inputRef}
        name={name}
        className={className}
        type="text"
        placeholder={placeholder}
        defaultValue={values.fullAddress || ""}
        autoComplete="off"
      />
    </div>
  );
};

export default AddressAutocomplete;
