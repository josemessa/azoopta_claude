import React from "react";
import { useTranslation } from "react-i18next";
import { useDispatch, useSelector } from "react-redux";
import { Dropdown } from "react-bootstrap";
import { setLanguage } from "../src/redux/slices/languageSlice";

const LanguageSelector = () => {
  const { i18n } = useTranslation();
  const dispatch = useDispatch();
  const lang = useSelector((state) => state.language.lang);

  const handleChange = (selectedLang) => {
    i18n.changeLanguage(selectedLang);
    dispatch(setLanguage(selectedLang));
  };

  return (
    <Dropdown className="text-end language-selector">
      <Dropdown.Toggle variant="light" size="sm" id="dropdown-basic">
        {/* Bandera siempre visible */}
        <span className={`flag-icon flag-icon-${lang === "en" ? "gb" : "es"} me-2`} />
        {/* Texto que ocultaremos en móvil */}
        <span className="lang-text">
          {lang === "es" ? "Español" : "English"}
        </span>
      </Dropdown.Toggle>

      <Dropdown.Menu>
        <Dropdown.Item onClick={() => handleChange("es")}>
          <span className="flag-icon flag-icon-es me-2" /> Español
        </Dropdown.Item>
        <Dropdown.Item onClick={() => handleChange("en")}>
          <span className="flag-icon flag-icon-gb me-2" /> English
        </Dropdown.Item>
      </Dropdown.Menu>
    </Dropdown>
  );
};

export default LanguageSelector;
