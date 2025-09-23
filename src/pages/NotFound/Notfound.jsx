import React from "react";
import { Container } from "react-bootstrap";
import logo from "/icon512.png"; // Ajusta la ruta si es distinta
import { Link } from "react-router-dom";

const NotFound = () => {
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
          width: "300px",
          maxWidth: "80%",
          marginBottom: "1.5rem",
        }}
      />
      <h1 className="fw-bold mb-3">404 - Página no encontrada</h1>
      <p className="text-muted fs-5 mb-4">
        ¡Ups! Parece que el peludo que buscas se ha escapado.  
        La página que intentas visitar no existe o fue movida.
      </p>
      <Link to="/" className="btn btn-primary rounded-pill px-4">
        Volver al inicio
      </Link>
    </Container>
  );
};

export default NotFound;
