import React, { useEffect, useMemo, useState } from "react";
import { Card, Row, Col, Badge, Modal, Carousel } from "react-bootstrap";
import { useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { FaHeart, FaRegHeart } from "react-icons/fa";

// Leaflet
import { MapContainer, TileLayer, Marker } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";
import { useSelector } from "react-redux";

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

const API = "http://localhost:3001";

/* ----------------- Helpers ----------------- */
const cap1 = (s, locale = "es-ES") => {
  if (!s) return "";
  const str = String(s).trim();
  return str.charAt(0).toLocaleUpperCase(locale) + str.slice(1);
};

const absImageUrl = (img) => {
  if (!img) return null;
  if (/^https?:\/\//i.test(img)) return img;
  return `${API}/uploads/animals/${img}`;
};

const getLabel = (obj, lang) => {
  if (!obj) return "-";
  return lang === "en"
    ? obj.name_en || obj.name_es || "-"
    : obj.name_es || obj.name_en || "-";
};

const authHeaders = () => ({
  Authorization: `Bearer ${localStorage.getItem("token") || ""}`,
});
// ⚙️ actividad: helper que traduce low/medium/high con fallback
const activityLabel = (t, level) => {
  if (!level) return "-";
  const key = String(level).toLowerCase();
  const map = {
    low: t("pet.activity.low", "Bajo"),
    medium: t("pet.activity.medium", "Medio"),
    high: t("pet.activity.high", "Alto"),
  };
  return map[key] ?? key;
};
// ⚙️ Helper género
const genderLabel = (t, gender) => {
  if (!gender) return "-";
  const key = String(gender).toLowerCase();
  const map = {
    male: t("pet.gender_male", "Macho"),
    female: t("pet.gender_female", "Hembra"),
    unknown: t("pet.gender_unknown", "Desconocido"),
  };
  return map[key] ?? key;
};
// Lee [lat, lng] desde entity.location.coordinates = [lng, lat]
const getLatLngFromEntity = (entity) => {
  const coords = entity?.location?.coordinates;
  if (Array.isArray(coords) && coords.length >= 2) {
    const [lng, lat] = coords.map(Number);
    if (Number.isFinite(lat) && Number.isFinite(lng)) return [lat, lng];
  }
  return null;
};

/* ----------------- Componente ----------------- */
const PetDetails = () => {
  const { userData } = useSelector((state) => state.auth || {});
  const { t } = useTranslation();
  const { id } = useParams();

  const [pet, setPet] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [showInfoModal, setShowInfoModal] = useState(false);
  const [showAdoptModal, setShowAdoptModal] = useState(false);
  const [showVisitModal, setShowVisitModal] = useState(false);
  const isAdmin = userData?.role !== "admin"; // visible para usuarios no admin

  // Favoritos (localStorage)
  const [favoritePets, setFavoritePets] = useState(() => {
    const stored = localStorage.getItem("favoritePets");
    return stored ? JSON.parse(stored) : [];
  });
  const toggleFavorite = (petId) => {
    setFavoritePets((prev) => {
      const next = prev.includes(petId)
        ? prev.filter((x) => x !== petId)
        : [...prev, petId];
      localStorage.setItem("favoritePets", JSON.stringify(next));
      return next;
    });
  };

  // Fetch SIEMPRE por id; el backend ya .populate('shelter_id', 'name full_address location')
  useEffect(() => {
    let abort = false;
    (async () => {
      try {
        setLoading(true);
        const res = await fetch(`${API}/animals/${id}`, {
          headers: authHeaders(),
        });
        if (!res.ok) {
          throw new Error(String(res.status));
        }
        const data = await res.json();
        if (abort) return;
        setPet(data?.data || data);
        setError("");
      } catch (e) {
        if (!abort) setError(t("pet.notFound") || "No encontrado");
      } finally {
        if (!abort) setLoading(false);
      }
    })();
    return () => {
      abort = true;
    };
  }, [id, t]);

  const isFavorite = useMemo(
    () => (pet?._id ? favoritePets.includes(pet._id) : false),
    [favoritePets, pet]
  );

  if (loading) return <p className="text-center my-5">{t("common.loading")}</p>;
  if (error || !pet)
    return <p className="text-center my-5">{t("pet.notFound")}</p>;

  // Datos del pet (ya populateado)
  const {
    _id,
    name,
    species_id,
    breed_id,
    size_id,
    age,
    description,
    gender,
    neutered,
    vaccinated,
    microchip,
    chip_number,
    dog_friendly,
    cat_friendly,
    activity_level,
    has_special_needs,
    special_needs,
    arrival_date,
    images = [],
    shelter_id, // objeto
    available = true,
  } = pet;

  const unavailable = available === false;

  // Imágenes
  const imageUrls = images.length
    ? images.map(absImageUrl).filter(Boolean)
    : ["https://via.placeholder.com/1200x800?text=A+Z+O+O+P+T+A"];
  const mainImage = imageUrls[currentImageIndex] || imageUrls[0];

  // Labels traducidos
  const lang =
    typeof navigator !== "undefined" && navigator.language?.startsWith("en")
      ? "en"
      : "es";
  const speciesLabel = getLabel(species_id, lang);
  const breedLabel = getLabel(breed_id, lang);
  const sizeLabel = getLabel(size_id, lang);

  // Mapa (coords desde Entity.location.coordinates)
  const coords = getLatLngFromEntity(shelter_id);

  return (
    <div className="container my-4">

      <Row className="mb-4">
        {/* Imagen principal + thumbs */}
        <Col md={6}>
          <div
            className="rounded overflow-hidden mb-3 border shadow-sm d-flex align-items-center justify-content-center bg-black position-relative"
            style={{ minHeight: 320 }}
            onClick={() => setShowModal(true)}
          >
            {/* Cinta/Banner superior si no disponible */}
            {unavailable && (
              <div
                className="position-absolute top-0 start-0 w-100 text-center text-white fw-bold"
                style={{
                  background: "#dc3545",
                  opacity: 0.95,
                  letterSpacing: 0.5,
                  padding: "8px 0",
                  zIndex: 2,
                }}
              >
                {t("animals.unavailable") || "NO DISPONIBLE"}
              </div>
            )}

            <img
              src={mainImage}
              alt={`Imagen ${currentImageIndex + 1}`}
              style={{
                maxWidth: "100%",
                maxHeight: "60vh",
                width: "auto",
                height: "auto",
                objectFit: "contain",
                display: "block",
              }}
            />
          </div>

          {imageUrls.length > 1 && (
            <div className="d-flex gap-2 justify-content-center flex-wrap">
              {imageUrls.map((url, index) => (
                <img
                  key={index}
                  src={url}
                  alt={`Thumb ${index + 1}`}
                  onClick={() => setCurrentImageIndex(index)}
                  className={`rounded border ${
                    index === currentImageIndex ? "border-primary" : "border-light"
                  }`}
                  style={{
                    height: "70px",
                    width: "100px",
                    objectFit: "cover",
                    cursor: "pointer",
                    opacity: index === currentImageIndex ? 1 : 0.8,
                  }}
                />
              ))}
            </div>
          )}
        </Col>

        {/* Información */}
        <Col md={6}>
          <Card.Body>
            <Card.Title className="mb-3 text-center fs-3 fw-bold d-flex justify-content-center align-items-center gap-3">
              {cap1(name, lang === "en" ? "en-US" : "es-ES")}             
              <button
                type="button"
                className="ms-1 shadow-sm rounded-circle d-flex align-items-center justify-content-center border-0 bg-white"
                style={{ width: 36, height: 36, lineHeight: 1, padding: 0 }}
                onClick={() => toggleFavorite(_id)}
                aria-label={isFavorite ? t("filters.removefromfav") : t("filters.addto")}
                title={isFavorite ? t("filters.removefromfav") : t("filters.addto")}
              >
                {isFavorite ? <FaHeart size={18} color="red" /> : <FaRegHeart size={18} />}
              </button>
            </Card.Title>

            <div className="d-flex flex-wrap justify-content-center gap-2 mb-3">
              <Badge bg="primary">{speciesLabel}</Badge>
              {breedLabel !== "-" && <Badge bg="secondary">{breedLabel}</Badge>}
              {sizeLabel !== "-" && <Badge bg="info">{sizeLabel}</Badge>}
              <Badge bg="dark">
                {age} {t("pet.years")}
              </Badge>
              {has_special_needs && (
                <Badge bg="danger">{t("pet.specialNeedsBadge")}</Badge>
              )}
            </div>

            {description && (
              <Card.Text className="text-center mb-4">{description}</Card.Text>
            )}

            <h5 className="fw-semibold mt-3">{t("pet.infoTitle")}</h5>
            <Row>
              <Col sm={6} className="d-flex justify-content-center">
                <ul className="list-unstyled text-start mb-0">
                  <li>
                    <strong>{t("pet.gender")}:</strong> {genderLabel(t, gender)}
                  </li>
                  <li>
                    <strong>{t("pet.neutered")}:</strong>{" "}
                    {neutered ? t("general.yes") : t("general.no")}
                  </li>
                  <li>
                    <strong>{t("pet.vaccinated")}:</strong>{" "}
                    {vaccinated ? t("general.yes") : t("general.no")}
                  </li>
                  <li>
                    <strong>{t("pet.microchip")}:</strong>{" "}
                    {microchip ? t("general.yes") : t("general.no")}
                  </li>
                  {microchip && (
                    <li>
                      <strong>{t("pet.chipNumber") || "Chip:"}</strong>{" "}
                      {chip_number || "-"}
                    </li>
                  )}
                  {arrival_date && (
                    <li>
                      <strong>{t("pet.arrivalDate")}:</strong>{" "}
                      {new Date(arrival_date).toLocaleDateString()}
                    </li>
                  )}
                </ul>
              </Col>
              <Col sm={6} className="d-flex justify-content-center">
                <ul className="list-unstyled text-start mb-0">
                  <li>
                    <strong>{t("pet.dogFriendly")}:</strong>{" "}
                    {dog_friendly === null
                      ? "-"
                      : dog_friendly
                      ? t("general.yes")
                      : t("general.no")}
                  </li>
                  <li>
                    <strong>{t("pet.catFriendly")}:</strong>{" "}
                    {cat_friendly === null
                      ? "-"
                      : cat_friendly
                      ? t("general.yes")
                      : t("general.no")}
                  </li>
                  <li>
                    <strong>{t("pet.activityLevel")}:</strong>{" "}
                    {activityLabel(t, activity_level)}
                  </li>
                  {has_special_needs && (
                    <li className="text-danger">
                      <strong>{t("pet.specialNeeds")}:</strong>{" "}
                      {special_needs || "-"}
                    </li>
                  )}
                </ul>
              </Col>
            </Row>
          </Card.Body>

          {/* Acciones */}
          {isAdmin && (
            <div className="d-grid gap-2 d-md-flex justify-content-md-center mt-3">
              <button
                className="btn btn-info w-100 w-md-auto"
                onClick={() => setShowInfoModal(true)}
                title={t("pet.requestInfo")}
              >
                📩 {t("pet.requestInfo")}
              </button>
              <button
                className="btn btn-warning w-100 w-md-auto"
                onClick={() => setShowAdoptModal(true)}
                disabled={unavailable}
                title={
                  unavailable
                    ? t("animals.unavailable_cta") || "No disponible para adopción"
                    : t("pet.adopt")
                }
              >
                ❤️ {t("pet.adopt")} {cap1(name)}
              </button>
            </div>
          )}
        </Col>
      </Row>

      {/* Mapa (solo si hay coords) */}
      {coords && (
        <div
          style={{ height: "300px", position: "relative" }}
          className="mb-4 rounded overflow-hidden shadow-sm"
        >
          <MapContainer
            center={coords}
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
            <Marker position={coords} />
          </MapContainer>

          <div
            className="bg-white text-dark border shadow-sm rounded-3 p-2"
            style={{
              position: "absolute",
              bottom: "10px",
              left: "10px",
              zIndex: 1000,
            }}
          >
            <strong>{shelter_id?.name || t("pet.shelter")}</strong>
            <br />
            <small className="text-muted">
              {shelter_id?.full_address || ""}
            </small>
          </div>
        </div>
      )}

      {/* Modal slider imágenes */}
      <Modal
        show={showModal}
        onHide={() => setShowModal(false)}
        centered
        size="lg"
      >
        <Modal.Header closeButton>
          <Modal.Title>{cap1(name)}</Modal.Title>
        </Modal.Header>

        <Modal.Body className="p-0 bg-black">
          <Carousel
            interval={3000}
            indicators
            defaultActiveIndex={currentImageIndex}
            variant="dark"
          >
            {imageUrls.map((url, index) => (
              <Carousel.Item key={index}>
                <div
                  className="d-flex justify-content-center align-items-center"
                  style={{ minHeight: "60vh" }}
                >
                  <img
                    src={url}
                    alt={`Imagen ${index + 1}`}
                    style={{
                      maxWidth: "100%",
                      maxHeight: "80vh",
                      width: "auto",
                      height: "auto",
                      objectFit: "contain",
                      display: "block",
                    }}
                  />
                </div>
              </Carousel.Item>
            ))}
          </Carousel>
        </Modal.Body>
      </Modal>

      {/* Modal: Solicitar Información */}
      <Modal
        show={showInfoModal}
        onHide={() => setShowInfoModal(false)}
        centered
      >
        <Modal.Header closeButton>
          <Modal.Title>{t("pet.requestInfo")}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <p>{t("pet.infoPrompt", { name: cap1(name) })}</p>
          <form onSubmit={(e) => e.preventDefault()}>
            <input
              className="form-control mb-2"
              placeholder={t("form.name")}
              required
            />
            <input
              className="form-control mb-2"
              type="tel"
              placeholder={t("form.phone")}
              required
            />
            <input
              className="form-control mb-2"
              type="email"
              placeholder={t("form.email")}
              required
            />
            <textarea
              className="form-control mb-2"
              placeholder={t("form.message")}
            />
            <button className="btn btn-primary w-100" type="submit">
              {t("form.send")}
            </button>
          </form>
        </Modal.Body>
      </Modal>

      {/* Modal: Quiero Adoptar */}
      <Modal
        show={showAdoptModal}
        onHide={() => setShowAdoptModal(false)}
        centered
      >
        <Modal.Header closeButton>
          <Modal.Title>
            {t("pet.adopt")} {cap1(name)}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <p>{t("pet.adoptPrompt", { name: cap1(name) })}</p>
          <form onSubmit={(e) => e.preventDefault()}>
            <input
              className="form-control mb-2"
              placeholder={t("form.name")}
              required
            />
            <input
              className="form-control mb-2"
              type="tel"
              placeholder={t("form.phone")}
              required
            />
            <input
              className="form-control mb-2"
              type="email"
              placeholder={t("form.email")}
              required
            />
            <textarea
              className="form-control mb-2"
              placeholder={t("form.message")}
            />
            <button className="btn btn-success w-100" type="submit">
              {t("form.send")}
            </button>
          </form>
        </Modal.Body>
      </Modal>
    </div>
  );
};

export default PetDetails;
