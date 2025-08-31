import React, { useEffect, useState } from "react";
import {
  Form,
  Card,
  Button,
  Pagination,
  Modal,
  Carousel,
  Spinner,
  ButtonGroup,
  ToggleButton,
} from "react-bootstrap";
import { useTranslation } from "react-i18next";
import SummaryStats from "../../components/SummaryStats/SummaryStatsComponent";
import { Link, useLocation } from "react-router-dom";
import { FaHeart, FaRegHeart } from "react-icons/fa";
import { BsGrid3X3GapFill, BsListUl } from "react-icons/bs";
import { useSelector } from "react-redux";
import notfound from "../../src/assets/notfound.png";

const API = "http://localhost:3001";

const fetchJSON = async (url) => {
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${localStorage.getItem("token") || ""}` },
  });
  if (!res.ok) throw new Error(`Error fetch: ${url}`);
  return res.json();
};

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

const LandingHome = () => {
  const { t } = useTranslation();
  const location = useLocation();
  const lang = useSelector((state) => state.language.lang);
  const { userData } = useSelector((state) => state.auth || {});
  const token = localStorage.getItem("token") || "";
  const isAuthenticated = Boolean(token);
  const isAdmin = userData?.role !== "admin"; // tu lógica original

  // UI
  const [showModal, setShowModal] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [selectedPet, setSelectedPet] = useState(null);
  const [view, setView] = useState("grid"); // 'grid' | 'list'

  // List view deshabilitado en móvil (<768px)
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

  // Filtros
  const [filtros, setFiltros] = useState({
    species: "",
    breed: "",
    size: "",
    ageCategory: "",
    gender: "",
  });

  // Paginación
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
        const res = await fetch(`${API}/favorites`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) throw new Error("Favs fetch failed");
        const data = await res.json();
        const ids = (data?.data || []).map((id) => String(id));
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

  // query solo disponibles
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
      const token = localStorage.getItem("token");
      if (!token) return;
      const resp = await fetch(`${API}/favorites/${id}/toggle`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!resp.ok) throw new Error(await resp.text());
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
  const GridItem = ({ animal }) => {
    const id = String(animal._id || animal.id);
    const isFavorite = favoritePets.some((x) => String(x) === id);
    return (
      <div className="col-6 col-md-4 col-lg-2 px-1 mb-2">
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
            <Card.Img
              variant="top"
              src={firstImageUrl(animal)}
              style={{ height: "200px", objectFit: "cover" }}
            />
            {isAuthenticated && isAdmin && (
              <button
                type="button"
                className="position-absolute bottom-0 end-0 m-2 shadow-sm rounded-circle d-flex align-items-center justify-content-center border-0 bg-white"
                style={{ width: 36, height: 36, padding: 0, lineHeight: 1 }}
                onClick={(e) => {
                  e.stopPropagation();
                  toggleFavorite(id);
                }}
                aria-label={
                  isFavorite ? t("filters.removeFav") : t("filters.addto")
                }
                title={isFavorite ? t("filters.removeFav") : t("filters.addto")}
              >
                {isFavorite ? (
                  <FaHeart size={18} color="red" />
                ) : (
                  <FaRegHeart size={18} />
                )}
              </button>
            )}
          </div>

          <Card.Body className="p-2">
            <Card.Title className="fs-6">
              {cap1(animal.name, lang === "en" ? "en-US" : "es-ES")}
            </Card.Title>
            <Card.Text className="mb-1">
              <strong>{t("filters.breed")}:</strong>{" "}
              {labelByLang(animal.breed_id, lang)}
              <br />
              <strong>{t("filters.size")}:</strong>{" "}
              {labelByLang(animal.size_id, lang)}
              <br />
              <strong>{t("filters.age")}:</strong> {animal.age ?? "-"}
            </Card.Text>
            <Link
              to={`/pet/${id}`}
              state={{ pet: animal }}
              className="btn btn-warning w-100 btn-sm"
            >
              {t("filters.viewMore")} {animal.name}
            </Link>
          </Card.Body>
        </Card>
      </div>
    );
  };

  // Tarjeta horizontal SIN badges: 1 por fila en móvil, 2 por fila >= md
  const ListItem = ({ animal }) => {
    const id = String(animal._id || animal.id);
    const isFavorite = favoritePets.some((x) => String(x) === id);
    const img = firstImageUrl(animal);
    return (
      <div className="col-12 col-md-6">
        <Card className="h-100 shadow-sm">
          <div className="d-flex">
            <div
              style={{ width: 180, minWidth: 180 }}
              className="overflow-hidden"
            >
              <img
                src={img}
                alt={animal.name}
                style={{
                  width: "100%",
                  height: 120,
                  objectFit: "cover",
                  display: "block",
                  cursor: "pointer",
                }}
                onClick={() => {
                  setSelectedPet(animal);
                  setCurrentImageIndex(0);
                  setShowModal(true);
                }}
              />
            </div>

            <Card.Body className="p-3 d-flex flex-column">
              <h5 className="mb-1">
                {cap1(animal.name, lang === "en" ? "en-US" : "es-ES")}
              </h5>
              <div className="text-muted small mb-2">
                {labelByLang(animal.species_id, lang)} •{" "}
                {labelByLang(animal.breed_id, lang)} •{" "}
                {labelByLang(animal.size_id, lang)} • {animal.age ?? "-"}{" "}
                {t("pet.years") || "años"}
              </div>

              <div className="mt-auto d-flex gap-2">
                {isAuthenticated && isAdmin && (
                  <Button
                    variant="white"
                    className="border"
                    onClick={() => toggleFavorite(id)}
                    title={
                      isFavorite ? t("filters.removeFav") : t("filters.addto")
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
              </div>
            </Card.Body>
          </div>
        </Card>
      </div>
    );
  };

  return (
    <>
      <SummaryStats />

      <div className="container-fluid">
        <div className="row">
          {/* Sidebar filtros (STICKY) */}
          <div className="col-12 col-lg-2 bg-primary text-white rounded-2 pb-3 my-3">
            <div className="sticky-top" style={{ top: "1rem", zIndex: 1020 }}>
              <h5 className="mt-3">{t("filters.title")}</h5>
              {err && <div className="alert alert-danger">{err}</div>}

              <Form>
                {/* Species */}
                <Form.Group className="mb-3">
                  <Form.Label className="text-white">
                    {t("filters.type")}
                  </Form.Label>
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
                </Form.Group>

                {/* Breed */}
                <Form.Group className="mb-3">
                  <Form.Label className="text-white">
                    {t("filters.breed")}
                  </Form.Label>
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
                </Form.Group>

                {/* Size */}
                <Form.Group className="mb-3">
                  <Form.Label className="text-white">
                    {t("filters.size")}
                  </Form.Label>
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
                </Form.Group>

                {/* Age category */}
                <Form.Group className="mb-3">
                  <Form.Label className="text-white">
                    {t("filters.age")}
                  </Form.Label>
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
                </Form.Group>

                {/* Gender */}
                <Form.Group className="mb-4">
                  <Form.Label className="text-white">
                    {t("pet.gender")}
                  </Form.Label>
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
                </Form.Group>

                <Button
                  variant="light"
                  size="sm"
                  className="w-50 mt-3 ms-auto d-flex align-items-center justify-content-center gap-2 fw-semibold"
                  onClick={resetFilters}
                >
                  <i className="fas fa-rotate-right"></i>
                  {t("filters.reset") || "Reset filtros"}
                </Button>

                <hr className="border-light" />

                <Button
                  as={Link}
                  to="/search-location"
                  variant="warning"
                  size="sm"
                  className="w-100 mt-2 ms-auto d-flex align-items-center justify-content-center gap-2 fw-semibold"
                >
                  <i className="fas fa-map-marker-alt"></i>
                  {t("locationSearch.title") || "Buscar por ubicación"}
                </Button>
              </Form>
            </div>
          </div>

          {/* Resultados */}
          <div className="col-12 col-lg-10">
            {/* barra superior: selector grid/list */}
            <div className="d-flex align-items-center justify-content-between mt-3">
              <div className="text-muted small">
                {t("filters.results", { defaultValue: "Resultados" })}:{" "}
                <strong>{animals.length}</strong>
              </div>

              <ButtonGroup aria-label="view" className="view-toggle">
                <ToggleButton
                  id="view-grid"
                  type="radio"
                  name="view"
                  variant={
                    effectiveView === "grid" ? "primary" : "outline-primary"
                  }
                  value="grid"
                  checked={effectiveView === "grid"}
                  onChange={(e) => setView(e.currentTarget.value)}
                  className="d-inline-flex align-items-center justify-content-center p-0"
                  style={{ width: 40, height: 40, borderRadius: 8 }}
                >
                  <BsGrid3X3GapFill size={18} />
                </ToggleButton>

                {/* Oculto en móvil */}
                <ToggleButton
                  id="view-list"
                  type="radio"
                  name="view"
                  variant={
                    effectiveView === "list" ? "primary" : "outline-primary"
                  }
                  value="list"
                  checked={effectiveView === "list"}
                  onChange={(e) => setView(e.currentTarget.value)}
                  disabled={isMobile}
                  className="d-none d-md-inline-flex align-items-center justify-content-center p-0"
                  style={{ width: 40, height: 40, borderRadius: 8 }}
                >
                  <BsListUl size={18} />
                </ToggleButton>
              </ButtonGroup>
            </div>

            {loading ? (
              <div className="d-flex justify-content-center align-items-center py-5">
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
            ) : (
              <div className="row g-3 mt-3">
                {animals.length === 0 ? (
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
            )}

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
        </div>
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
