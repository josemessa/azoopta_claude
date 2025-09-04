import React, { useEffect, useMemo, useState } from "react";
import {
  Card,
  Button,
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

const API = "http://localhost:3001";

/* ------------------------------- helpers http ------------------------------- */
const fetchJSON = async (url, opts = {}) => {
  const res = await fetch(url, {
    ...opts,
    headers: {
      Authorization: `Bearer ${localStorage.getItem("token") || ""}`,
      ...(opts.headers || {}),
      ...(opts.method && opts.method !== "GET" && opts.body
        ? { "Content-Type": "application/json" }
        : {}),
    },
  });
  if (!res.ok) throw new Error((await res.text()) || `HTTP ${res.status}`);
  return res.json();
};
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
const STATUS_TKEY = {
  [STATUS.DRAFT]: "animals.status.draft",
  [STATUS.AVAILABLE]: "animals.status.available",
  [STATUS.RESERVED]: "animals.status.reserved",
  [STATUS.ADOPTED]: "animals.status.adopted",
  [STATUS.MEDICAL]: "animals.status.medical",
};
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
  NEWEST: "NEWEST", // usa createdAt desc (el backend ya lo hace)
  OLDEST: "OLDEST",
};

/* ------------------------------- componente -------------------------------- */
const ShelterPage = ({ shelterId: shelterIdProp }) => {
  const { t, i18n } = useTranslation();
  const lang = i18n.language || "es";
  const params = useParams();
  const location = useLocation();

  // Determinar shelterId (prop > state > params > query)
  const qParams = new URLSearchParams(location.search);
  const shelterId =
    shelterIdProp ||
    location.state?.shelter_id ||
    params.shelter_id ||
    qParams.get("shelter_id") ||
    ""; // <- si falta, mostrará aviso

  // Datos
  const [animals, setAnimals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  // UI
  const [view, setView] = useState("grid"); // grid | list
  const [showModal, setShowModal] = useState(false);
  const [selectedPet, setSelectedPet] = useState(null);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  // Filtros
  const [text, setText] = useState("");
  const [status, setStatus] = useState(""); // '' = all
  const [speciesId, setSpeciesId] = useState("");
  const [breedId, setBreedId] = useState("");
  const [sizeId, setSizeId] = useState("");
  const [ageMin, setAgeMin] = useState("");
  const [ageMax, setAgeMax] = useState("");
  const [sortBy, setSortBy] = useState(SORTS.NEWEST);

  // Paginación (servidor)
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(18);
  const [total, setTotal] = useState(0);
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  // Carga desde API con filtros en querystring
  useEffect(() => {
    let cancel = false;
    (async () => {
      if (!shelterId) {
        setErr("Falta shelter_id");
        setAnimals([]);
        setLoading(false);
        return;
      }
      try {
        setLoading(true);
        setErr("");

        const qs = new URLSearchParams();
        qs.set("shelter_id", shelterId);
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
        const data = unwrap(r) ?? r?.data; // tu controlador devuelve {data, pagination}
        const items = Array.isArray(r?.data) ? r.data : Array.isArray(data) ? data : [];
        const pag = r?.pagination || {};
        if (!cancel) {
          setAnimals(items);
          setTotal(Number(pag?.total ?? items.length));
        }
      } catch (e) {
        console.error(e);
        if (!cancel)
          setErr(t("animals.loadError") || "No se pudieron cargar los animales.");
      } finally {
        if (!cancel) setLoading(false);
      }
    })();
    return () => {
      cancel = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shelterId, text, status, speciesId, breedId, sizeId, ageMin, ageMax, page, pageSize]);

  // Reordenación local (el backend ya ordena por createdAt desc por defecto)
  const sorted = useMemo(() => {
    const list = animals.slice();
    switch (sortBy) {
      case SORTS.NAME_ASC:
        list.sort((a, b) => String(a.name || "").localeCompare(String(b.name || "")));
        break;
      case SORTS.NAME_DESC:
        list.sort((a, b) => String(b.name || "").localeCompare(String(a.name || "")));
        break;
      case SORTS.AGE_ASC:
        list.sort((a, b) => (a.age ?? Infinity) - (b.age ?? Infinity));
        break;
      case SORTS.AGE_DESC:
        list.sort((a, b) => (b.age ?? -Infinity) - (a.age ?? -Infinity));
        break;
      case SORTS.OLDEST:
        list.sort((a, b) => {
          const da = a.createdAt ? new Date(a.createdAt).getTime() : 0;
          const db = b.createdAt ? new Date(b.createdAt).getTime() : 0;
          return da - db;
        });
        break;
      case SORTS.NEWEST:
      default:
        list.sort((a, b) => {
          const da = a.createdAt ? new Date(a.createdAt).getTime() : 0;
          const db = b.createdAt ? new Date(b.createdAt).getTime() : 0;
          return db - da;
        });
        break;
    }
    return list;
  }, [animals, sortBy]);

  // Opciones (a partir del lote actual; si quieres globales, añade endpoints /species, /breeds, /sizes)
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
    return Array.from(map.values()).sort((x, y) => x.label.localeCompare(y.label));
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
    return Array.from(map.values()).sort((x, y) => x.label.localeCompare(y.label));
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
    return Array.from(map.values()).sort((x, y) => x.label.localeCompare(y.label));
  }, [sorted, lang]);

  // Contadores por estado (del lote actual)
  const statusCounts = useMemo(() => {
    const counts = {
      all: total,
      [STATUS.AVAILABLE]: 0,
      [STATUS.RESERVED]: 0,
      [STATUS.ADOPTED]: 0,
      [STATUS.MEDICAL]: 0,
      [STATUS.DRAFT]: 0,
    };
    animals.forEach((a) => {
      const s = typeof a.status === "number" ? a.status : STATUS.DRAFT;
      counts[s] = (counts[s] || 0) + 1;
    });
    return counts;
  }, [animals, total]);

  // Reset paginación cuando cambian filtros que afectan al backend
  useEffect(() => {
    setPage(1);
  }, [text, status, speciesId, breedId, sizeId, ageMin, ageMax, pageSize, shelterId]);

  // Pills de estado
  const statusPills = [
    {
      key: "",
      label: t("common.all") || "Todos",
      count: statusCounts.all,
    },
    {
      key: STATUS.AVAILABLE,
      label: t(STATUS_TKEY[STATUS.AVAILABLE], "Disponible"),
      count: statusCounts[STATUS.AVAILABLE] || 0,
    },
    {
      key: STATUS.RESERVED,
      label: t(STATUS_TKEY[STATUS.RESERVED], "En proceso"),
      count: statusCounts[STATUS.RESERVED] || 0,
    },
    {
      key: STATUS.ADOPTED,
      label: t(STATUS_TKEY[STATUS.ADOPTED], "Adoptado"),
      count: statusCounts[STATUS.ADOPTED] || 0,
    },
    {
      key: STATUS.MEDICAL,
      label: t(STATUS_TKEY[STATUS.MEDICAL], "Médico"),
      count: statusCounts[STATUS.MEDICAL] || 0,
    },
  ];

  return (
    <div className="container mt-4">
      <div className="d-flex align-items-center justify-content-between mb-3">
        <h3 className="mb-0">
          {t("animals.shelter.title", "Animales del refugio")}
        </h3>
        <ButtonGroup aria-label="view">
          <ToggleButton
            id="view-grid"
            type="radio"
            variant={view === "grid" ? "primary" : "outline-primary"}
            value="grid"
            checked={view === "grid"}
            onChange={() => setView("grid")}
          >
            <BsGrid3X3GapFill />
          </ToggleButton>
          <ToggleButton
            id="view-list"
            type="radio"
            variant={view === "list" ? "primary" : "outline-primary"}
            value="list"
            checked={view === "list"}
            onChange={() => setView("list")}
          >
            <BsListUl />
          </ToggleButton>
        </ButtonGroup>
      </div>

      {/* Filtros rápidos por estado */}
      <div className="mb-3 d-flex flex-wrap gap-2">
        {statusPills.map((p) => {
          const active = String(status) === String(p.key);
          const ui = p.key === "" ? { bs: "secondary" } : statusBadge(p.key);
          return (
            <Badge
              key={String(p.key)}
              bg={active ? ui.bs : "light"}
              text={active ? "light" : "dark"}
              style={{ cursor: "pointer" }}
              onClick={() => setStatus(String(p.key))}
              className="py-2 px-3"
              title={
                t("general.filterBy", { defaultValue: "Filtrar por" }) +
                " " +
                p.label
              }
            >
              {p.label} <span className="ms-2">{p.count}</span>
            </Badge>
          );
        })}
        {(status !== "" ||
          text ||
          speciesId ||
          breedId ||
          sizeId ||
          ageMin !== "" ||
          ageMax !== "") && (
          <Button
            size="sm"
            variant="outline-secondary"
            className="ms-auto"
            onClick={() => {
              setText("");
              setStatus("");
              setSpeciesId("");
              setBreedId("");
              setSizeId("");
              setAgeMin("");
              setAgeMax("");
              setSortBy(SORTS.NEWEST);
              setPageSize(18);
            }}
          >
            {t("filters.clear") || "Limpiar filtros"}
          </Button>
        )}
      </div>

      {/* Barra de filtros */}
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
                  {t("filters.perPage", { defaultValue: "por página" })
                    ? `${n} ${t("filters.perPage", {
                        defaultValue: "por página",
                      })}`
                    : `${n} / pág.`}
                </option>
              ))}
            </Form.Select>
          </Col>
          <Col md="auto" className="d-flex align-items-center">
            <div className="text-white small">
              {t("filters.results", { defaultValue: "Resultados" })}:{" "}
              <strong>{total}</strong>
            </div>
          </Col>
        </Row>
      </div>

      {/* contenido */}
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
      ) : view === "list" ? (
        <div className="list-group">
          {sorted.map((animal) => {
            const id = getId(animal);
            const firstImg = firstImageOrPlaceholder(animal.images);
            return (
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
                      {labelFrom(animal.size_id, lang)} • {animal.age ?? "-"}{" "}
                      {t("pet.years") || "años"}
                    </div>
                  </Col>
                  <Col md="auto" className="d-flex gap-2">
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
            );
          })}
        </div>
      ) : (
        <div className="row">
          {sorted.map((animal) => {
            const id = getId(animal);
            const firstImg = firstImageOrPlaceholder(animal.images);
            return (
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

      {/* paginación (servidor) */}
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
  );
};

export default ShelterPage;
