import React from "react";
import { Container } from "react-bootstrap";
import logo from "/icon512.png"; // Ajusta la ruta si es distinta

const ComingSoon = () => {
  return (
    <Container
      fluid
      className="d-flex flex-column justify-content-center align-items-center text-center py-5"
      style={{ minHeight: "60vh" }}
    >
      <img
        src={logo}
        alt="Azoopta"
        style={{
          width: "500px",
          maxWidth: "80%",
          marginBottom: "1.5rem",
        }}
      />
      <h1 className="fw-bold mb-3">Sección en desarrollo</h1>
      <p className="text-muted fs-5">
        Estamos trabajando para ofrecerte esta funcionalidad muy pronto.
      </p>
    </Container>
  );
};

export default ComingSoon;
