import React, { useEffect, useState } from "react";
import {
  Form,
  Card,
  Button,
  Pagination,
  Modal,
  Badge,
  Carousel,
  Spinner,
  ButtonGroup,
  ToggleButton,
  Row,
  Col,
} from "react-bootstrap";
import { useTranslation } from "react-i18next";
import SummaryStats from "../../components/SummaryStats/SummaryStatsComponent";
import { Link, useLocation } from "react-router-dom";
import { FaHeart, FaRegHeart } from "react-icons/fa";
import { BsGrid3X3GapFill, BsListUl } from "react-icons/bs";
import { useSelector } from "react-redux";
import notfound from "../../src/assets/notfound.png";
import { useAuthFetchJSON } from "../../src/customHooks/useAuthFetchJSON";
import { useToast } from "../../src/customHooks/useToast";

const API = import.meta.env.VITE_API_URL;

// Estados del modelo
const STATUS = Object.freeze({
  DRAFT: 0,
  AVAILABLE: 1,
  RESERVED: 2,
  ADOPTED: 3,
  MEDICAL: 4,
});

// Helpers
const labelByLang = (obj, lang) =>
  lang === "en"
    ? obj?.name_en || obj?.name_es || "Desconocido"
    : obj?.name_es || obj?.name_en || "Unknown";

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

const LandingHome = () => {
  const showToast = useToast();
  const fetchJSON = useAuthFetchJSON(showToast);
  const [showFilters, setShowFilters] = useState(false);

  const { t } = useTranslation();
  const location = useLocation();
  const lang = useSelector((state) => state.language.lang);
  const { userData } = useSelector((state) => state.auth || {});
  const token = localStorage.getItem("token") || "";
  const isAuthenticated = Boolean(token);
  const isEntity = userData?.role !== "entity";

  // UI
  const [showModal, setShowModal] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [selectedPet, setSelectedPet] = useState(null);
  const [view, setView] = useState("grid");

  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== "undefined"
      ? window.matchMedia("(max-width: 767.98px)").matches
      : false
  );

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mql = window.matchMedia("(max-width: 767.98px)");
    const onChange = (e) => setIsMobile(e.matches);
    if (mql.addEventListener) mql.addEventListener("change", onChange);
    else mql.addListener(onChange);
    return () => {
      if (mql.removeEventListener) mql.removeEventListener("change", onChange);
      else mql.removeListener(onChange);
    };
  }, []);
  useEffect(() => {
    if (isMobile && view !== "grid") setView("grid");
  }, [isMobile, view]);
  const effectiveView = isMobile ? "grid" : view;

  // Favoritos
  const [favoritePets, setFavoritePets] = useState(() => {
    const stored = localStorage.getItem("favoritePets");
    return stored ? JSON.parse(stored) : [];
  });

  // Data
  const [animals, setAnimals] = useState([]);
  const [speciesOpts, setSpeciesOpts] = useState([]);
  const [breedOpts, setBreedOpts] = useState([]);
  const [sizeOpts, setSizeOpts] = useState([]);
  const [ageCatOpts, setAgeCatOpts] = useState([]);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  const [filtros, setFiltros] = useState({
    species: "",
    breed: "",
    size: "",
    ageCategory: "",
    gender: "",
  });

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 18;
  const selectedAssociation = location.state?.association || null;

  const resetFilters = () => {
    setFiltros({
      species: "",
      breed: "",
      size: "",
      ageCategory: "",
      gender: "",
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

  useEffect(() => {
    localStorage.setItem("favoritePets", JSON.stringify(favoritePets));
  }, [favoritePets]);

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
        setErr("No se pudieron cargar los datos");
      }
    })();
  }, []);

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

  const buildQuery = () => {
    const params = new URLSearchParams();
    params.append("status", STATUS.AVAILABLE);
    if (filtros.species) params.append("species_id", filtros.species);
    if (filtros.breed) params.append("breed_id", filtros.breed);
    if (filtros.size) params.append("size_id", filtros.size);
    if (filtros.gender) params.append("gender", filtros.gender);
    if (selectedAssociation) params.append("shelter_id", selectedAssociation);
    if (filtros.ageCategory) {
      const cat = ageCatOpts.find((c) => c._id === filtros.ageCategory);
      if (cat?.min_years != null) params.append("min_age", cat.min_years);
      if (cat?.max_years != null) params.append("max_age", cat.max_years);
    }
    params.append("page", currentPage);
    params.append("limit", itemsPerPage);
    return params.toString();
  };

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const qs = buildQuery();
        const res = await fetchJSON(`${API}/animals?${qs}`);
        const _animals = res.data || res;
        setAnimals(_animals);
        setTotalPages(res.pagination?.pages || 1);
        setErr("");
      } catch (e) {
        console.error(e);
        setErr("No se pudieron cargar los animales");
      } finally {
        setLoading(false);
      }
    })();
  }, [filtros, currentPage, selectedAssociation]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFiltros((prev) => {
      const next = { ...prev, [name]: value };
      if (name === "species") {
        next.breed = "";
        next.ageCategory = "";
      }
      return next;
    });
    setCurrentPage(1);
  };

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

  const firstImageUrl = (animal) => {
    const first = animal.images?.[0];
    if (!first) return "https://via.placeholder.com/600x400?text=A+Z+O+O+P+T+A";
    if (/^https?:\/\//i.test(first)) return first;
    return `${API}/uploads/animals/${first}`;
  };

  /* ---------- items (grid / list) ---------- */
  // Dentro de LandingHome.jsx

  // Dentro de LandingHome.jsx

  const GridItem = ({ animal }) => {
    const id = String(animal._id || animal.id);
    const isFavorite = favoritePets.includes(id);

    return (
      <div className="col-6 col-md-4 col-lg-2 px-1 mb-2">
        <Card className="h-100 shadow-sm p-0 border-0">
          {/* Imagen clicable */}
          <div
            className="position-relative"
            style={{ cursor: "pointer" }}
            onClick={() => {
              setSelectedPet(animal);
              setCurrentImageIndex(0);
              setShowModal(true);
            }}
          >
            {/* Imagen */}
            <Card.Img
              variant="top"
              src={firstImageUrl(animal)}
              style={{ height: "200px", objectFit: "cover" }}
            />

            {/* Degradado */}
            <div
              className="position-absolute bottom-0 start-0 w-100"
              style={{
                background:
                  "linear-gradient(to top, rgba(0,0,0,0.8) 0%, rgba(0,0,0,0.4) 50%, transparent 100%)",
                height: "50px",
              }}
            ></div>

            {/* Nombre abajo a la izquierda */}
            <div
              className="position-absolute bottom-0 start-0 px-2 pb-1"
              style={{
                color: "#fff",
                fontWeight: "600",
                fontSize: "1.5rem",
                textShadow: "0px 2px 4px rgba(0,0,0,0.6)",
              }}
            >
              {cap1(animal.name, lang === "en" ? "en-US" : "es-ES")}
            </div>

            {/* Botón favorito en esquina superior derecha */}
            {isAuthenticated && isEntity && (
              <button
                type="button"
                className="position-absolute top-0 end-0 m-2 shadow-sm rounded-circle d-flex align-items-center justify-content-center border-0 bg-white"
                style={{ width: 36, height: 36, padding: 0, lineHeight: 1 }}
                onMouseDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                }}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  e.nativeEvent?.stopImmediatePropagation?.();
                  toggleFavorite(id);
                }}
                aria-label={
                  isFavorite ? "Quitar de favoritos" : "Añadir a favoritos"
                }
              >
                {isFavorite ? (
                  <FaHeart size={18} color="red" />
                ) : (
                  <FaRegHeart size={18} />
                )}
              </button>
            )}
          </div>

          {/* Info */}
          <Card.Body className="p-2 d-flex flex-column">
            <Card.Text className="mb-2 small flex-grow-1">
              <strong>{t("filters.breed")}:</strong>{" "}
              {labelByLang(animal.breed_id, lang)}
              <br />
              <strong>{t("filters.size")}:</strong>{" "}
              {labelByLang(animal.size_id, lang)}
            </Card.Text>

            <Link
              to={`/pet/${id}`}
              state={{ pet: animal }}
              className="btn btn-warning w-100 btn-sm mt-auto rounded-2"
            >
              {t("filters.viewMore")} {animal.name}
            </Link>
          </Card.Body>
        </Card>
      </div>
    );
  };

  const ListItem = ({ animal }) => {
    const id = String(animal._id || animal.id);
    const isFavorite = favoritePets.includes(id);

    return (
      <div className="col-12 col-md-6">
        <div className="list-group-item py-3 px-2 border rounded-3 mb-3 shadow-sm">
          <Row className="g-3 align-items-center">
            {/* Imagen */}
            <Col md="auto">
              <div
                style={{ cursor: "pointer" }}
                onClick={() => {
                  setSelectedPet(animal);
                  setCurrentImageIndex(0);
                  setShowModal(true);
                }}
              >
                <img
                  src={firstImageUrl(animal)}
                  alt={animal.name}
                  style={{
                    width: 120,
                    height: 80,
                    objectFit: "cover",
                    borderRadius: 8,
                  }}
                />
              </div>
            </Col>

            {/* Info */}
            <Col>
              <div className="d-flex align-items-center gap-2 flex-wrap">
                <h5 className="mb-0">
                  {cap1(animal.name, lang === "en" ? "en-US" : "es-ES")}
                </h5>
                <Badge
                  bg={
                    animal.status === STATUS.AVAILABLE
                      ? "success"
                      : animal.status === STATUS.ADOPTED
                      ? "primary"
                      : animal.status === STATUS.RESERVED
                      ? "warning"
                      : animal.status === STATUS.MEDICAL
                      ? "danger"
                      : "secondary"
                  }
                >
                  {animal.status === STATUS.AVAILABLE
                    ? t("animals.status.available", "Disponible")
                    : animal.status === STATUS.ADOPTED
                    ? t("animals.status.adopted", "Adoptado")
                    : animal.status === STATUS.RESERVED ||
                      animal.status === STATUS.MEDICAL
                    ? t(
                        "animals.temp_unavailable",
                        "Temporalmente no disponible"
                      )
                    : t("animals.unavailable_cta", "No disponible")}
                </Badge>
              </div>

              <div className="text-muted small mt-1">
                {labelByLang(animal.species_id, lang)} •{" "}
                {labelByLang(animal.breed_id, lang)} •{" "}
                {labelByLang(animal.size_id, lang)} • {animal.age ?? "-"}{" "}
                {t("pet.years")}
              </div>
            </Col>

            {/* Botones */}
            <Col md="auto" className="d-flex gap-2">
              {isAuthenticated && isEntity && (
                <Button
                  type="button"
                  variant="white"
                  className="border"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                  }}
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    e.nativeEvent?.stopImmediatePropagation?.();
                    toggleFavorite(id);
                  }}
                  aria-label={
                    isFavorite ? "Quitar de favoritos" : "Añadir a favoritos"
                  }
                >
                  {isFavorite ? (
                    <FaHeart size={18} color="red" />
                  ) : (
                    <FaRegHeart size={18} />
                  )}
                </Button>
              )}

              <Link
                to={`/pet/${id}`}
                state={{ pet: animal }}
                className="btn btn-warning"
              >
                {t("filters.viewMore")} {animal.name}
              </Link>
            </Col>
          </Row>
        </div>
      </div>
    );
  };

  return (
    <>
      <SummaryStats />

      <div className="container-fluid px-0 p-xl-2">
        {/* Barra superior: filtros HORIZONTALES + resultados + vista */}
        <div className="bg-primary text-white border rounded-3 p-3 ">
          {/* Toggle filtros en móvil */}
          <div className="d-md-none mb-2">
            <button
              type="button"
              className="btn btn-light w-100 fw-bold"
              onClick={() => setShowFilters((v) => !v)}
            >
              🔎 {showFilters ? t("common.hideFilters") : t("common.search")}
            </button>
          </div>

          <div className={`collapse ${showFilters ? "show" : ""} d-md-block`}>
            <Row className="g-2 align-items-end">
              <Col xs={6} md={2}>
                <Form.Label className="mb-1">{t("filters.type")}</Form.Label>
                <Form.Select
                  name="species"
                  value={filtros.species}
                  onChange={handleChange}
                >
                  <option value="">{t("filters.all")}</option>
                  {speciesOpts.map((s) => (
                    <option key={s._id} value={s._id}>
                      {labelByLang(s, lang)}
                    </option>
                  ))}
                </Form.Select>
              </Col>

              <Col xs={6} md={2}>
                <Form.Label className="mb-1">{t("filters.breed")}</Form.Label>
                <Form.Select
                  name="breed"
                  value={filtros.breed}
                  onChange={handleChange}
                  disabled={!filtros.species || breedOpts.length === 0}
                >
                  <option value="">{t("filters.all")}</option>
                  {breedOpts.map((b) => (
                    <option key={b._id} value={b._id}>
                      {labelByLang(b, lang)}
                    </option>
                  ))}
                </Form.Select>
              </Col>

              <Col xs={6} md={2}>
                <Form.Label className="mb-1">{t("filters.size")}</Form.Label>
                <Form.Select
                  name="size"
                  value={filtros.size}
                  onChange={handleChange}
                >
                  <option value="">{t("filters.all")}</option>
                  {sizeOpts.map((s) => (
                    <option key={s._id} value={s._id}>
                      {labelByLang(s, lang)}
                    </option>
                  ))}
                </Form.Select>
              </Col>

              <Col xs={6} md={2}>
                <Form.Label className="mb-1">{t("filters.age")}</Form.Label>
                <Form.Select
                  name="ageCategory"
                  value={filtros.ageCategory}
                  onChange={handleChange}
                >
                  <option value="">{t("filters.all")}</option>
                  {ageCatOpts.map((a) => (
                    <option key={a._id} value={a._id}>
                      {ageLabelWithRange(a, lang)}
                    </option>
                  ))}
                </Form.Select>
              </Col>

              <Col xs={6} md={2}>
                <Form.Label className="mb-1">{t("pet.gender")}</Form.Label>
                <Form.Select
                  name="gender"
                  value={filtros.gender}
                  onChange={handleChange}
                >
                  <option value="">{t("filters.all")}</option>
                  <option value="male">{t("pet.male")}</option>
                  <option value="female">{t("pet.female")}</option>
                  <option value="unknown">{t("pet.unknown")}</option>
                </Form.Select>
              </Col>

              {/* Botones: en móvil a ancho completo y en desktop auto */}
              {/* Botones: reset solo icono, ubicación ancho adaptable */}
              <Col xs={12} md="auto" className="d-flex gap-2 mt-2  mt-lg-2">
                <Button
                  variant="secondary"
                  onClick={resetFilters}
                  title={t("filters.reset") || "Reset filtros"}
                  className="p-2 w-auto"
                >
                  <i className="fa fa-undo"></i>
                </Button>

                <Button
                  as={Link}
                  to="/search-location"
                  variant="warning"
                  title={t("locationSearch.title") || "Buscar por ubicación"}
                  className="flex-fill"
                >
                  <i className="fas fa-map-marker-alt me-2"></i>
                  {t("locationSearch.button") ??
                    t("locationSearch.title") ??
                    "Ubicación"}
                </Button>
              </Col>
            </Row>
          </div>

          {/* Línea inferior: resultados + toggle vista */}
          <div className="d-flex align-items-center justify-content-between mt-3">
            <div className="text-white small">
              {t("filters.results", { defaultValue: "Resultados" })}:{" "}
              <strong>{animals.length}</strong>
            </div>

            <ButtonGroup aria-label="view" className="view-toggle">
              <ToggleButton
                id="view-grid"
                type="radio"
                name="view"
                value="grid"
                checked={effectiveView === "grid"}
                onChange={(e) => setView(e.currentTarget.value)}
                className="d-none d-md-inline-flex align-items-center justify-content-center p-0"
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: "8px 0 0 8px",
                  backgroundColor:
                    effectiveView === "grid" ? "#2c1c75" : "#fff",
                  border:
                    effectiveView === "grid"
                      ? "1px solid #fff"
                      : "1px solid #ccc",
                  color: effectiveView === "grid" ? "#fff" : "#333",
                }}
              >
                <BsGrid3X3GapFill size={18} />
              </ToggleButton>

              <ToggleButton
                id="view-list"
                type="radio"
                name="view"
                value="list"
                checked={effectiveView === "list"}
                onChange={(e) => setView(e.currentTarget.value)}
                disabled={isMobile}
                className="d-none d-md-inline-flex align-items-center justify-content-center p-0"
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: "0 8px 8px 0",
                  backgroundColor:
                    effectiveView === "list" ? "#2c1c75" : "#fff",
                  border:
                    effectiveView === "list"
                      ? "1px solid #fff"
                      : "1px solid #ccc",
                  color: effectiveView === "list" ? "#fff" : "#333",
                }}
              >
                <BsListUl size={18} />
              </ToggleButton>
            </ButtonGroup>
          </div>
        </div>

        {/* Resultados */}
        <div className="row g-3 mt-3">
          {loading ? (
            <div className="col-12 d-flex justify-content-center align-items-center py-5">
              <Spinner
                animation="border"
                role="status"
                variant="primary"
                size="lg"
              >
                <span className="visually-hidden">
                  {t("loading.searching")}
                </span>
              </Spinner>
            </div>
          ) : animals.length === 0 ? (
            <div className="col-12 d-flex flex-column align-items-center justify-content-center py-5">
              <img
                src={notfound}
                alt="No animals found"
                className="mb-3 rounded"
                style={{ maxWidth: "500px", height: "auto" }}
              />
              <h5 className="text-center text-muted">
                {t("filters.noResults") ||
                  "¡Ups! No encontramos ningún peludo con esos filtros."}
              </h5>
              <p className="text-center text-secondary">
                {t("filters.setFilters") ||
                  "Prueba a quitar algunos filtros o buscar por ubicación"}
              </p>
            </div>
          ) : effectiveView === "list" ? (
            animals.map((a) => (
              <ListItem key={String(a._id || a.id)} animal={a} />
            ))
          ) : (
            animals.map((a) => (
              <GridItem key={String(a._id || a.id)} animal={a} />
            ))
          )}
        </div>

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
                        width: "auto",
                        height: "auto",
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
    </>
  );
};

export default LandingHome;
