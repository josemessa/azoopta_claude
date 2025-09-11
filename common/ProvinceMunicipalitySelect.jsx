import React, { useEffect, useState } from "react";
import { Field, ErrorMessage, useFormikContext } from "formik";
import provincias from "../src/data/provincias.json";
import municipios from "../src/data/municipios.json";
import ErrorComponent from "../components/ErrorComponent/ErrorComponent";
import { useTranslation } from "react-i18next";

const ProvinceMunicipalitySelect = ({ colSize = "col-md-3" }) => {
  const { t } = useTranslation();
  const { values, setFieldValue } = useFormikContext();
  const [municipiosFiltrados, setMunicipiosFiltrados] = useState([]);

  useEffect(() => {
    if (values.provinceCode) {
      setMunicipiosFiltrados(
        municipios.filter((m) => m.parent_code === values.provinceCode)
      );
    } else {
      setMunicipiosFiltrados([]);
    }
  }, [values.provinceCode]);

  return (
    <>
      {/* Selector de provincia */}
      <div className={`${colSize} col-12`}>
        <label className="form-label">{t("register.province")}</label>
        <Field
          as="select"
          name="provinceCode"
          className="form-select"
          onChange={(e) => {
            const selectedCode = e.target.value;
            const selected = provincias.find((p) => p.code === selectedCode);
            setFieldValue("provinceCode", selectedCode);
            setFieldValue("province", selected?.label || "");
            setFieldValue("city", "");
          }}
        >
          <option value="">{t("register.select")}</option>
          {provincias.map((prov) => (
            <option key={`${prov.parent_code}-${prov.code}`} value={prov.code}>
            {prov.label}
          </option>
          
          ))}
        </Field>
        <ErrorMessage name="province" component={ErrorComponent} />
      </div>

      {/* Selector de municipio */}
      <div className={`${colSize} col-12`}>
        <label className="form-label">{t("register.city")}</label>
        <Field
          as="select"
          name="city"
          className="form-select"
          onChange={(e) => {
            setFieldValue("city", e.target.value);
          }}
        >
          <option value="">{t("register.select")}</option>
          {municipiosFiltrados.map((m) => (
            <option key={m.label} value={m.label}>
            {m.label}
          </option>
          
          ))}
        </Field>
        <ErrorMessage name="city" component={ErrorComponent} />
      </div>
    </>
  );
};

export default ProvinceMunicipalitySelect;
