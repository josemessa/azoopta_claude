import React, { useEffect, useMemo, useState } from "react";
import {
  Card,
  Row,
  Col,
  Badge,
  Modal,
  Carousel,
  Button,
  Spinner,
  Alert,
} from "react-bootstrap";
import { useParams, Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useSelector } from "react-redux";
import { GoogleMap, Marker, useLoadScript } from "@react-google-maps/api";
import customMarkerIcon from "../../assets/marker.png";
import FavIcon from "../../common/FavIcon";
import Loader from "../../common/Loader";
import ReCAPTCHA from "react-google-recaptcha";
import { useToast } from "../../customHooks/useToast";
import { useAuthFetchJSON } from "../../customHooks/useAuthFetchJSON";

const API = import.meta.env.VITE_API_URL;
const GOOGLE_MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
const RECAPTCHA_SITE_KEY = import.meta.env.VITE_RECAPTCHA_SITE_KEY;

// === Configuración Google Maps ===
const mapContainerStyle = { width: "100%", height: "100%" };

// === Helpers ===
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

// === Estados (animal)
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
const ADOPT_STATUS_LABELS = (t) => ({
  new: t("adopt.status.new", "Nuevas"),
  viewed: t("adopt.status.viewed", "Vistas"),
  in_progress: t("adopt.status.in_progress", "En curso"),
  attended: t("adopt.status.attended", "Atendidas"),
  rejected: t("adopt.status.rejected", "Rechazadas"),
  archived: t("adopt.status.archived", "Archivadas"),
  closed: t("adopt.status.closed", "Cerradas"),
});

const getStatusUI = (s) => {
  switch (Number(s)) {
    case STATUS.AVAILABLE:
      return { bg: "#198754", bs: "success", icon: "fa-check-circle" };
    case STATUS.RESERVED:
      return { bg: "#ffc107", bs: "warning", icon: "fa-clock" };
    case STATUS.ADOPTED:
      return { bg: "#0d6efd", bs: "primary", icon: "fa-heart" };
    case STATUS.MEDICAL:
      return { bg: "#dc3545", bs: "danger", icon: "fa-medkit" };
    case STATUS.DRAFT:
    default:
      return { bg: "#6c757d", bs: "secondary", icon: "fa-file-alt" };
  }
};

// === Google Map Wrapper
const GoogleMapWrapper = ({ coords, shelter, t }) => {
  const { isLoaded } = useLoadScript({ googleMapsApiKey: GOOGLE_MAPS_API_KEY });

  if (!isLoaded) {
    return (
      <div className="d-flex justify-content-center align-items-center h-100">
        <Loader show={true} logo="/icon512.png" text={t("profile.loading")} />
      </div>
    );
  }

  return (
    <>
      <GoogleMap
        mapContainerStyle={mapContainerStyle}
        center={{ lat: coords[0], lng: coords[1] }}
        zoom={13}
        options={{
          disableDefaultUI: true,
          gestureHandling: "none",
          zoomControl: false,
        }}
      >
        <Marker
          position={{ lat: coords[0], lng: coords[1] }}
          icon={{
            url: customMarkerIcon,
            scaledSize: new window.google.maps.Size(35, 40),
            anchor: new window.google.maps.Point(15, 40),
          }}
        />
      </GoogleMap>

      <div
        className="bg-white text-dark border shadow-sm rounded-3 p-2 d-flex align-items-center gap-2"
        style={{
          position: "absolute",
          bottom: "10px",
          left: "10px",
          zIndex: 1000,
          maxWidth: "90%",
        }}
      >
        {shelter?.logo && (
          <img
            src={`${API}${shelter.logo}`}
            alt={shelter?.name || "Shelter"}
            className="border rounded-circle"
            style={{
              width: 40,
              height: 40,
              objectFit: "cover",
              background: "#fff",
            }}
          />
        )}
        <div>
          <strong className="d-block">
            {shelter?.name || t("pet.shelter")}
          </strong>
          <small className="text-muted">{shelter?.full_address || ""}</small>
        </div>
      </div>
    </>
  );
};

// === Componente Principal
const PetDetails = () => {
  // --- hooks básicos
  const { userData } = useSelector((state) => state.auth || {});
  const { t, i18n } = useTranslation();
  const { id } = useParams();
  const navigate = useNavigate();
  const showToast = useToast();
  const fetchJSON = useAuthFetchJSON(showToast);
  // --- estados
  const [pet, setPet] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [showAdoptModal, setShowAdoptModal] = useState(false);
  const [sending, setSending] = useState(false);
  const [adoptForm, setAdoptForm] = useState({
    full_name: "",
    email: "",
    phone: "",
    message: "",
    agree: false,
  });
  const [adoptErrors, setAdoptErrors] = useState({});
  const [adoptGeneralError, setAdoptGeneralError] = useState("");
  const [adoptSuccess, setAdoptSuccess] = useState("");
  const [recaptchaToken, setRecaptchaToken] = useState("");
  const [captchaError, setCaptchaError] = useState("");
  const [adoptStats, setAdoptStats] = useState({
    total: null,
    byStatus: null,
  });
  const [alreadyRequested, setAlreadyRequested] = useState(false);


  // --- derivados
  const token = localStorage.getItem("token") || "";
  const isAuthenticated = Boolean(token);
  const isEntity = userData?.role === "entity";
  const userShelterId =
    userData?.entity_id ||
    userData?.shelter_id ||
    (userData?.type === "entity" ? userData?._id : undefined) ||
    userData?._id;

  const [favoritePets, setFavoritePets] = useState(() => {
    const stored = localStorage.getItem("favoritePets");
    return stored ? JSON.parse(stored) : [];
  });
  useEffect(() => {
    localStorage.setItem("favoritePets", JSON.stringify(favoritePets));
  }, [favoritePets]);
  const isFavorite = favoritePets.includes(id);

  useEffect(() => {
    if (!isAuthenticated) return;
    (async () => {
      try {
        const data = await fetchJSON(`${API}/favorites`);
        const ids = (data?.data || data || []).map((id) => String(id));
        setFavoritePets(ids);
      } catch (e) {
        console.error("Error cargando favoritos:", e);
      }
    })();
  }, [isAuthenticated, token]);
  // --- favoritos
  const toggleFavorite = async (id) => {
    try {
      await fetchJSON(`${API}/favorites/${id}/toggle`, { method: "POST" });
      setFavoritePets((prev) =>
        prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
      );
    } catch (err) {
      console.error("Error toggle fav:", err);
    }
  };

  // --- cargar animal
  useEffect(() => {
    let abort = false;
    (async () => {
      try {
        setLoading(true);

        const extraRoleHeaders = isEntity
          ? {
            "x-client-role": "entity",
            "x-shelter-id": String(userShelterId || ""),
          }
          : {};

        const url = `${API}/animals/${id}${isEntity ? "?as=entity" : ""}`;

        const res = await fetch(url, {
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
            ...authHeaders(),
            ...extraRoleHeaders,
          },
        });

        if (!res.ok) throw new Error(String(res.status));
        const data = await res.json();

        if (!abort) {
          const payload = data?.data || data;

          // ⬇️ Guarda el animal
          setPet(payload);

          // ⬇️ Guarda estadísticas si vienen del backend (solo entity dueño)
          setAdoptStats?.({
            total:
              data?.adoption_requests_count ??
              payload?.adoption_requests_count ??
              null,
            byStatus:
              data?.adoption_requests_by_status ??
              payload?.adoption_requests_by_status ??
              null,
          });

          setError("");
        }
      } catch (e) {
        if (!abort) setError(t("pet.notFound") || "No encontrado");
      } finally {
        if (!abort) setLoading(false);
      }
    })();

    return () => {
      abort = true;
    };
  }, [id, t, isEntity, userShelterId]);
  useEffect(() => {
    if (!isAuthenticated) return;

    (async () => {
      try {
        const res = await fetch(`${API}/adoptions/requests/check/${id}`, {
          headers: {
            "Content-Type": "application/json",
            ...authHeaders(),
          },
        });

        const data = await res.json();
        if (res.ok && data?.ok) {
          setAlreadyRequested(data.requested);
        }
      } catch (err) {
        console.error("Error comprobando solicitud:", err);
      }
    })();
  }, [id, isAuthenticated]);

  // --- early returns
  if (loading)
    return (
      <Loader show={true} logo="/icon512.png" text={t("profile.loading")} />
    );
  if (error || !pet)
    return <p className="text-center my-5">{t("pet.notFound")}</p>;

  // --- derivados de pet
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
    views,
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

  const effectiveStatus = Number.isFinite(+status) ? +status : STATUS.DRAFT;
  const isVisiblePublic = effectiveStatus === STATUS.AVAILABLE;
  const petShelterId = shelter_id?._id || shelter_id;
  const sameShelter =
    userShelterId &&
    petShelterId &&
    String(userShelterId) === String(petShelterId);
  const canEdit = isEntity && sameShelter;
  const showContactButtons = !isEntity && isVisiblePublic;
  const showNothing = isEntity && !sameShelter;

  const imageUrls = images.length
    ? images.map(absImageUrl).filter(Boolean)
    : ["https://via.placeholder.com/1200x800?text=A+Z+O+O+P+T+A"];
  const mainImage = imageUrls[currentImageIndex] || imageUrls[0];

  const lang = i18n.language?.startsWith("en") ? "en" : "es";
  const speciesLabel = getLabel(species_id, lang);
  const breedLabel = getLabel(breed_id, lang);
  const sizeLabel = getLabel(size_id, lang);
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
  const coords = getLatLngFromEntity(shelter_id);

  // ====== Adopt modal logic (funciones, NO hooks) ======
  const openAdoptModal = () => {
    const prefName =
      userData?.fullName ||
      [userData?.firstName, userData?.lastName].filter(Boolean).join(" ") ||
      userData?.name ||
      "";
    const prefEmail = userData?.email || "";
    const prefPhone = userData?.phone || "";

    setAdoptForm((f) => ({
      ...f,
      full_name: prefName || f.full_name,
      email: prefEmail || f.email,
      phone: prefPhone || f.phone,
    }));
    setAdoptErrors({});
    setAdoptGeneralError("");
    setAdoptSuccess("");
    setRecaptchaToken("");
    setCaptchaError("");
    setShowAdoptModal(true);
  };

  const closeAdoptModal = () => {
    setShowAdoptModal(false);
    setSending(false);
    setAdoptErrors({});
    setAdoptGeneralError("");
    setAdoptSuccess("");
    setRecaptchaToken("");
    setCaptchaError("");
  };

  const validateAdopt = (f) => {
    const errs = {};
    if (!f.full_name?.trim())
      errs.full_name =
        t("adopt.errors.full_name") || "Indica tu nombre completo";
    if (!f.email?.trim() || !/^\S+@\S+\.\S+$/.test(f.email))
      errs.email = t("adopt.errors.email") || "Email no válido";
    if (!f.phone?.trim())
      errs.phone = t("adopt.errors.phone") || "Indica un teléfono de contacto";
    if (!f.agree)
      errs.agree =
        t("adopt.errors.agree") || "Debes aceptar la política de privacidad";
    return errs;
  };

 const sendAdoptionRequest = async () => {
  const errs = validateAdopt(adoptForm);
  setAdoptErrors(errs);
  setAdoptGeneralError("");
  setAdoptSuccess("");
  if (Object.keys(errs).length) return;

  if (!isAuthenticated) {
    if (!recaptchaToken) {
      setCaptchaError(
        t("adopt.errors.captcha") || "Por favor, marca el CAPTCHA."
      );
      return;
    }
    setCaptchaError("");

    // 🔥 NUEVO: validar en backend si ya existe solicitud con este email
    try {
      const checkRes = await fetch(
        `${API}/adoptions/requests/check/${_id}?email=${encodeURIComponent(adoptForm.email)}`
      );
      const checkData = await checkRes.json();
      if (checkRes.ok && checkData?.requested) {
        setAdoptGeneralError(
          t("adopt.alreadyRequestedBtn") || "Ya enviaste una solicitud con este email."
        );
          setTimeout(() => {
    closeAdoptModal();
  }, 2500);
        return;
      }
    } catch (err) {
      console.error("Error comprobando duplicado invitado:", err);
    }
  }

  try {
    setSending(true);
    const payload = {
      pet_id: _id,
      shelter_id: petShelterId,
      full_name: adoptForm.full_name,
      email: adoptForm.email,
      phone: adoptForm.phone,
      message: adoptForm.message,
      lang,
      agree: adoptForm.agree,
      recaptcha_token: isAuthenticated ? undefined : recaptchaToken,
    };

    const res = await fetch(`${API}/adoptions/requests`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(isAuthenticated ? authHeaders() : {}),
      },
      body: JSON.stringify(payload),
    });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        // 🔥 Caso específico: backend devuelve 422 por palabras inapropiadas
        if (res.status === 422) {
          setAdoptErrors((prev) => ({
            ...prev,
            message: data.error || data.message || "El mensaje contiene palabras inapropiadas.",
          }));
          setSending(false);
          return;
        }

        // 🟠 Resto de errores
        if (data?.error) {
          if (data.error.toLowerCase().includes("message")) {
            setAdoptErrors((prev) => ({
              ...prev,
              message: data.error,
            }));
          } else {
            setAdoptGeneralError(data.error);
          }
        } else {
          setAdoptGeneralError(
            t("adopt.error") || "No se pudo enviar la solicitud. Inténtalo de nuevo."
          );
        }
        setSending(false);
        return;
      }


      // ✅ Éxito
      setAdoptSuccess(
        t("adopt.success") ||
        "Solicitud enviada. El refugio se pondrá en contacto contigo."
      );
      setSending(false);
      setTimeout(() => {
        closeAdoptModal();
      }, 1400);
    } catch (e) {
      console.error(e);
      setAdoptGeneralError(
        t("adopt.error") || "No se pudo enviar la solicitud. Inténtalo de nuevo."
      );
      setSending(false);
    }
  };


  // Helpers para limpiar error al escribir
  const onFieldChange = (field) => (e) => {
    const value = field === "agree" ? e.target.checked : e.target.value;
    setAdoptForm((f) => ({ ...f, [field]: value }));
    if (adoptErrors[field]) {
      setAdoptErrors((errs) => {
        const { [field]: _, ...rest } = errs;
        return rest;
      });
    }
  };

  return (
    <div className="mb-4">
      <div className="d-flex justify-content-end w-100">
        <Link
          to={canEdit ? "/dashboard" : "/"}
          className="btn btn-warning btn-sm mb-3"
        >
          <i className="fa fa-arrow-left"></i> {t("back.home")}
        </Link>
      </div>


      <Row className="mb-4">
        {/* Imagen principal + thumbs */}
        <Col md={6}>
          <div
            className="rounded overflow-hidden mb-3 border shadow-sm d-flex align-items-center justify-content-center bg-black position-relative"
            style={{ minHeight: 320 }}
            onClick={() => setShowModal(true)}
          >
            {/* Banner de estado */}
            {!isVisiblePublic && (
              <>
                {canEdit ? (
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
                  <div
                    className="position-absolute top-0 start-0 w-100 text-center text-white fw-bold"
                    style={{
                      background: "#fd020294",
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
            <div className="d-none d-md-flex gap-2 justify-content-center flex-wrap">
              {imageUrls.map((url, index) => (
                <img
                  key={index}
                  src={url}
                  alt={`Thumb ${index + 1}`}
                  onClick={() => setCurrentImageIndex(index)}
                  className={`rounded border ${index === currentImageIndex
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
        <Col md={6} >
          <Card.Body>
            <Card.Title className="mb-3 text-center fs-3 fw-bold d-flex justify-content-center align-items-center gap-3">
              {cap1(name, lang === "en" ? "en-US" : "es-ES")}

              {!isEntity && isAuthenticated && (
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
                  <FavIcon filled={isFavorite} size={18} />
                </button>
              )}
            </Card.Title>

            <div className="d-flex flex-wrap justify-content-center gap-2 mb-3">
              {canEdit ? (
                <Badge bg={ui.bs}>{statusText}</Badge>
              ) : effectiveStatus === STATUS.ADOPTED ? (
                <Badge bg={ui.bs}>{statusText}</Badge>
              ) : effectiveStatus === STATUS.RESERVED ||
                effectiveStatus === STATUS.MEDICAL ? (
                <Badge bg={ui.bs}>
                  {t("animals.temp_unavailable") || "No disponible"}
                </Badge>
              ) : isVisiblePublic ? (
                <Badge bg={ui.bs}>{statusText}</Badge>
              ) : (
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
            {canEdit && (
              <div className="d-flex justify-content-center my-3">
                <div className="alert alert-primary d-flex align-items-center gap-2 shadow-sm mb-0 px-4 py-2 rounded-pill">
                  <i className="fa fa-eye"></i>
                  <strong className="me-2">
                    {t("pet.views") || "Visualizaciones"}:
                  </strong>
                  <span className="badge bg-light text-dark fs-6">
                    {pet?.views ?? 0}
                  </span>
                </div>
              </div>
            )}
            {canEdit && adoptStats?.total !== null && (
              <div className="my-3 d-flex justify-content-center">
                <div className="card p-2 shadow-sm w-100" style={{ maxWidth: 500 }}>
                  <div className="card-body">
                    <h5 className="card-title mb-3 text-center">
                      <i className="fa fa-envelope-open-text me-2"></i>
                      {t("adopt.requests") || "Solicitudes de adopción"}
                    </h5>

                    {/* Total */}
                    <div className="d-flex justify-content-between align-items-center border-bottom py-2">
                      <span className="fw-semibold">
                        {t("adopt.total") || "Total"}
                      </span>
                      <span className="badge bg-primary fs-6">
                        {adoptStats.total}
                      </span>
                    </div>

                    {/* Desglose por estado */}
                    {adoptStats?.byStatus &&
                      Object.entries(adoptStats.byStatus).map(
                        ([key, value]) => {
                          const L = ADOPT_STATUS_LABELS(t);
                          if (typeof value !== "number" || value <= 0)
                            return null;

                          return (
                            <div
                              key={key}
                              className="d-flex justify-content-between align-items-center border-bottom py-2"
                            >
                              <span>{L[key] || key}</span>
                              <span className="fw-bold">{value}</span>
                            </div>
                          );
                        }
                      )}
                  </div>
                </div>
              </div>
            )}

            {/* Descripción */}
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
                        className={`badge ${vaccinated ? "bg-success" : "bg-secondary"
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
                        className={`badge ${neutered ? "bg-success" : "bg-secondary"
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
                          className={`badge ${microchip ? "bg-success" : "bg-secondary"
                            }`}
                        >
                          {microchip ? t("general.yes") : t("general.no")}
                        </span>
                        {microchip && chip_number && canEdit && (
                          <div className="small text-muted mt-1">
                            {t("pet.chipNumber")} <code>{chip_number}</code>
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
                        className={`badge ${dog_friendly ? "bg-success" : "bg-secondary"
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
                        className={`badge ${cat_friendly ? "bg-success" : "bg-secondary"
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

            {shelter_id && !canEdit && (
              <Link
                to={`/shelter/${shelter_id?.slug || ""}`}
                state={{ shelter_slug: shelter_id?.slug || "" }}
                className="btn btn-primary w-md-auto"
              >
                🐾{" "}
                {t("pet.viewShelterAnimals") || "Ver más animales del refugio"}
              </Link>
            )}

            {!showNothing && showContactButtons && (
              alreadyRequested ? (
                <button
                  className="btn btn-secondary w-50 w-md-auto"
                  disabled
                  title={t("adopt.alreadyRequested") || "Ya enviaste una solicitud para este animal"}
                >
                  📩 {t("adopt.alreadyRequestedBtn") || "Ya enviaste una solicitud para este animal"}
                </button>
              ) : (
                <button
                  className="btn btn-info w-50 w-md-auto"
                  onClick={openAdoptModal}
                  title={t("pet.adopt")}
                >
                  📩 {t("pet.adopt")}
                </button>
              )
            )}

          </div>
        </Col>
      </Row>

      {/* Google Maps */}
      {coords && (
        <div
          style={{ height: "300px", position: "relative" }}
          className="mb-4 rounded overflow-hidden shadow-sm"
        >
          <GoogleMapWrapper coords={coords} shelter={shelter_id} t={t} />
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

      {/* Modal de adopción (con errores inline) */}
      <Modal show={showAdoptModal} onHide={closeAdoptModal} centered>
        <Modal.Header closeButton>
          <Modal.Title>
            {t("adopt.title") || "Solicitud de adopción"}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {adoptGeneralError && (
            <Alert variant="danger" className="mb-3">
              {adoptGeneralError}
            </Alert>
          )}
          {adoptSuccess && (
            <Alert variant="success" className="mb-3">
              {adoptSuccess}
            </Alert>
          )}


          <div className="mb-3">
            <label className="form-label">
              {t("adopt.full_name") || "Nombre completo"}
            </label>
            <input
              type="text"
              className={`form-control ${adoptErrors.full_name ? "is-invalid" : ""
                }`}
              value={adoptForm.full_name}
              onChange={onFieldChange("full_name")}
              placeholder={t("adopt.full_name_ph") || "Tu nombre y apellidos"}
            />
            {adoptErrors.full_name && (
              <div className="text-danger small mt-1">
                {adoptErrors.full_name}
              </div>
            )}
          </div>

          <div className="mb-3">
            <label className="form-label">Email</label>
            <input
              type="email"
              className={`form-control ${adoptErrors.email ? "is-invalid" : ""
                }`}
              value={adoptForm.email}
              onChange={onFieldChange("email")}
              placeholder="tucorreo@ejemplo.com"
            />
            {adoptErrors.email && (
              <div className="text-danger small mt-1">{adoptErrors.email}</div>
            )}
          </div>

          <div className="mb-3">
            <label className="form-label">
              {t("adopt.phone") || "Teléfono"}
            </label>
            <input
              type="tel"
              className={`form-control ${adoptErrors.phone ? "is-invalid" : ""
                }`}
              value={adoptForm.phone}
              onChange={onFieldChange("phone")}
              placeholder={t("adopt.phone_ph") || "+34 600 000 000"}
            />
            {adoptErrors.phone && (
              <div className="text-danger small mt-1">{adoptErrors.phone}</div>
            )}
          </div>

          <div className="mb-3">
            <label className="form-label">
              {t("adopt.message") || "Mensaje"}
            </label>
            <textarea
              className="form-control"
              rows={4}
              value={adoptForm.message}
              onChange={onFieldChange("message")}
              placeholder={
                t("adopt.message_ph") ||
                "Cuéntanos sobre tu hogar, experiencia con animales, etc."
              }
            />
            {adoptErrors.message && (
              <div className="text-danger small mt-1">{adoptErrors.message}</div>
            )}
            <small className="text-muted">
              {t("adopt.about_pet_prefix") || "Solicitud para"}:{" "}
              <strong>{name}</strong>
            </small>
          </div>

          <div className="form-check mb-2">
            <input
              className={`form-check-input ${adoptErrors.agree ? "is-invalid" : ""
                }`}
              type="checkbox"
              id="adoptAgree"
              checked={adoptForm.agree}
              onChange={onFieldChange("agree")}
            />
            <label className="form-check-label" htmlFor="adoptAgree">
              {t("adopt.agree_policy") || "Acepto la política de privacidad"}
            </label>
            {adoptErrors.agree && (
              <div className="text-danger small mt-1">{adoptErrors.agree}</div>
            )}
          </div>

          {!isAuthenticated && (
            <div className="mb-3">
              <ReCAPTCHA
                sitekey={RECAPTCHA_SITE_KEY}
                onChange={(token) => {
                  setRecaptchaToken(token || "");
                  setCaptchaError("");
                }}
                onExpired={() => setRecaptchaToken("")}
              />
              {captchaError && <div className="text-danger small mt-1">{captchaError}</div>}
            </div>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button
            variant="secondary"
            onClick={closeAdoptModal}
            disabled={sending}
          >
            {t("common.cancel") || "Cancelar"}
          </Button>
          <Button
            variant="primary"
            onClick={sendAdoptionRequest}
            disabled={sending}
          >
            {sending && (
              <Spinner animation="border" size="sm" className="me-2" />
            )}
            {t("adopt.send") || "Enviar solicitud"}
          </Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
};

export default PetDetails;
