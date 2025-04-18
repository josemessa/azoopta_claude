import React, { useState } from "react";
import { Card, Row, Col, Badge } from "react-bootstrap";
import { MapContainer, TileLayer, Marker } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";
import { mockPets } from "../../src/mocks/animales-mock";
import { useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Modal, Carousel } from "react-bootstrap";
import { FaHeart, FaRegHeart } from "react-icons/fa";

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});



const PetDetails = () => {
  const { t } = useTranslation();
  const { id } = useParams();
  const pet = mockPets.find((p) => p.id === parseInt(id));
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [showInfoModal, setShowInfoModal] = useState(false);
  const [showAdoptModal, setShowAdoptModal] = useState(false);
  const [showVisitModal, setshowVisitModal] = useState(false);

  if (!pet) return <p>{t("pet.notFound")}</p>;

  const [favoritePets, setFavoritePets] = useState(() => {
    const stored = localStorage.getItem("favoritePets");
    return stored ? JSON.parse(stored) : [];
  });
  
  const toggleFavorite = (id) => {
    let updated;
    if (favoritePets.includes(id)) {
      updated = favoritePets.filter(favId => favId !== id);
    } else {
      updated = [...favoritePets, id];
    }
    setFavoritePets(updated);
    localStorage.setItem("favoritePets", JSON.stringify(updated));
  };
  const isFavorite = favoritePets.includes(pet.id);
  const {
    name, type, breed, size, age, description,
    shelter, gender, neutered, vaccinated,
    microchip, chip_number, dog_friendly,
    cat_friendly, activity_level, special_needs,
    arrival_date, images
  } = pet;

  return (
    <div className="container my-4">
      <Row className="mb-4">
        {/* Imagen y miniaturas */}
        <Col md={6}>
          <div className="rounded overflow-hidden mb-3 border shadow-sm">
          <img
            src={pet.images[currentImageIndex]}
            alt={`Imagen ${currentImageIndex + 1}`}
            className="img-fluid w-100"
            style={{ height: "400px", objectFit: "cover", cursor: "pointer" }}
            onClick={() => setShowModal(true)}
          />

          </div>
          <div className="d-flex gap-2 justify-content-center">
            {images.map((url, index) => (
              <img
                key={index}
                src={url}
                alt={`Thumb ${index + 1}`}
                onClick={() => setCurrentImageIndex(index)}
                className={`rounded border ${index === currentImageIndex ? "border-primary" : "border-light"}`}
                style={{
                  height: "70px",
                  width: "100px",
                  objectFit: "cover",
                  cursor: "pointer",
                  opacity: index === currentImageIndex ? 1 : 0.7
                }}
              />
            ))}
          </div>
        </Col>

        {/* Info animal */}
        <Col md={6}>
          <Card.Body>
          <Card.Title className="mb-3 text-center fs-3 fw-bold d-flex justify-content-center align-items-center gap-3">
            {name}           
          </Card.Title>    
            <div className="d-flex flex-wrap justify-content-center gap-2 mb-3">
              <Badge bg="primary">{type}</Badge>
              <Badge bg="secondary">{breed}</Badge>
              <Badge bg="info">{size}</Badge>
              <Badge bg="dark">{age} {t("pet.years")}</Badge>
              {special_needs && <Badge bg="danger">{t("pet.specialNeedsBadge")}</Badge>}
          
            </div>

            <Card.Text className="text-center mb-4">{description}</Card.Text>

            <h5 className="fw-semibold mt-3">{t("pet.infoTitle")}</h5>
            <Row>
              <Col sm={6} className=" d-flex justify-content-center">
                <ul className="list-unstyled text-start">
                  <li><strong>{t("pet.gender")}:</strong> {gender}</li>
                  <li><strong>{t("pet.neutered")}:</strong> {neutered ? t("general.yes") : t("general.no")}</li>
                  <li><strong>{t("pet.vaccinated")}:</strong> {vaccinated ? t("general.yes") : t("general.no")}</li>
                  <li><strong>{t("pet.microchip")}:</strong> {microchip ? t("general.yes") : t("general.no")}</li>
                  <li><strong>{t("pet.arrivalDate")}:</strong> {arrival_date}</li>
                </ul>
              </Col>
              <Col sm={6 } className=" d-flex justify-content-center">
                <ul className="list-unstyled text-start">
                  <li><strong>{t("pet.dogFriendly")}:</strong> {dog_friendly ? t("general.yes") : t("general.no")}</li>
                  <li><strong>{t("pet.catFriendly")}:</strong> {cat_friendly ? t("general.yes") : t("general.no")}</li>
                  <li><strong>{t("pet.activityLevel")}:</strong> {activity_level}</li>
                  {special_needs && <li className="text-danger"><strong>{t("pet.specialNeeds")}:</strong> {special_needs}</li>}                  
                </ul>
              </Col>          
            </Row>
          </Card.Body>
            <button 
              onClick={() => toggleFavorite(pet.id)} 
              className="btn btn-light p-0 m-0 col-md-3 mx-auto"
              style={{ border: "none", textDecoration: "none", color: "inherit" }}
              aria-label="Favorito"
            >
              {isFavorite ? <FaHeart size={20} color="red" /> : <FaRegHeart size={20} />}
              <span className="fw-semibold">
                {isFavorite ? t("filters.removefromfav") : t("filters.addto") }
              </span>
            </button>
        </Col>
      </Row>   
      <Row className="m-4 text-center">
        <div className="d-grid gap-2 d-md-flex justify-content-md-center mt-3">
          <button
            className="btn btn-info w-100 w-md-auto"
            onClick={() => setShowInfoModal(true)}
          >
            📩 {t("pet.requestInfo")}
          </button>

          <button
            className="btn btn-primary w-100 w-md-auto"
            onClick={() => setShowAdoptModal(true)}
          >
            ❤️ {t("pet.adopt")} {name}
          </button>

          <button
            className="btn btn-warning w-100 w-md-auto"
            onClick={() => setshowVisitModal(true)}
          >
           📅 {t("pet.scheduleVisit")}
          </button>
        </div>
      </Row>


      {/* Mapa */}
      <div style={{ height: "300px", position: "relative" }} className="mb-4 rounded overflow-hidden shadow-sm">
        <MapContainer
          center={shelter.coords}
          zoom={13}
          scrollWheelZoom={false}
          dragging={false}
          doubleClickZoom={false}
          touchZoom={false}
          keyboard={false}
          boxZoom={false}
          style={{ height: "100%", width: "100%", pointerEvents: "none" }}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <Marker position={shelter.coords} />
        </MapContainer>
        <div
          className="bg-white text-dark border shadow-sm rounded-3 p-2"
          style={{
            position: "absolute",
            bottom: "10px",
            left: "10px",
            zIndex: 1000
          }}
        >
          <strong>{shelter.name}</strong><br />
          <small className="text-muted">{shelter.address}</small>
        </div>
      </div>
      {/*modal slider imagenes*/}
      <Modal show={showModal} onHide={() => setShowModal(false)} centered size="lg">
        <Modal.Header closeButton>
          <Modal.Title>{name}</Modal.Title>
        </Modal.Header>
        <Modal.Body className="p-0">
          <Carousel
            interval={3000}
            indicators={true}
            defaultActiveIndex={currentImageIndex}
          >
            {pet.images.map((url, index) => (
              <Carousel.Item key={index}>
                <img
                  src={url}
                  className="d-block w-100"
                  style={{ height: "500px", objectFit: "cover" }}
                  alt={`Imagen ${index + 1}`}
                />
              </Carousel.Item>
            ))}
          </Carousel>
        </Modal.Body>
      </Modal>
      {/* Modal de Solicitar Información */}
      <Modal show={showInfoModal} onHide={() => setShowInfoModal(false)} centered>
        <Modal.Header closeButton>
          <Modal.Title>{t("pet.requestInfo")}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <p>{t("pet.infoPrompt", { name })}</p>
          <form>
            <input className="form-control mb-2" placeholder={t("form.name")} required />
            <input className="form-control mb-2" type="phone" placeholder={t("form.phone")} required/>
            <input className="form-control mb-2" type="email" placeholder={t("form.email")} required />
            <textarea className="form-control mb-2" placeholder={t("form.message")}></textarea>
            <button className="btn btn-primary w-100" type="submit">{t("form.send")}</button>
          </form>
        </Modal.Body>
      </Modal>

      {/* Modal de Quiero Adoptar */}
      <Modal show={showAdoptModal} onHide={() => setShowAdoptModal(false)} centered>
        <Modal.Header closeButton>
          <Modal.Title>{t("pet.adopt")}{ name }</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <p>{t("pet.adoptPrompt", { name })}</p>
          <form>
            <input className="form-control mb-2" placeholder={t("form.name")} required/>
            <input className="form-control mb-2" type="phone" placeholder={t("form.phone")} required/>
            <input className="form-control mb-2" type="email" placeholder={t("form.email")} required/>
            <textarea className="form-control mb-2" placeholder={t("form.message")}></textarea>
            <button className="btn   btn-success w-100" type="submit">{t("form.send")}</button>
          </form>
        </Modal.Body>
      </Modal>
      {/*modal de concertar una visita*/}
      <Modal show={showVisitModal} onHide={() => setshowVisitModal(false)} centered>
        <Modal.Header closeButton>
          <Modal.Title>🐾 {t("pet.scheduleVisit")}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <p className="mb-3">{t("pet.visitPrompt", { name })}</p>
          <form>
            <div className="mb-3">
              <label className="form-label">{t("form.name")}</label>
              <input type="text" className="form-control" placeholder={t("form.namePlaceholder")} />
            </div>
            <div className="mb-3">
              <label className="form-label">{t("form.email")}</label>
              <input type="email" className="form-control" placeholder="email@example.com" />
            </div>
            <div className="mb-3">
              <label className="form-label">{t("form.phone")}</label>
              <input type="tel" className="form-control" placeholder="+34..." />
            </div>
            <div className="mb-3">
              <label className="form-label">{t("form.dateTime")}</label>
              <input type="datetime-local" className="form-control" />
            </div>
            <div className="mb-3">
              <label className="form-label">{t("form.message")}</label>
              <textarea className="form-control" rows="3" placeholder={t("form.messagePlaceholder")} />
            </div>
            <button type="submit" className="btn btn-warning w-100">{t("form.send")}</button>
          </form>
        </Modal.Body>
      </Modal>
    </div>
    
  );
};

export default PetDetails;
