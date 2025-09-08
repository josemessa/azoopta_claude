import React, { useEffect, useMemo, useState } from "react";
import {
  Card,
  Modal,
  Carousel,
  Pagination,
  Spinner,
  Form,
  Badge,
  ButtonGroup,
  ToggleButton,
  Row,
  Col,
  InputGroup,
} from "react-bootstrap";
import { FaHeart, FaRegHeart } from "react-icons/fa";

import { useTranslation } from "react-i18next";
import { Link, useParams, useLocation } from "react-router-dom";
import { BsGrid3X3GapFill, BsListUl } from "react-icons/bs";
import notfound from "../../src/assets/notfound.png";
import { useAuthFetchJSON } from "../../src/customHooks/useAuthFetchJSON";
import { useToast } from "../../src/customHooks/useToast";
import { useSelector } from "react-redux";
// ...

const API = import.meta.env.VITE_API_URL;
/* ------------------------------- helpers http ------------------------------- */
const unwrap = (r) => (r && typeof r === "object" && "data" in r ? r.data : r);
/* --------------------------------- domain ---------------------------------- */
const getId = (a) => String(a?._id ?? a?.id ?? "");
const absImageUrl = (img) =>
  !img
    ? null
    : /^https?:\/\//i.test(img)
    ? img
    : `${API}/uploads/animals/${img}`;
const firstImageOrPlaceholder = (images) =>
  Array.isArray(images) && images.length
    ? absImageUrl(images[0])
    : "https://via.placeholder.com/600x400?text=A+Z+O+O+P+T+A";
const labelFrom = (obj, lang = "es") => {
  if (!obj) return "-";
  if (typeof obj === "string") return obj;
  if (lang?.startsWith("en")) return obj.name_en || obj.name_es || "-";
  return obj.name_es || obj.name_en || "-";
};
/* ---------------------------------- status --------------------------------- */
const STATUS = Object.freeze({
  DRAFT: 0,
  AVAILABLE: 1,
  RESERVED: 2,
  ADOPTED: 3,
  MEDICAL: 4,
});
const statusBadge = (s) => {
  switch (Number(s)) {
    case STATUS.AVAILABLE:
      return { bs: "success" };
    case STATUS.RESERVED:
      return { bs: "warning" };
    case STATUS.ADOPTED:
      return { bs: "primary" };
    case STATUS.MEDICAL:
      return { bs: "danger" };
    default:
      return { bs: "secondary" };
  }
};
/* ---------------------------------- sorters -------------------------------- */
const SORTS = {
  NAME_ASC: "NAME_ASC",
  NAME_DESC: "NAME_DESC",
  AGE_ASC: "AGE_ASC",
  AGE_DESC: "AGE_DESC",
  NEWEST: "NEWEST",
  OLDEST: "OLDEST",
};
/* ------------------------------- componente -------------------------------- */
const ShelterPage = ({ shelterId: shelterIdProp }) => {
  const showToast = useToast();
  const fetchJSON = useAuthFetchJSON(showToast);
  const { t, i18n } = useTranslation();
  const lang = i18n.language || "es";
  const params = useParams();
  const location = useLocation();
  const { userData } = useSelector((state) => state.auth || {});
  const isEntity = userData?.role !== "entity";

  // Determinar shelterId (prop > state > params > query)
  const qParams = new URLSearchParams(location.search);
  const shelterSlug =
    shelterIdProp ||
    location.state?.shelter_slug ||
    params.shelter_slug ||
    qParams.get("shelter_slug") ||
    "";
  // Datos
  const [animals, setAnimals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [shelter, setShelter] = useState(null);
  const [loadingShelter, setLoadingShelter] = useState(true);
  // UI
  const [view, setView] = useState("grid");
  const [showModal, setShowModal] = useState(false);
  const [selectedPet, setSelectedPet] = useState(null);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  // Filtros
  const [text, setText] = useState("");
  const [status, setStatus] = useState("");
  const [speciesId, setSpeciesId] = useState("");
  const [breedId, setBreedId] = useState("");
  const [sizeId, setSizeId] = useState("");
  const [ageMin, setAgeMin] = useState("");
  const [ageMax, setAgeMax] = useState("");
  const [sortBy, setSortBy] = useState(SORTS.NEWEST);
  // Paginación
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(18);
  const [total, setTotal] = useState(0);
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const token = localStorage.getItem("token") || "";
  const isAuthenticated = !!token;

  // Favoritos
  const [favoritePets, setFavoritePets] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("favoritePets") || "[]");
    } catch (_) {
      return [];
    }
  });
  const isFavorite = (id) => favoritePets.includes(id);

  useEffect(() => {
    localStorage.setItem("favoritePets", JSON.stringify(favoritePets));
  }, [favoritePets]);

  useEffect(() => {
    if (!isAuthenticated) return;
    (async () => {
      try {
        const data = await fetchJSON(`${API}/favorites`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const ids = (data?.data || []).map(String);
        setFavoritePets(ids);
      } catch (e) {
        console.error("Error cargando favoritos:", e);
      }
    })();
  }, [isAuthenticated, token]);

  const toggleFavorite = async (petId) => {
    if (!isAuthenticated) return;
    try {
      const resp = await fetch(`${API}/favorites/${petId}/toggle`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!resp.ok) throw new Error(await resp.text());
      setFavoritePets((prev) =>
        prev.includes(petId)
          ? prev.filter((x) => x !== petId)
          : [...prev, petId]
      );
    } catch (err) {
      console.error("Error toggle fav:", err);
    }
  };
  /* -------------------- Cargar datos del refugio -------------------- */
  useEffect(() => {
    let cancel = false;
    (async () => {
      if (!shelterSlug) {
        setLoadingShelter(false);
        return;
      }
      try {
        setLoadingShelter(true);
        const res = await fetchJSON(`${API}/entity/slug/${shelterSlug}`);
        if (!cancel) setShelter(res);
      } catch (e) {
        console.error(e);
        if (!cancel) setShelter(null);
      } finally {
        if (!cancel) setLoadingShelter(false);
      }
    })();
    return () => {
      cancel = true;
    };
  }, [shelterSlug]);
  /* -------------------- Cargar animales -------------------- */
  useEffect(() => {
    let cancel = false;
    (async () => {
      if (!shelterSlug) {
        setErr("Falta shelter_slug");
        setAnimals([]);
        setLoading(false);
        return;
      }
      try {
        setLoading(true);
        setErr("");
        const qs = new URLSearchParams();
        qs.set("shelter_slug", shelterSlug);
        if (text.trim()) qs.set("q", text.trim());
        if (status !== "") qs.set("status", String(status));
        if (speciesId) qs.set("species_id", speciesId);
        if (breedId) qs.set("breed_id", breedId);
        if (sizeId) qs.set("size_id", sizeId);
        if (ageMin !== "") qs.set("min_age", String(ageMin));
        if (ageMax !== "") qs.set("max_age", String(ageMax));
        qs.set("page", String(page));
        qs.set("limit", String(pageSize));
        const r = await fetchJSON(`${API}/animals?${qs.toString()}`);
        const items = Array.isArray(r?.data)
          ? r.data
          : Array.isArray(r)
          ? r
          : [];
        const pag = r?.pagination || {};
        if (!cancel) {
          setAnimals(items);
          setTotal(Number(pag?.total ?? items.length));
        }
      } catch (e) {
        console.error(e);
        if (!cancel)
          setErr(
            t("animals.loadError") || "No se pudieron cargar los animales."
          );
      } finally {
        if (!cancel) setLoading(false);
      }
    })();
    return () => {
      cancel = true;
    };
  }, [
    shelterSlug,
    text,
    status,
    speciesId,
    breedId,
    sizeId,
    ageMin,
    ageMax,
    page,
    pageSize,
    t,
  ]);
  // Reset página cuando cambian filtros
  useEffect(() => {
    setPage(1);
  }, [text, status, speciesId, breedId, sizeId, ageMin, ageMax, pageSize]);
  // Ordenación
  const sorted = useMemo(() => {
    const list = animals.slice();
    switch (sortBy) {
      case SORTS.NAME_ASC:
        return list.sort((a, b) =>
          String(a.name || "").localeCompare(String(b.name || ""))
        );
      case SORTS.NAME_DESC:
        return list.sort((a, b) =>
          String(b.name || "").localeCompare(String(a.name || ""))
        );
      case SORTS.AGE_ASC:
        return list.sort((a, b) => (a.age ?? Infinity) - (b.age ?? Infinity));
      case SORTS.AGE_DESC:
        return list.sort((a, b) => (b.age ?? -Infinity) - (a.age ?? -Infinity));
      case SORTS.OLDEST:
        return list.sort(
          (a, b) => new Date(a.createdAt) - new Date(b.createdAt)
        );
      default:
        return list.sort(
          (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
        );
    }
  }, [animals, sortBy]);
  // Opciones filtros
  const speciesOptions = useMemo(() => {
    const map = new Map();
    sorted.forEach((a) => {
      const sid = a?.species_id?._id || a?.species_id || "";
      if (!sid) return;
      map.set(String(sid), {
        value: String(sid),
        label: labelFrom(a.species_id, lang),
      });
    });
    return Array.from(map.values()).sort((x, y) =>
      x.label.localeCompare(y.label)
    );
  }, [sorted, lang]);
  const breedOptions = useMemo(() => {
    const map = new Map();
    sorted.forEach((a) => {
      const bid = a?.breed_id?._id || a?.breed_id || "";
      if (!bid) return;
      map.set(String(bid), {
        value: String(bid),
        label: labelFrom(a.breed_id, lang),
      });
    });
    return Array.from(map.values()).sort((x, y) =>
      x.label.localeCompare(y.label)
    );
  }, [sorted, lang]);
  const sizeOptions = useMemo(() => {
    const map = new Map();
    sorted.forEach((a) => {
      const zid = a?.size_id?._id || a?.size_id || "";
      if (!zid) return;
      map.set(String(zid), {
        value: String(zid),
        label: labelFrom(a.size_id, lang),
      });
    });
    return Array.from(map.values()).sort((x, y) =>
      x.label.localeCompare(y.label)
    );
  }, [sorted, lang]);
  /* -------------------- Render -------------------- */
  return (
    <div className="mt-4">
      {loadingShelter ? (
        <div className="mb-4 text-center text-muted">
          {t("shelter.loading", "Cargando datos del refugio...")}
        </div>
      ) : !shelter ? (
        <div className="d-flex justify-content-center align-items-center mb-4">
          <Card
            className="text-center shadow-sm border-0 p-4"
            style={{ maxWidth: "500px" }}
          >
            <Card.Body>
              <div className="mb-3">
                <i
                  className="fa fa-exclamation-circle text-warning"
                  style={{ fontSize: "3rem" }}
                ></i>
              </div>
              <Card.Title className="mb-2">
                {t("shelter.notFound", "Refugio no encontrado")}
              </Card.Title>
              <Card.Text className="text-muted">
                {t(
                  "shelter.notFoundDesc",
                  "Lo sentimos, no encontramos información de este refugio. Puede que el enlace esté roto o que el refugio no exista."
                )}
              </Card.Text>
              <Link to="/" className="btn btn-primary">
                {t("shelter.goHome", "Volver al inicio")}
              </Link>
            </Card.Body>
          </Card>
        </div>
      ) : (
        /* 🔹 Hay refugio: mostramos todo */
        <div>
          {/* Info Refugio */}
          <div className="shelter-card border rounded bg-light shadow-sm p-4 mb-4">
            {shelter?.logo && (
              <div className="shelter-logo">
                <img
                  src={`${API}${shelter.logo}`}
                  alt={shelter?.name || "Shelter logo"}
                  className="shelter-img"
                />
              </div>
            )}
            <div className="shelter-info">
              {shelter?.name && (
                <h2 className="text-start shelter-name">{shelter.name}</h2>
              )}
              {shelter?.full_address && (
                <p className="text-start mb-1">
                  <i className="fa fa-map me-2"></i> {shelter.full_address}
                </p>
              )}
              {shelter?.phone && (
                <p className="text-start mb-1">
                  <i className="fa fa-phone me-2"></i> {shelter.phone}
                </p>
              )}
              {shelter?.email && (
                <p className="text-start mb-2">
                  <i className="fa fa-envelope me-2"></i> {shelter.email}
                </p>
              )}
              {shelter?.description && (
                <blockquote className="shelter-description">
                  “{shelter.description}”
                </blockquote>
              )}
            </div>
          </div>
          {/* 🔹 Barra de filtros */}
          <div className="p-3 border rounded-3 bg-primary mb-3">
            <Row className="g-2">
              <Col md={4}>
                <InputGroup>
                  <InputGroup.Text>🔎</InputGroup.Text>
                  <Form.Control
                    placeholder={
                      t("filters.typeto") ||
                      "Buscar por nombre, descripción, raza..."
                    }
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                  />
                </InputGroup>
              </Col>
              <Col md={2}>
                <Form.Select
                  value={speciesId}
                  onChange={(e) => setSpeciesId(e.target.value)}
                >
                  <option value="">{t("filters.species") || "Especie"}</option>
                  {speciesOptions.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </Form.Select>
              </Col>
              <Col md={2}>
                <Form.Select
                  value={breedId}
                  onChange={(e) => setBreedId(e.target.value)}
                >
                  <option value="">{t("filters.breed") || "Raza"}</option>
                  {breedOptions.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </Form.Select>
              </Col>
              <Col md={2}>
                <Form.Select
                  value={sizeId}
                  onChange={(e) => setSizeId(e.target.value)}
                >
                  <option value="">{t("filters.size") || "Tamaño"}</option>
                  {sizeOptions.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </Form.Select>
              </Col>
              <Col md={2}>
                <Form.Select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                >
                  <option value={SORTS.NEWEST}>
                    {t("filters.sort.newest") || "Más nuevos"}
                  </option>
                  <option value={SORTS.OLDEST}>
                    {t("filters.sort.oldest") || "Más antiguos"}
                  </option>
                  <option value={SORTS.NAME_ASC}>
                    {t("filters.sort.name_asc") || "Nombre A–Z"}
                  </option>
                  <option value={SORTS.NAME_DESC}>
                    {t("filters.sort.name_desc") || "Nombre Z–A"}
                  </option>
                  <option value={SORTS.AGE_ASC}>
                    {t("filters.sort.age_asc") || "Edad ↑"}
                  </option>
                  <option value={SORTS.AGE_DESC}>
                    {t("filters.sort.age_desc") || "Edad ↓"}
                  </option>
                </Form.Select>
              </Col>
              <Col md={3}>
                <InputGroup>
                  <Form.Control
                    type="number"
                    placeholder={t("filters.minAge") || "Edad min"}
                    value={ageMin}
                    onChange={(e) => setAgeMin(e.target.value)}
                    min={0}
                  />
                  <Form.Control
                    type="number"
                    placeholder={t("filters.maxAge") || "Edad max"}
                    value={ageMax}
                    onChange={(e) => setAgeMax(e.target.value)}
                    min={0}
                  />
                </InputGroup>
              </Col>
              <Col md="auto" className="ms-auto">
                <Form.Select
                  value={pageSize}
                  onChange={(e) => setPageSize(Number(e.target.value))}
                >
                  {[6, 12, 18, 24, 36].map((n) => (
                    <option key={n} value={n}>
                      {`${n} ${t("filters.perPage", {
                        defaultValue: "por página",
                      })}`}
                    </option>
                  ))}
                </Form.Select>
              </Col>
            </Row>
          </div>
          <div className="d-flex align-items-center justify-content-between mb-3">
            <div className="text-muted small">
              {t("filters.results", { defaultValue: "Resultados" })}:{" "}
              <strong>{sorted.length}</strong>
            </div>
            <ButtonGroup aria-label="view">
              <ToggleButton
                id="view-grid"
                type="radio"
                name="view"
                value="grid"
                checked={view === "grid"}
                onChange={(e) => setView(e.currentTarget.value)}
                className="d-inline-flex align-items-center justify-content-center p-0"
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: "8px 0 0 8px",
                  backgroundColor: view === "grid" ? "#2c1c75" : "#fff",
                  border: view === "grid" ? "1px solid #fff" : "1px solid #ccc",
                  color: view === "grid" ? "#fff" : "#333",
                }}
              >
                <BsGrid3X3GapFill size={18} />
              </ToggleButton>
              <ToggleButton
                id="view-list"
                type="radio"
                name="view"
                value="list"
                checked={view === "list"}
                onChange={(e) => setView(e.currentTarget.value)}
                className="d-none d-md-flex d-inline-flex align-items-center justify-content-center p-0"
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: "0 8px 8px 0",
                  backgroundColor: view === "list" ? "#2c1c75" : "#fff",
                  border: view === "list" ? "1px solid #fff" : "1px solid #ccc",
                  color: view === "list" ? "#fff" : "#333",
                }}
              >
                <BsListUl size={18} />
              </ToggleButton>
            </ButtonGroup>
          </div>

          {/* 🔹 Contenido */}
          {loading ? (
            <div className="d-flex justify-content-center py-5">
              <Spinner animation="border" role="status" variant="primary" />
            </div>
          ) : err ? (
            <div className="alert alert-danger">{err}</div>
          ) : sorted.length === 0 ? (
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
                {t("filters.setFiltersAdmin") ||
                  "Prueba a quitar algunos filtros o buscar por otra especie/raza"}
              </p>
            </div>
          ) : (
            <div className={view === "list" ? "list-group" : "row"}>
              {sorted.map((animal) => {
                const id = getId(animal);
                const firstImg = firstImageOrPlaceholder(animal.images);
                return view === "list" ? (
                  <div key={id} className="mb-3">
                    <div
                      className="d-flex shadow-sm rounded-3 overflow-hidden bg-white border"
                      style={{ cursor: "pointer" }}
                      onClick={() => {
                        setSelectedPet(animal);
                        setCurrentImageIndex(0);
                        setShowModal(true);
                      }}
                    >
                      {/* Imagen sin padding */}
                      <div
                        style={{ width: 220, minWidth: 220, height: 160 }}
                        onClick={(e) => e.stopPropagation()} // 🔹 Evita click desde imagen
                      >
                        <img
                          src={firstImg}
                          alt={animal.name}
                          style={{
                            width: "100%",
                            height: "100%",
                            objectFit: "cover",
                            display: "block",
                          }}
                        />
                      </div>

                      {/* Contenido principal */}
                      <div className="flex-grow-1 p-3">
                        {/* Nombre y estado */}
                        <div className="d-flex align-items-center gap-2 mb-2">
                          <h3 className="mb-0 fw-bold text-dark">
                            {animal.name}
                          </h3>
                          {/* <Badge bg={statusBadge(animal.status).bs}>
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
                          </Badge> */}
                        </div>

                        {/* Raza y tamaño */}
                        <div className="small text-muted mb-1">
                          <strong>{t("filters.breed")}:</strong>{" "}
                          {labelFrom(animal.breed_id, lang)} &nbsp;·&nbsp;
                          <strong>{t("filters.size")}:</strong>{" "}
                          {labelFrom(animal.size_id, lang)}
                        </div>

                        {/* Descripción corta */}
                        {animal.description && (
                          <p
                            className="small text-secondary mb-0"
                            style={{
                              display: "-webkit-box",
                              WebkitLineClamp: 2,
                              WebkitBoxOrient: "vertical",
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                            }}
                          >
                            {animal.description}
                          </p>
                        )}
                      </div>

                      {/* Botones a la derecha */}
                      <div
                        className="d-flex flex-column justify-content-center p-3 gap-2"
                        onClick={(e) => e.stopPropagation()} // 🔹 Evita click desde botones
                      >
                        {isAuthenticated && isEntity && (
                          <button
                            type="button"
                            className={`btn btn-sm d-flex align-items-center justify-content-center ${
                              isFavorite(id)
                                ? "btn-outline-danger"
                                : "btn-outline-primary"
                            }`}
                            onClick={() => toggleFavorite(id)}
                          >
                            {isFavorite(id) ? (
                              <>
                                <FaHeart
                                  size={16}
                                  className="me-2 text-danger"
                                />
                                {t("favorites.remove", "Eliminar de favoritos")}
                              </>
                            ) : (
                              <>
                                <FaRegHeart size={16} className="me-2" />
                                {t("favorites.add", "Añadir a favoritos")}
                              </>
                            )}
                          </button>
                        )}

                        <Link
                          to={`/pet/${id}`}
                          state={{ pet: animal }}
                          className="btn btn-warning btn-sm"
                        >
                          {t("filters.viewMore")} {animal.name}
                        </Link>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div key={id} className="col-6 col-md-4 col-lg-3 mb-4">
                    <Card className="h-100 shadow-sm p-0 border-0">
                      {/* Imagen + degradado + nombre */}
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
                          src={firstImg}
                          style={{ height: 200, objectFit: "cover" }}
                        />

                        {/* Degradado inferior */}
                        <div
                          className="position-absolute bottom-0 start-0 w-100"
                          style={{
                            background:
                              "linear-gradient(to top, rgba(0,0,0,0.8) 0%, rgba(0,0,0,0.4) 50%, transparent 100%)",
                            height: 50,
                          }}
                        />

                        {/* Nombre abajo-izquierda */}
                        <div
                          className="position-absolute bottom-0 start-0 px-2 pb-1"
                          style={{
                            color: "#fff",
                            fontWeight: 600,
                            fontSize: "1.25rem",
                            textShadow: "0 2px 4px rgba(0,0,0,0.6)",
                          }}
                        >
                          {animal.name}
                        </div>

                        {/* Corazón arriba-dcha en GRID */}
                        {isAuthenticated && isEntity && (
                          <button
                            type="button"
                            className="position-absolute top-0 end-0 m-2 d-inline-flex align-items-center justify-content-center border-0 bg-white shadow-sm rounded-circle"
                            style={{
                              width: 36,
                              height: 36,
                              lineHeight: 1,
                              zIndex: 10,
                            }}
                            onMouseDown={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                            }}
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              toggleFavorite(id);
                            }}
                            aria-label={
                              isFavorite(id)
                                ? "Quitar de favoritos"
                                : "Añadir a favoritos"
                            }
                            title={
                              isFavorite(id)
                                ? t("filters.removefromfav")
                                : t("filters.addto")
                            }
                          >
                            {isFavorite(id) ? (
                              <FaHeart
                                size={18}
                                style={{
                                  color: "#dc3545",
                                  fill: "#dc3545",
                                  flexShrink: 0,
                                }}
                              />
                            ) : (
                              <FaRegHeart
                                size={18}
                                style={{
                                  color: "#212529",
                                  fill: "#212529",
                                  flexShrink: 0,
                                }}
                              />
                            )}
                          </button>
                        )}
                      </div>

                      {/* Info: SOLO raza y tamaño */}
                      <Card.Body className="p-2 d-flex flex-column">
                        <div className="d-flex align-items-center justify-content-between mb-1">
                          {/* <Badge
                            bg={statusBadge(animal.status).bs}
                            className="ms-auto"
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
                          </Badge> */}
                        </div>

                        <Card.Text className="mb-2 small flex-grow-1">
                          <strong>{t("filters.breed")}:</strong>{" "}
                          {labelFrom(animal.breed_id, lang)}
                          <br />
                          <strong>{t("filters.size")}:</strong>{" "}
                          {labelFrom(animal.size_id, lang)}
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
              })}
            </div>
          )}
          {/* Paginación */}
          {total > 0 && totalPages > 1 && (
            <Pagination className="justify-content-center mt-4">
              {[...Array(totalPages)].map((_, idx) => {
                const n = idx + 1;
                return (
                  <Pagination.Item
                    key={n}
                    active={n === page}
                    onClick={() => setPage(n)}
                  >
                    {n}
                  </Pagination.Item>
                );
              })}
            </Pagination>
          )}
          {/* Modal imágenes */}
          <Modal
            show={showModal}
            onHide={() => setShowModal(false)}
            centered
            size="lg"
          >
            <Modal.Header closeButton>
              <Modal.Title>{selectedPet?.name}</Modal.Title>
            </Modal.Header>
            <Modal.Body className="p-0">
              <Carousel
                interval={3000}
                indicators
                defaultActiveIndex={currentImageIndex}
                variant="dark"
              >
                {(selectedPet?.images && selectedPet.images.length
                  ? selectedPet.images
                  : [null]
                ).map((img, idx) => {
                  const url = img
                    ? absImageUrl(img)
                    : "https://via.placeholder.com/1200x800?text=A+Z+O+O+P+T+A";
                  return (
                    <Carousel.Item key={idx}>
                      <img
                        src={url}
                        className="d-block w-100"
                        style={{ height: "60vh", objectFit: "cover" }}
                        alt={`Imagen ${idx + 1}`}
                      />
                    </Carousel.Item>
                  );
                })}
              </Carousel>
            </Modal.Body>
          </Modal>
        </div>
      )}
    </div>
  );
};
export default ShelterPage;
