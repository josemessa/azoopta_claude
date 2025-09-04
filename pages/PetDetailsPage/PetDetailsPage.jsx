import React, { useEffect, useMemo, useState } from "react";
import { Card, Row, Col, Badge, Modal, Carousel } from "react-bootstrap";
import { useParams, Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { FaHeart, FaRegHeart } from "react-icons/fa";
import { useSelector } from "react-redux";

// Leaflet
import { MapContainer, TileLayer, Marker } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";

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

// actividad traducida con fallback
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

// género traducido con fallback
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

// coords [lat, lng] desde entity.location.coordinates = [lng, lat]
const getLatLngFromEntity = (entity) => {
  const coords = entity?.location?.coordinates;
  if (Array.isArray(coords) && coords.length >= 2) {
    const [lng, lat] = coords.map(Number);
    if (Number.isFinite(lat) && Number.isFinite(lng)) return [lat, lng];
  }
  return null;
};

// === Estados
const STATUS = Object.freeze({
  DRAFT: 0,
  AVAILABLE: 1,
  RESERVED: 2,
  ADOPTED: 3,
  MEDICAL: 4,
});

const STATUS_TKEY = {
  [STATUS.DRAFT]: "animals.status.draft",
  [STATUS.AVAILABLE]: "animals.status.available",
  [STATUS.RESERVED]: "animals.status.reserved",
  [STATUS.ADOPTED]: "animals.status.adopted",
  [STATUS.MEDICAL]: "animals.status.medical",
};

// UI (color/icono FA) para banner/badges según estado
const getStatusUI = (s) => {
  switch (Number(s)) {
    case STATUS.AVAILABLE:
      return { bg: "#198754", bs: "success", icon: "fa-check-circle" }; // verde
    case STATUS.RESERVED:
      return { bg: "#ffc107", bs: "warning", icon: "fa-clock" }; // amarillo
    case STATUS.ADOPTED:
      return { bg: "#0d6efd", bs: "primary", icon: "fa-heart" }; // azul
    case STATUS.MEDICAL:
      return { bg: "#dc3545", bs: "danger", icon: "fa-medkit" }; // rojo
    case STATUS.DRAFT:
    default:
      return { bg: "#6c757d", bs: "secondary", icon: "fa-file-alt" }; // gris
  }
};

/* ----------------- Componente ----------------- */
const PetDetails = () => {
  const { userData } = useSelector((state) => state.auth || {});
  const { t, i18n } = useTranslation();
  const { id } = useParams();

  const [pet, setPet] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const token = localStorage.getItem("token") || "";
  const isAuthenticated = Boolean(token);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [showModal, setShowModal] = useState(false);

  // Favoritos (localStorage) — no se muestra para admin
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

  // Fetch pet por id
  useEffect(() => {
    let abort = false;
    (async () => {
      try {
        setLoading(true);
        const res = await fetch(`${API}/animals/${id}`, {
          headers: authHeaders(),
        });
        if (!res.ok) throw new Error(String(res.status));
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

  // Datos del animal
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
    shelter_id,
    status,
  } = pet;

  // Estado efectivo (ya no dependemos de available legacy)
  const effectiveStatus = Number.isFinite(+status) ? +status : STATUS.DRAFT;
  const isVisiblePublic = effectiveStatus === STATUS.AVAILABLE;

  // Permisos edición
  const isAdmin = userData?.role === "admin";
  const userShelterId =
    userData?.entity_id ||
    userData?.shelter_id ||
    (userData?.type === "entity" ? userData?._id : undefined) ||
    userData?._id;

  const petShelterId = shelter_id?._id || shelter_id;
  const sameShelter =
    userShelterId &&
    petShelterId &&
    String(userShelterId) === String(petShelterId);
  const canEdit = isAdmin && sameShelter;

  // Contacto visible solo para NO admin y si está AVAILABLE
  const showContactButtons = !isAdmin && isVisiblePublic;
  // Si admin pero NO del refugio -> no mostramos nada
  const showNothing = isAdmin && !sameShelter;

  // Imágenes
  const imageUrls = images.length
    ? images.map(absImageUrl).filter(Boolean)
    : ["https://via.placeholder.com/1200x800?text=A+Z+O+O+P+T+A"];
  const mainImage = imageUrls[currentImageIndex] || imageUrls[0];
console.log(imageUrls)
  // Idioma actual
  const lang = i18n.language?.startsWith("en") ? "en" : "es";

  // Labels traducidos
  const speciesLabel = getLabel(species_id, lang);
  const breedLabel = getLabel(breed_id, lang);
  const sizeLabel = getLabel(size_id, lang);

  // UI status
  const ui = getStatusUI(effectiveStatus);
  const statusText = t(STATUS_TKEY[effectiveStatus], {
    defaultValue:
      {
        [STATUS.DRAFT]: "Borrador",
        [STATUS.AVAILABLE]: "Disponible",
        [STATUS.RESERVED]: "En proceso",
        [STATUS.ADOPTED]: "Adoptado",
        [STATUS.MEDICAL]: "Médico",
      }[effectiveStatus] || "-",
  });

  // Mapa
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
            {/* Banner de estado (si no está disponible públicamente) */}
            {/* Banner de estado con lógica extra */}
            {!isVisiblePublic && (
              <>
                {canEdit ? (
                  // Si puede editar → banner normal según estado
                  <div
                    className="position-absolute top-0 start-0 w-100 text-center text-white fw-bold"
                    style={{
                      background: ui.bg,
                      opacity: 0.95,
                      letterSpacing: 0.5,
                      padding: "8px 0",
                      zIndex: 2,
                    }}
                  >
                    <i className={`fa ${ui.icon} me-1`} aria-hidden="true" />
                    {statusText.toUpperCase()}
                  </div>
                ) : effectiveStatus === STATUS.ADOPTED ? (
                  // Si está adoptado → todo el mundo ve "Adoptado"
                  <div
                    className="position-absolute top-0 start-0 w-100 text-center text-white fw-bold"
                    style={{
                      background: ui.bg,
                      opacity: 0.95,
                      letterSpacing: 0.5,
                      padding: "8px 0",
                      zIndex: 2,
                    }}
                  >
                    <i className={`fa ${ui.icon} me-1`} aria-hidden="true" />
                    {statusText.toUpperCase()}
                  </div>
                ) : effectiveStatus === STATUS.RESERVED ||
                  effectiveStatus === STATUS.MEDICAL ? (
                  // Si está adoptado → todo el mundo ve "Adoptado"
                  <div
                    className="position-absolute top-0 start-0 w-100 text-center text-white fw-bold"
                    style={{
                      background: ui.bg,
                      opacity: 0.95,
                      letterSpacing: 0.5,
                      padding: "8px 0",
                      zIndex: 2,
                    }}
                  >
                    {t("animals.temp_unavailable") || "NO DISPONIBLE"}
                  </div>
                ) : (
                  // Cualquier otro caso → banner genérico
                  <div
                    className="position-absolute top-0 start-0 w-100 text-center text-white fw-bold"
                    style={{
                      background: "#fd020294", // gris
                      opacity: 0.95,
                      letterSpacing: 0.5,
                      padding: "8px 0",
                      zIndex: 2,
                    }}
                  >
                    {t("animals.unavailable_cta") || "NO DISPONIBLE"}
                  </div>
                )}
              </>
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
                    index === currentImageIndex
                      ? "border-primary"
                      : "border-light"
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
              {!isAdmin && isAuthenticated && (
                <button
                  type="button"
                  className="ms-1 shadow-sm rounded-circle d-flex align-items-center justify-content-center border-0 bg-white"
                  style={{ width: 36, height: 36, lineHeight: 1, padding: 0 }}
                  onClick={() => toggleFavorite(_id)}
                  aria-label={
                    isFavorite ? t("filters.removefromfav") : t("filters.addto")
                  }
                  title={
                    isFavorite ? t("filters.removefromfav") : t("filters.addto")
                  }
                >
                  {isFavorite ? (
                    <FaHeart size={18} color="red" />
                  ) : (
                    <FaRegHeart size={18} />
                  )}
                </button>
              )}
            </Card.Title>

            <div className="d-flex flex-wrap justify-content-center gap-2 mb-3">
              {canEdit ? (
                // Admin del refugio: muestra estado real
                <Badge bg={ui.bs}>{statusText}</Badge>
              ) : effectiveStatus === STATUS.ADOPTED ? (
                // Adoptado: visible para todos
                <Badge bg={ui.bs}>{statusText}</Badge>
              ) : effectiveStatus === STATUS.RESERVED ||
                effectiveStatus === STATUS.MEDICAL ? (
                // Reservado/Médico: visible, pero texto genérico
                <Badge bg={ui.bs}>
                  {t("animals.temp_unavailable") || "No disponible"}
                </Badge>
              ) : isVisiblePublic ? (
                // Disponible: siempre visible
                <Badge bg={ui.bs}>{statusText}</Badge>
              ) : (
                // Cualquier otro estado (borrador, oculto)
                <Badge bg="secondary">
                  {t("animals.unavailable_cta") || "No disponible"}
                </Badge>
              )}

              <Badge bg="primary">{speciesLabel}</Badge>
              {breedLabel !== "-" && <Badge bg="secondary">{breedLabel}</Badge>}
              <Badge bg="dark">
                {age} {t("pet.years")}
              </Badge>
              {has_special_needs && (
                <Badge bg="danger">{t("pet.specialNeedsBadge")}</Badge>
              )}
            </div>

            {/* Descripción con estilo */}
            {description && (
              <div className="mb-4">
                <div className="p-3 p-md-4 rounded-4 border bg-white shadow-sm">
                  <div className="d-flex align-items-start gap-3">
                    <p
                      className="mb-0 fs-6 lh-base text-muted"
                      style={{ whiteSpace: "pre-line" }}
                    >
                      {description}
                    </p>
                  </div>
                </div>
              </div>
            )}

            <h5 className="fw-semibold mt-3 d-flex align-items-center gap-2">
              <i className="fa fa-paw text-primary"></i>
              {t("pet.infoTitle")}
            </h5>

            <Row className="g-3">
              {/* Columna 1: General */}
              <Col sm={6}>
                <div className="p-3 rounded-4 border bg-white shadow-sm h-100">
                  <div className="d-flex align-items-center mb-2">
                    <i className="fa fa-id-card text-primary me-2"></i>
                    <span className="fw-semibold">
                      {t("pet.general") || "General"}
                    </span>
                  </div>

                  <ul className="list-unstyled mb-0">
                    <li className="py-2 d-flex justify-content-between align-items-center border-bottom">
                      <div>
                        <i className="fa fa-venus-mars me-2 text-secondary"></i>
                        {t("pet.gender")}
                      </div>
                      <span className="badge bg-secondary">
                        {genderLabel(t, gender)}
                      </span>
                    </li>

                    {/* Tamaño en General */}
                    <li className="py-2 d-flex justify-content-between align-items-center border-bottom">
                      <div>
                        <i className="fa fa-arrows-alt me-2 text-secondary"></i>
                        {t("pet.size")}
                      </div>
                      <span className="badge bg-info">{sizeLabel || "-"}</span>
                    </li>

                    <li className="py-2 d-flex justify-content-between align-items-center border-bottom">
                      <div>
                        <i className="fa fa-syringe me-2 text-secondary"></i>
                        {t("pet.vaccinated")}
                      </div>
                      <span
                        className={`badge ${
                          vaccinated ? "bg-success" : "bg-secondary"
                        }`}
                      >
                        {vaccinated ? t("general.yes") : t("general.no")}
                      </span>
                    </li>

                    <li className="py-2 d-flex justify-content-between align-items-center border-bottom">
                      <div>
                        <i className="fa fa-cut me-2 text-secondary"></i>
                        {t("pet.neutered")}
                      </div>
                      <span
                        className={`badge ${
                          neutered ? "bg-success" : "bg-secondary"
                        }`}
                      >
                        {neutered ? t("general.yes") : t("general.no")}
                      </span>
                    </li>

                    <li className="py-2 d-flex justify-content-between align-items-center">
                      <div>
                        <i className="fa fa-microchip me-2 text-secondary"></i>
                        {t("pet.microchip")}
                      </div>
                      <div className="text-end">
                        <span
                          className={`badge ${
                            microchip ? "bg-success" : "bg-secondary"
                          }`}
                        >
                          {microchip ? t("general.yes") : t("general.no")}
                        </span>
                        {microchip && chip_number && canEdit && (
                          <div className="small text-muted mt-1">
                            {t("pet.chipNumber") || "Chip:"}{" "}
                            <code>{chip_number}</code>
                          </div>
                        )}
                      </div>
                    </li>

                    {arrival_date && (
                      <li className="pt-2 d-flex justify-content-between align-items-center border-top mt-2">
                        <div>
                          <i className="fa fa-calendar-alt me-2 text-secondary"></i>
                          {t("pet.arrivalDate")}
                        </div>
                        <span className="badge bg-light text-dark">
                          {new Date(arrival_date).toLocaleDateString()}
                        </span>
                      </li>
                    )}
                  </ul>
                </div>
              </Col>

              {/* Columna 2: Convivencia & actividad */}
              <Col sm={6}>
                <div className="p-3 rounded-4 border bg-white shadow-sm h-100">
                  <div className="d-flex align-items-center mb-2">
                    <i className="fa fa-paw text-primary me-2"></i>
                    <span className="fw-semibold">
                      {t("pet.temperament") || "Convivencia & actividad"}
                    </span>
                  </div>

                  <ul className="list-unstyled mb-0">
                    <li className="py-2 d-flex justify-content-between align-items-center border-bottom">
                      <div>
                        <i className="fa fa-dog me-2 text-secondary"></i>
                        {t("pet.dogFriendly")}
                      </div>
                      <span
                        className={`badge ${
                          dog_friendly ? "bg-success" : "bg-secondary"
                        }`}
                      >
                        {dog_friendly === null
                          ? "-"
                          : dog_friendly
                          ? t("general.yes")
                          : t("general.no")}
                      </span>
                    </li>

                    <li className="py-2 d-flex justify-content-between align-items-center border-bottom">
                      <div>
                        <i className="fa fa-cat me-2 text-secondary"></i>
                        {t("pet.catFriendly")}
                      </div>
                      <span
                        className={`badge ${
                          cat_friendly ? "bg-success" : "bg-secondary"
                        }`}
                      >
                        {cat_friendly === null
                          ? "-"
                          : cat_friendly
                          ? t("general.yes")
                          : t("general.no")}
                      </span>
                    </li>

                    <li className="py-2 d-flex justify-content-between align-items-center">
                      <div>
                        <i className="fa fa-bolt me-2 text-secondary"></i>
                        {t("pet.activityLevel")}
                      </div>
                      <span className="badge bg-info">
                        {activityLabel(t, activity_level)}
                      </span>
                    </li>
                  </ul>

                  {has_special_needs && (
                    <div className="alert alert-danger mt-3 mb-0 p-2 rounded-3">
                      <i className="fa fa-exclamation-triangle me-2"></i>
                      <strong>{t("pet.specialNeeds")}:</strong>{" "}
                      <span>{special_needs || "-"}</span>
                    </div>
                  )}
                </div>
              </Col>
            </Row>
          </Card.Body>

          {/* Acciones */}
          <div className="d-grid gap-2 d-md-flex justify-content-md-center mt-3">
            {canEdit && (
              <Link
                to={`/animals/${_id}/edit`}
                className="btn btn-warning w-md-auto"
              >
                <i className="fa fa-edit me-2"></i>
                {t("common.edit") || "Editar animal"}
              </Link>
            )}

            {/* 🔹 Nuevo botón: ver animales del refugio */}
            {shelter_id && !canEdit &&(
              <Link
                to={`/shelter/${shelter_id?._id || shelter_id}/animals`}
                state={{ shelter_id: shelter_id?._id || shelter_id }}
                className="btn btn-outline-primary w-md-auto"
              >
                🐾{" "}
                {t("pet.viewShelterAnimals") || "Ver más animales del refugio"}
              </Link>
            )}

            {!showNothing && showContactButtons && (
              <>
                <button
                  className="btn btn-info w-100 w-md-auto"
                  onClick={() => alert(t("pet.requestInfo"))}
                  title={t("pet.requestInfo")}
                >
                  📩 {t("pet.requestInfo")}
                </button>
                <button
                  className="btn btn-warning w-100 w-md-auto"
                  onClick={() => alert(`${t("pet.adopt")} ${cap1(name)}`)}
                  title={t("pet.adopt")}
                >
                  ❤️ {t("pet.adopt")} {cap1(name)}
                </button>
              </>
            )}
          </div>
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
    </div>
  );
};

export default PetDetails;
