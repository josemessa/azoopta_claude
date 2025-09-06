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
import { useTranslation } from "react-i18next";
import { Link, useParams, useLocation } from "react-router-dom";
import { BsGrid3X3GapFill, BsListUl } from "react-icons/bs";
import notfound from "../../src/assets/notfound.png";
import { useAuthFetchJSON } from "../../src/customHooks/useAuthFetchJSON";
import { useToast } from "../../src/customHooks/useToast";

const API = "http://localhost:3001";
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
    <div className="container mt-4">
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
                  <div key={id} className="list-group-item py-3">
                    <Row className="g-3 align-items-center">
                      <Col md="auto">
                        <img
                          src={firstImg}
                          alt={animal.name}
                          style={{
                            width: 120,
                            height: 80,
                            objectFit: "cover",
                            borderRadius: 8,
                            cursor: "pointer",
                          }}
                          onClick={() => {
                            setSelectedPet(animal);
                            setCurrentImageIndex(0);
                            setShowModal(true);
                          }}
                        />
                      </Col>
                      <Col>
                        <div className="d-flex align-items-center gap-2 flex-wrap">
                          <h5 className="mb-0">{animal.name}</h5>
                          <Badge bg={statusBadge(animal.status).bs}>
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
                          {labelFrom(animal.species_id, lang)} •{" "}
                          {labelFrom(animal.breed_id, lang)} •{" "}
                          {labelFrom(animal.size_id, lang)} •{" "}
                          {animal.age ?? "-"} {t("pet.years") || "años"}
                        </div>
                      </Col>
                      <Col md="auto">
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
                ) : (
                  <div key={id} className="col-6 col-md-4 col-lg-3 mb-4">
                    <div className="h-100 shadow-sm border rounded-3 overflow-hidden">
                      <Card.Img
                        variant="top"
                        src={firstImg}
                        style={{
                          height: 200,
                          objectFit: "cover",
                          cursor: "pointer",
                        }}
                        onClick={() => {
                          setSelectedPet(animal);
                          setCurrentImageIndex(0);
                          setShowModal(true);
                        }}
                      />
                      <Card.Body>
                        <div className="d-flex align-items-center justify-content-between">
                          <Card.Title className="fs-6 mb-1">
                            {animal.name}
                          </Card.Title>
                          <Badge bg={statusBadge(animal.status).bs}>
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
                        <Card.Text className="mb-2 small text-muted">
                          {labelFrom(animal.species_id, lang)} ·{" "}
                          {labelFrom(animal.breed_id, lang)} ·{" "}
                          {labelFrom(animal.size_id, lang)}
                          <br />
                          {t("filters.age") || "Edad"}: {animal?.age ?? "-"}
                        </Card.Text>
                        <Link
                          to={`/pet/${id}`}
                          state={{ pet: animal }}
                          className="btn btn-warning w-100"
                        >
                          {t("filters.viewMore")} {animal.name}
                        </Link>
                      </Card.Body>
                    </div>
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