import React, { useEffect, useState } from "react";
import {
  Form,
  Card,
  Button,
  Pagination,
  Modal,
  Carousel,
  Spinner,
  InputGroup,
  Row,
  Col,
} from "react-bootstrap";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import notfound from "../../src/assets/notfound.png";
import { useAuthFetchJSON } from "../../src/customHooks/useAuthFetchJSON";
import { useToast } from "../../src/customHooks/useToast";
import Loader from "../../common/Loader";

const API = import.meta.env.VITE_API_URL;

// --- helpers ---

const labelByLang = (obj, lang) =>
  lang === "en"
    ? obj?.name_en || obj?.name_es || "-"
    : obj?.name_es || obj?.name_en || "-";

const fmtYears = (n, lang = "es") => {
  if (n == null) return "";
  const v = Number(n);
  return lang === "en"
    ? v === 1
      ? `${v} year`
      : `${v} years`
    : v === 1
    ? `${v} año`
    : `${v} años`;
};

const cap1 = (s, locale = "es-ES") => {
  if (!s) return "";
  const str = String(s).trim();
  return str.charAt(0).toLocaleUpperCase(locale) + str.slice(1);
};

// JWT decode sin libs
function getTokenPayload() {
  try {
    const raw = localStorage.getItem("token");
    if (!raw) return null;
    const [, payload] = raw.split(".");
    if (!payload) return null;
    return JSON.parse(atob(payload));
  } catch {
    return null;
  }
}

// === Estados numéricos (modelo backend) ===
const STATUS = Object.freeze({
  DRAFT: 0,
  AVAILABLE: 1,
  RESERVED: 2,
  ADOPTED: 3,
  MEDICAL: 4,
});

// keys de i18n con fallback
const STATUS_FALLBACK = {
  [STATUS.DRAFT]: "Borrador",
  [STATUS.AVAILABLE]: "Disponible",
  [STATUS.RESERVED]: "En proceso",
  [STATUS.ADOPTED]: "Adoptado",
  [STATUS.MEDICAL]: "Médico",
};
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
      return { bg: "bg-success", icon: "fa-check-circle" };
    case STATUS.RESERVED:
      return { bg: "bg-warning", icon: "fa-clock-o" };
    case STATUS.ADOPTED:
      return { bg: "bg-primary", icon: "fa-heart" };
    case STATUS.MEDICAL:
      return { bg: "bg-danger", icon: "fa-medkit" };
    case STATUS.DRAFT:
    default:
      return { bg: "bg-secondary", icon: "fa-file-text-o" };
  }
};

const MyAnimals = () => {
  const { t } = useTranslation();
  const lang = useSelector((state) => state.language?.lang || "es");
  const { userData } = useSelector((state) => state.auth || {});
  const showToast = useToast();
  const fetchJSON = useAuthFetchJSON(showToast);

  // shelter id robusto
  const payload = getTokenPayload();
  const shelterId =
    userData?.entity_id ||
    userData?.shelter_id ||
    (userData && userData.type === "entity" ? userData?._id : undefined) ||
    (payload?.type === "entity" ? payload?.userId : payload?.entity_id) ||
    userData?._id;

  const isEntity =
    userData?.role === "entity" ||
    userData?.type === "entity" ||
    payload?.type === "entity";

  // UI
  const [showModal, setShowModal] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [selectedPet, setSelectedPet] = useState(null);

  // Data
  const [animals, setAnimals] = useState([]);
  const [speciesOpts, setSpeciesOpts] = useState([]);
  const [breedOpts, setBreedOpts] = useState([]);
  const [sizeOpts, setSizeOpts] = useState([]);
  const [ageCatOpts, setAgeCatOpts] = useState([]);

  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(null); // 👈 NUEVO
  const [adoptStatsMap, setAdoptStatsMap] = useState({}); // { [petId]: { total, byStatus } }
  const [statsLoading, setStatsLoading] = useState(false);

  // Filtros -> AHORA usa status y por defecto 1
  const [filtros, setFiltros] = useState({
    q: "",
    species: "",
    breed: "",
    size: "",
    ageCategory: "",
    gender: "",
    status: String(STATUS.AVAILABLE), // default = 1
  });

  // Paginación
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 18;

  const resetFilters = () => {
    setFiltros({
      q: "",
      species: "",
      breed: "",
      size: "",
      ageCategory: "",
      gender: "",
      status: String(STATUS.AVAILABLE), // vuelve al 1
    });
    setCurrentPage(1);
  };

  const ageLabelWithRange = (ageCat, lang = "es") => {
    const name = labelByLang(ageCat, lang);
    const { min_years: min, max_years: max } = ageCat;
    let range = "";
    if (min != null && max != null)
      range = `${fmtYears(min, lang)} – ${fmtYears(max, lang)}`;
    else if (min != null) range = `≥ ${fmtYears(min, lang)}`;
    else if (max != null) range = `≤ ${fmtYears(max, lang)}`;
    return range ? `${name} (${range})` : name;
  };

  // Cargar species y sizes al inicio
  useEffect(() => {
    (async () => {
      try {
        const [sp, sz] = await Promise.all([
          fetchJSON(`${API}/species?active=true`),
          fetchJSON(`${API}/sizes?active=true`),
        ]);
        setSpeciesOpts(Array.isArray(sp) ? sp : sp.data || []);
        setSizeOpts(Array.isArray(sz) ? sz : sz.data || []);
      } catch (e) {
        console.error(e);
        setErr("No se pudieron cargar datos de filtros");
      }
    })();
  }, []);

  // Cargar breeds y categorías de edad según especie
  useEffect(() => {
    (async () => {
      try {
        const agesURL = filtros.species
          ? `${API}/ages?species_id=${encodeURIComponent(
              filtros.species
            )}&active=true`
          : `${API}/ages?active=true&scope=global`;
        const promises = [fetchJSON(agesURL)];
        if (filtros.species) {
          promises.push(
            fetchJSON(
              `${API}/breeds?species_id=${encodeURIComponent(
                filtros.species
              )}&active=true`
            )
          );
        }
        const [ag, br] = await Promise.all(promises);
        setBreedOpts(
          filtros.species ? (Array.isArray(br) ? br : br?.data || []) : []
        );
        const _ages = Array.isArray(ag) ? ag : ag?.data || [];
        _ages.sort(
          (a, b) => (a.min_years ?? -Infinity) - (b.min_years ?? -Infinity)
        );
        setAgeCatOpts(_ages);
      } catch (e) {
        console.error(e);
        setBreedOpts([]);
        setAgeCatOpts([]);
      }
    })();
  }, [filtros.species]);

  // Construir query string para backend
  const buildQuery = () => {
    const params = new URLSearchParams();

    if (shelterId) params.append("shelter_id", shelterId);

    if (filtros.q) params.append("q", filtros.q.trim());
    if (filtros.species) params.append("species_id", filtros.species);
    if (filtros.breed) params.append("breed_id", filtros.breed);
    if (filtros.size) params.append("size_id", filtros.size);
    if (filtros.gender) params.append("gender", filtros.gender);

    // 👇 status numérico
    if (filtros.status !== "" && filtros.status != null) {
      params.append("status", Number(filtros.status));
    }

    if (filtros.ageCategory) {
      const cat = ageCatOpts.find((c) => c._id === filtros.ageCategory);
      if (cat?.min_years != null) params.append("min_age", cat.min_years);
      if (cat?.max_years != null) params.append("max_age", cat.max_years);
    }

    params.append("page", currentPage);
    params.append("limit", itemsPerPage);
    return params.toString();
  };

  // Cargar animales del refugio según filtros y página
  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        setErr("");

        const qs = buildQuery();
        const url = `${API}/animals?${qs}`;
        const res = await fetchJSON(url, {
          headers: {
            "x-client-role": "entity",
            "x-shelter-id": String(shelterId || ""),
          },
        });

        const _animals = res.data || res;
        setAnimals(_animals);
        setTotalPages(res.pagination?.pages || 1);
        setTotalItems(res.pagination?.total ?? res.total ?? res.count ?? null); // 👈 NUEVO
      } catch (e) {
        console.error(e);
        setErr("No se pudieron cargar los animales del refugio");
      } finally {
        setLoading(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shelterId, filtros, currentPage]);

  // Eventos
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFiltros((prev) => {
      const next = { ...prev, [name]: value };
      if (name === "species") {
        next.breed = "";
        next.ageCategory = "";
      }
      if (name === "status") {
        next.status = value; // "" o "0..4"
      }
      return next;
    });
    setCurrentPage(1);
  };

  const firstImageUrl = (animal) => {
    const first = animal.images?.[0];
    if (!first) return "https://via.placeholder.com/600x400?text=A+Z+O+O+P+T+A";
    if (/^https?:\/\//i.test(first)) return first;
    return `${API}/uploads/animals/${first}`;
  };

  // label traducida de estado
  const statusLabel = (s) => {
    const key = STATUS_TKEY[s];
    const fallback = STATUS_FALLBACK[s] || "";
    return key ? t(key, { defaultValue: fallback }) : fallback;
  };

  // 👇 Rango mostrado en esta página
  const startIdx = (currentPage - 1) * itemsPerPage + 1;
  const endIdx = startIdx + (animals?.length || 0) - 1;

  return (
    <div className="container-fluid px-0">
      <h3 class="text-center text-md-start">{t("sidebar.animals.myanimals") || "Mis animales"}</h3>
      {/* BARRA DE FILTROS */}
      <div className="filters-sticky">
        <div className="bg-primary text-white p-2 shadow-sm rounded-2">
          <Form>
            <Row className="g-2 align-items-end justify-content-between">
              <Col xs={12} md={3} lg={3}>
                <Form.Label className="mb-1">
                  {t("filters.byname") || "Buscar"}
                </Form.Label>
                <InputGroup>
                  <Form.Control
                    type="text"
                    name="q"
                    value={filtros.q}
                    onChange={handleChange}
                    placeholder={
                      t("filters.searchnamePlaceholder") ||
                      "Nombre o descripción..."
                    }
                  />
                </InputGroup>
              </Col>

              <Col xs={6} md={2} lg={2}>
                <Form.Label className="mb-1">{t("filters.type")}</Form.Label>
                <Form.Select
                  name="species"
                  value={filtros.species}
                  onChange={handleChange}
                  className="bg-light text-dark"
                >
                  <option value="">{t("filters.all")}</option>
                  {speciesOpts.map((s) => (
                    <option key={s._id} value={s._id}>
                      {labelByLang(s, lang)}
                    </option>
                  ))}
                </Form.Select>
              </Col>

              <Col xs={6} md={2} lg={2}>
                <Form.Label className="mb-1">{t("filters.breed")}</Form.Label>
                <Form.Select
                  name="breed"
                  value={filtros.breed}
                  onChange={handleChange}
                  disabled={!filtros.species}
                  className="bg-light text-dark"
                >
                  <option value="">{t("filters.all")}</option>
                  {breedOpts.map((b) => (
                    <option key={b._id} value={b._id}>
                      {labelByLang(b, lang)}
                    </option>
                  ))}
                </Form.Select>
              </Col>

              <Col xs={6} md={2} lg={2}>
                <Form.Label className="mb-1">{t("filters.size")}</Form.Label>
                <Form.Select
                  name="size"
                  value={filtros.size}
                  onChange={handleChange}
                  className="bg-light text-dark"
                >
                  <option value="">{t("filters.all")}</option>
                  {sizeOpts.map((s) => (
                    <option key={s._id} value={s._id}>
                      {labelByLang(s, lang)}
                    </option>
                  ))}
                </Form.Select>
              </Col>

              <Col xs={6} md={2} lg={2}>
                <Form.Label className="mb-1">{t("filters.age")}</Form.Label>
                <Form.Select
                  name="ageCategory"
                  value={filtros.ageCategory}
                  onChange={handleChange}
                  className="bg-light text-dark"
                >
                  <option value="">{t("filters.all")}</option>
                  {ageCatOpts.map((a) => (
                    <option key={a._id} value={a._id}>
                      {ageLabelWithRange(a, lang)}
                    </option>
                  ))}
                </Form.Select>
              </Col>

              <Col xs={6} md={2} lg={1}>
                <Form.Label className="mb-1">{t("pet.gender")}</Form.Label>
                <Form.Select
                  name="gender"
                  value={filtros.gender}
                  onChange={handleChange}
                  className="bg-light text-dark"
                >
                  <option value="">{t("filters.all")}</option>
                  <option value="male">{t("pet.male")}</option>
                  <option value="female">{t("pet.female")}</option>
                  <option value="unknown">{t("pet.unknown")}</option>
                </Form.Select>
              </Col>

              {/* 👇 NUEVO: filtro por status (default = 1) */}
              <Col xs={6} md={2} lg={2}>
                <Form.Label className="mb-1">
                  {t("animals.statusselect") || "Estado"}
                </Form.Label>
                <Form.Select
                  name="status"
                  value={filtros.status}
                  onChange={handleChange}
                  className="bg-light text-dark"
                >
                  <option value="">{t("filters.all")}</option>
                  <option value={STATUS.AVAILABLE}>
                    {statusLabel(STATUS.AVAILABLE)}
                  </option>
                  <option value={STATUS.RESERVED}>
                    {statusLabel(STATUS.RESERVED)}
                  </option>
                  <option value={STATUS.ADOPTED}>
                    {statusLabel(STATUS.ADOPTED)}
                  </option>
                  <option value={STATUS.MEDICAL}>
                    {statusLabel(STATUS.MEDICAL)}
                  </option>
                  <option value={STATUS.DRAFT}>
                    {statusLabel(STATUS.DRAFT)}
                  </option>
                </Form.Select>
              </Col>

              {/* Botones: centrados en móvil */}
              <Col xs={12} md={"auto"} className="d-flex gap-2 filters-actions">
                <Button
                  variant="light"
                  size="sm"
                  className="mt-3 mt-md-0 d-flex align-items-center gap-2 fw-semibold"
                  onClick={resetFilters}
                >
                  <i className="fas fa-rotate-right"></i>
                  {t("filters.reset") || "Reset filtros"}
                </Button>

                <Button
                  as={Link}
                  to="/animals/new-animal"
                  variant="warning"
                  size="sm"
                  className="mt-3 mt-md-0 d-flex align-items-center gap-2 fw-semibold"
                >
                  <i className="fas fa-plus"></i>
                  {t("animals.add_new") || "Añadir animal"}
                </Button>
              </Col>
            </Row>
          </Form>
        </div>
      </div>

      {/* 👇 Contador de resultados */}
      <div className="d-flex align-items-center justify-content-between mt-2 px-3">
        <div className="text-muted small">
          {loading ? (
            <Loader
              show={true}
              logo="/icon512.png"
              text={t("profile.loading")}
            />
          ) : totalItems != null ? (
            <>
              {t("common.showing", "Mostrando")} {animals.length ? startIdx : 0}
              {animals.length ? `-${endIdx}` : ""} {t("common.of", "de")}{" "}
              {totalItems} {t("common.results", "resultados")}
            </>
          ) : (
            <>
              {animals.length} {t("common.results", "resultados")}{" "}
              {t("common.thisPage", "(esta página)")}
            </>
          )}
        </div>
        <div className="small text-muted">
          {!loading && totalPages > 1 && (
            <>
              {t("common.page", "Página")} {currentPage} / {totalPages}
            </>
          )}
        </div>
      </div>

      {/* CONTENIDO / RESULTADOS */}
      <div className="px-3">
        {err && <div className="alert alert-danger mt-3">{err}</div>}

        {loading ? (
          <div className="d-flex justify-content-center align-items-center py-5">
            <Spinner
              animation="border"
              role="status"
              variant="primary"
              size="lg"
            >
              <span className="visually-hidden">
                <Loader
                  show={true}
                  logo="/icon512.png"
                  text={t("profile.loading")}
                />
              </span>
            </Spinner>
          </div>
        ) : (
          <div className="row g-3 mt-3">
            {animals.length === 0 ? (
              <div className="col-12 d-flex flex-column align-items-center justify-content-center py-5">
                <img
                  src={notfound}
                  alt="No animals found"
                  className="mb-3 rounded notfound-img"
                />
                <h5 className="text-center text-muted">
                  {t("filters.noResults") ||
                    "¡Ups! No encontramos ningún peludo con esos filtros."}
                </h5>
                <p className="text-center text-secondary">
                  {t("filters.setFiltersAdmin") ||
                    "Prueba a quitar algunos filtros o buscar por ubicación"}
                </p>
              </div>
            ) : (
              animals.map((animal) => {
                const id = animal._id || animal.id;
                const img = firstImageUrl(animal);

                // Compatibilidad con docs legacy con "available"
                const statusNum =
                  typeof animal.status === "number"
                    ? animal.status
                    : animal.available === true
                    ? STATUS.AVAILABLE
                    : STATUS.DRAFT;

                const isVisible = statusNum === STATUS.AVAILABLE;

                return (
                  <div key={id} className="col-6 col-md-4 col-lg-2 px-1 mb-2">
                    <Card className="h-100 shadow-sm p-0">
                      <div
                        className="position-relative"
                        style={{ cursor: "pointer" }}
                        onClick={() => {
                          setSelectedPet(animal);
                          setCurrentImageIndex(0);
                          setShowModal(true);
                        }}
                      >
                        {/* Banner de estado si NO es Disponible */}
                        {!isVisible && (
                          <div
                            className={`status-banner ${
                              getStatusUI(statusNum).bg
                            } text-white`}
                          >
                            <i
                              className={`fa ${
                                getStatusUI(statusNum).icon
                              } me-1`}
                            />
                            {statusLabel(statusNum)}
                          </div>
                        )}

                        <Card.Img
                          variant="top"
                          src={img}
                          style={{ height: "200px", objectFit: "cover" }}
                          alt={animal.name}
                        />
                        {/* Notificación de NUEVAS solicitudes */}
                        {animal?.adoption_requests_by_status?.new > 0 && (
                          <button
                            type="button"
                            className="notif-pulse badge-notif"
                            title={ADOPT_STATUS_LABELS(t)?.new || "Nuevas"}
                            aria-label={`${
                              animal.adoption_requests_by_status.new
                            } ${ADOPT_STATUS_LABELS(t)?.new || "nuevas"}`}
                            onClick={(e) => {
                              e.stopPropagation();
                            }}
                          >
                            <span className="ping" aria-hidden="true" />
                            <i className="fa fa-bell" aria-hidden="true" />
                            <span className="count">
                              {animal.adoption_requests_by_status.new === 1
                                ? t("adopt.newRequests", "1 nueva solicitud")
                                : t(
                                    "adopt.newRequests_plural",
                                    "{{count}} nuevas solicitudes",
                                    {
                                      count:
                                        animal.adoption_requests_by_status.new,
                                    }
                                  )}
                            </span>
                          </button>
                        )}
                      </div>
                      <Card.Body className="p-2">
                        <Card.Title className="mb-1 h5">
                          {cap1(animal.name, lang === "en" ? "en-US" : "es-ES")}
                        </Card.Title>

                        <div className="d-flex gap-2">
                          <Link
                            to={`/pet/${id}`}
                            state={{ pet: animal }}
                            className="btn btn-outline-primary btn-sm w-100"
                          >
                            {t("filters.viewData") || "Ver más"}
                          </Link>
                          <Link
                            to={`/animals/${id}/edit`}
                            className="btn btn-warning btn-sm"
                            title={t("common.edit") || "Editar"}
                          >
                            <i className="fas fa-edit"></i>
                          </Link>
                        </div>

                        {/* ⬇️ Stats de adopciones adjuntas por el backend (solo dueños) */}
                        {Number.isFinite(animal?.adoption_requests_count) && (
                          <div className="mt-2">
                            <div
                              className={`border rounded-3 p-2 mb-2 ${
                                !animal?.views
                                  ? "bg-danger text-white"
                                  : "bg-light"
                              }`}
                            >
                              <div className="d-flex justify-content-between align-items-center">
                                <span className="fw-semibold">
                                  {t("pet.views") || "Visualizaciones"}
                                </span>
                                <span
                                  className={`badge ${
                                    !animal?.views
                                      ? "bg-light text-danger"
                                      : "bg-primary"
                                  }`}
                                >
                                  {animal?.views ?? 0}
                                </span>
                              </div>
                            </div>

                            <div className="border rounded-3 p-2 bg-light">
                              <div className="d-flex justify-content-between align-items-center">
                                <span className="fw-semibold">
                                  {t("adopt.requests") ||
                                    "Solicitudes de adopción"}
                                </span>
                                <span className="badge bg-primary">
                                  {animal.adoption_requests_count}
                                </span>
                              </div>
                            </div>
                          </div>
                        )}
                      </Card.Body>
                    </Card>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* Paginación */}
        {!loading && totalPages > 1 && (
          <Pagination className="justify-content-center mt-4">
            {[...Array(totalPages)].map((_, index) => (
              <Pagination.Item
                key={index}
                active={index + 1 === currentPage}
                onClick={() => setCurrentPage(index + 1)}
              >
                {index + 1}
              </Pagination.Item>
            ))}
          </Pagination>
        )}
      </div>

      {/* Modal imágenes */}
      <Modal
        show={showModal}
        onHide={() => setShowModal(false)}
        centered
        size="lg"
      >
        <Modal.Header closeButton>
          <Modal.Title>
            {cap1(selectedPet?.name, lang === "en" ? "en-US" : "es-ES")}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body className="p-0">
          <Carousel
            interval={3000}
            indicators
            defaultActiveIndex={currentImageIndex}
          >
            {(selectedPet?.images || []).map((img, index) => {
              const url = /^https?:\/\//i.test(img)
                ? img
                : `${API}/uploads/animals/${img}`;
              return (
                <Carousel.Item key={index}>
                  <div
                    className="d-flex align-items-center justify-content-center bg-black"
                    style={{
                      height: "70vh",
                      maxHeight: "80vh",
                      overflow: "hidden",
                    }}
                  >
                    <img
                      src={url}
                      alt={`Imagen ${index + 1}`}
                      style={{
                        maxWidth: "100%",
                        maxHeight: "100%",
                        objectFit: "contain",
                      }}
                    />
                  </div>
                </Carousel.Item>
              );
            })}
          </Carousel>
        </Modal.Body>
      </Modal>
    </div>
  );
};

export default MyAnimals;
