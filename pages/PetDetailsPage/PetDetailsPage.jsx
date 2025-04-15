import React from "react";
import { Card, Row, Col, Badge } from "react-bootstrap";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';
import { mockPets } from "../../src/mocks/animales-mock";
import { useParams } from "react-router-dom";

// Fix de iconos de Leaflet
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

const PetDetails = () => {
    const { id } = useParams();
  const pet = mockPets.find((p) => p.id === parseInt(id));
  const { nombre, tipo, raza, tamaño, edad, imagen, descripcion, asociacion } = pet;

  return (
    <Card className="my-4 shadow-sm">
    <Row className="g-0">
      {/* Columna izquierda: Imagen + Datos */}
      <Col md={6}>
        <div
          style={{
            width: "100%",
            height: "400px",
            backgroundImage: `url(${imagen})`,
            backgroundSize: "cover",
            backgroundPosition: "center",
            backgroundRepeat: "no-repeat",
            position: "relative",
            borderRadius: "0.5rem 0.5rem 0 0",
            overflow: "hidden",
          }}
        />
  
        <Card.Body>
          <Card.Title className="mb-3">{nombre}</Card.Title>
          <div className="mb-2">
            <Badge bg="primary" className="me-2">{tipo}</Badge>
            <Badge bg="secondary" className="me-2">{raza}</Badge>
            <Badge bg="info" className="me-2">{tamaño}</Badge>
            <Badge bg="dark">{edad}</Badge>
          </div>
          <Card.Text className="mt-3">{descripcion}</Card.Text>
  
          <h6 className="mt-4">Asociación:</h6>
          <p className="mb-1 fw-semibold">{asociacion.nombre}</p>
          <p className="text-muted">{asociacion.provincia}</p>
        </Card.Body>
      </Col>
  
      {/* Columna derecha: Mapa */}
      <Col md={6}>
        <div style={{ height: "100%", minHeight: "400px" }}>
          <MapContainer
            center={asociacion.coords}
            zoom={13}
            style={{
              height: "100%",
              width: "100%",
              borderRadius: "0.5rem 0 0.5rem 0.5rem",
            }}
            scrollWheelZoom={false}
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/">OpenStreetMap</a>'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <Marker position={asociacion.coords}>
              <Popup>
                {asociacion.nombre} <br /> {asociacion.provincia}
              </Popup>
            </Marker>
          </MapContainer>
        </div>
      </Col>
    </Row>
  </Card>
  
  );
};

export default PetDetails;
