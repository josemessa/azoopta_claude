import React from "react";

const Loader = ({ show = true, logo = "/icon512.png", text = "Cargando..." }) => {
  if (!show) return null;

  return (
    <div className="loader-overlay">
      <div className="loader-content">
        <div className="loader-circle">
          <img src={logo} alt="Logo" className="loader-logo" />
          <div className="loader-spinner"></div>
        </div>
        {/* <p className="loader-text">{text}</p> */}
      </div>
    </div>
  );
};

export default Loader;
