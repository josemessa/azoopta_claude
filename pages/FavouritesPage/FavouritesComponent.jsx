import React, { useState, useEffect, useMemo } from "react";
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
import { Link } from "react-router-dom";
import { FaHeart } from "react-icons/fa";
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

/* ------------------------------ domain helpers ------------------------------ */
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
      return { bs: "success", icon: "fa-check-circle" };
    case STATUS.RESERVED:
      return { bs: "warning", icon: "fa-clock" };
    case STATUS.ADOPTED:
      return { bs: "primary", icon: "fa-heart" };
    case STATUS.MEDICAL:
      return { bs: "danger", icon: "fa-medkit" };
    default:
      return { bs: "secondary", icon: "fa-file-alt" };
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

/* --------------------------------- component -------------------------------- */
const FavoritePets = () => {
  const { t, i18n } = useTranslation();
  const lang = i18n.language || "es";

  const [favoriteIds, setFavoriteIds] = useState([]);
  const [animals, setAnimals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  // UI state
  const [view, setView] = useState("grid"); // 'grid' | 'list'
  const [showModal, setShowModal] = useState(false);
  const [selectedPet, setSelectedPet] = useState(null);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  // confirm remove
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmBusy, setConfirmBusy] = useState(false);
  const [confirmErr, setConfirmErr] = useState("");
  const [target, setTarget] = useState(null);

  // filters
  const [text, setText] = useState("");
  const [status, setStatus] = useState(""); // '' = all
  const [speciesId, setSpeciesId] = useState("");
  const [breedId, setBreedId] = useState("");
  const [sizeId, setSizeId] = useState("");
  const [ageMin, setAgeMin] = useState("");
  const [ageMax, setAgeMax] = useState("");
  const [sortBy, setSortBy] = useState(SORTS.NEWEST);

  // pagination
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(18);

  /* ------------------------------- data loading ------------------------------ */
  useEffect(() => {
    let cancel = false;
    (async () => {
      try {
        setLoading(true);
        setErr("");

        // 1) Traer IDs favoritos del usuario
        const favRes = await fetchJSON(`${API}/favorites`);
        const ids = Array.from(
          new Set((Array.isArray(favRes?.data) ? favRes.data : []).map(String))
        );
        if (cancel) return;
        setFavoriteIds(ids);

        if (!ids.length) {
          setAnimals([]);
          return;
        }

        // 2) Forma antigua (segura): traer animales uno-a-uno
        const pets = await Promise.all(
          ids.map(async (id) => {
            try {
              const r = await fetchJSON(`${API}/animals/${id}`);
              const o = unwrap(r);
              if (!o?._id) o._id = id; // sanity
              return o;
            } catch {
              return null; // si alguno ya no existe, lo ignoramos
            }
          })
        );
        if (!cancel) setAnimals(pets.filter(Boolean));
      } catch (e) {
        console.error(e);
        if (!cancel)
          setErr(
            t("favorites.loadError") || "No se pudieron cargar tus favoritos."
          );
      } finally {
        if (!cancel) setLoading(false);
      }
    })();
    return () => {
      cancel = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [t]);

  /* -------------------------- remove favorite (confirm) -------------------------- */
  const askRemoveFavorite = (animal) => {
    setTarget(animal);
    setConfirmErr("");
    setConfirmOpen(true);
  };

  const confirmRemove = async () => {
    if (!target) return;
    const idStr = getId(target);
    try {
      setConfirmBusy(true);
      setConfirmErr("");
      await fetchJSON(`${API}/favorites/${idStr}`, { method: "DELETE" });
      setFavoriteIds((prev) => prev.filter((id) => id !== idStr));
      setAnimals((prev) => prev.filter((a) => getId(a) !== idStr));
      setConfirmOpen(false);
      setTarget(null);
    } catch (e) {
      console.error("Error removing favorite:", e);
      setConfirmErr(
        t("favorites.removeError") || "No se pudo eliminar de favoritos."
      );
    } finally {
      setConfirmBusy(false);
    }
  };

  /* ----------------------------- options for UI ----------------------------- */
  const speciesOptions = useMemo(() => {
    const map = new Map();
    animals.forEach((a) => {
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
  }, [animals, lang]);

  const breedOptions = useMemo(() => {
    const map = new Map();
    animals.forEach((a) => {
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
  }, [animals, lang]);

  const sizeOptions = useMemo(() => {
    const map = new Map();
    animals.forEach((a) => {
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
  }, [animals, lang]);

  /* ------------------------------- status counts ---------------------------- */
  const statusCounts = useMemo(() => {
    let available = 0;
    let tempUnavailable = 0;
    let notAvailable = 0;

    animals.forEach((a) => {
      const s = Number(a?.status);
      if (s === STATUS.AVAILABLE) {
        available++;
      } else if (s === STATUS.RESERVED || s === STATUS.MEDICAL) {
        tempUnavailable++;
      } else {
        notAvailable++;
      }
    });

    return { available, tempUnavailable, notAvailable, all: animals.length };
  }, [animals]);

  const filtered = useMemo(() => {
    let list = animals.slice();

    if (text.trim()) {
      const rx = new RegExp(text.trim(), "i");
      list = list.filter(
        (a) =>
          rx.test(a?.name || "") ||
          rx.test(a?.description || "") ||
          rx.test(labelFrom(a?.breed_id, lang)) ||
          rx.test(labelFrom(a?.species_id, lang))
      );
    }

    if (status !== "") {
      if (status === "available") {
        list = list.filter((a) => Number(a?.status) === STATUS.AVAILABLE);
      } else if (status === "temp_unavailable") {
        list = list.filter(
          (a) =>
            Number(a?.status) === STATUS.RESERVED ||
            Number(a?.status) === STATUS.MEDICAL
        );
      } else if (status === "not_available") {
        list = list.filter(
          (a) =>
            ![STATUS.AVAILABLE, STATUS.RESERVED, STATUS.MEDICAL].includes(
              Number(a?.status)
            )
        );
      }
    }

    if (speciesId)
      list = list.filter(
        (a) => String(a?.species_id?._id || a?.species_id) === speciesId
      );
    if (breedId)
      list = list.filter(
        (a) => String(a?.breed_id?._id || a?.breed_id) === breedId
      );
    if (sizeId)
      list = list.filter(
        (a) => String(a?.size_id?._id || a?.size_id) === sizeId
      );

    const min = ageMin === "" ? null : Number(ageMin);
    const max = ageMax === "" ? null : Number(ageMax);
    if (min !== null || max !== null) {
      list = list.filter((a) => {
        const age = typeof a.age === "number" ? a.age : Number(a.age);
        if (!Number.isFinite(age)) return false;
        if (min !== null && age < min) return false;
        if (max !== null && age > max) return false;
        return true;
      });
    }

    list.sort((a, b) => {
      switch (sortBy) {
        case SORTS.NAME_ASC:
          return String(a.name || "").localeCompare(String(b.name || ""));
        case SORTS.NAME_DESC:
          return String(b.name || "").localeCompare(String(a.name || ""));
        case SORTS.AGE_ASC:
          return (a.age ?? Infinity) - (b.age ?? Infinity);
        case SORTS.AGE_DESC:
          return (b.age ?? -Infinity) - (a.age ?? -Infinity);
        case SORTS.OLDEST: {
          const da = a.createdAt ? new Date(a.createdAt).getTime() : 0;
          const db = b.createdAt ? new Date(b.createdAt).getTime() : 0;
          return da - db;
        }
        case SORTS.NEWEST:
        default: {
          const da = a.createdAt ? new Date(a.createdAt).getTime() : 0;
          const db = b.createdAt ? new Date(b.createdAt).getTime() : 0;
          return db - da;
        }
      }
    });

    return list;
  }, [
    animals,
    text,
    status,
    speciesId,
    breedId,
    sizeId,
    ageMin,
    ageMax,
    sortBy,
    lang,
  ]);

  /* -------------------------------- pagination ------------------------------ */
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const start = (currentPage - 1) * pageSize;
  const pageItems = filtered.slice(start, start + pageSize);

  useEffect(() => {
    setPage(1);
  }, [
    text,
    status,
    speciesId,
    breedId,
    sizeId,
    ageMin,
    ageMax,
    pageSize,
    sortBy,
  ]);

  /* --------------------------------- render --------------------------------- */
  const statusPills = [
    {
      key: "",
      label: t("common.allmyfav") || "Todos",
      count: statusCounts.all,
      bs: "secondary",
    },
    {
      key: "available",
      label: t("animals.status.available", "Disponible"),
      count: statusCounts.available,
      bs: "success",
    },
    {
      key: "temp_unavailable",
      label: t("animals.temp_unavailable", "Temporalmente no disponible"),
      count: statusCounts.tempUnavailable,
      bs: "warning",
    },
    {
      key: "not_available",
      label: t("animals.unavailable_cta", "No disponible"),
      count: statusCounts.notAvailable,
      bs: "danger",
    },
  ];

  return (
    <div className="container mt-4">
      <div className="d-flex align-items-center justify-content-between mb-3">
        <h3 className="mb-0">{t("favorites.title")}</h3>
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
              bg={active ? p.bs : "light"}
              text={active ? "light" : "dark"}
              style={{ cursor: "pointer" }}
              onClick={() => setStatus(p.key)}
              className="py-2 px-3"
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
          ageMin ||
          ageMax) && (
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

      {/* Barra de filtros detallados */}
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
              <strong>{filtered.length}</strong>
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
      ) : filtered.length === 0 ? (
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
              "Prueba a quitar algunos filtros o buscar por ubicación"}
          </p>
        </div>
      ) : view === "list" ? (
        <div className="list-group">
          {pageItems.map((animal) => {
            const id = getId(animal);
            const firstImg = firstImageOrPlaceholder(animal.images);
            const ui = statusBadge(animal.status);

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
                      {labelFrom(animal.species_id, lang)} •{" "}
                      {labelFrom(animal.breed_id, lang)} •{" "}
                      {labelFrom(animal.size_id, lang)} • {animal.age ?? "-"}{" "}
                      {t("pet.years") || "años"}
                    </div>
                  </Col>
                  <Col md="auto" className="d-flex gap-2">
                    <Button
                      variant="white"
                      className="border"
                      onClick={() => askRemoveFavorite(animal)}
                      title={t("favorites.remove")}
                    >
                      <FaHeart size={18} color="red" />
                    </Button>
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
          {pageItems.map((animal) => {
            const id = getId(animal);
            const firstImg = firstImageOrPlaceholder(animal.images);
            const ui = statusBadge(animal.status);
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
                    <Card.Text className="mb-2 small text-muted">
                      {labelFrom(animal.species_id, lang)} ·{" "}
                      {labelFrom(animal.breed_id, lang)} ·{" "}
                      {labelFrom(animal.size_id, lang)}
                      <br />
                      {t("filters.age") || "Edad"}: {animal?.age ?? "-"}
                    </Card.Text>
                    <div className="d-flex gap-2 mt-2">
                      <Button
                        variant="white"
                        onClick={() => askRemoveFavorite(animal)}
                        title={t("favorites.remove")}
                        className="border"
                      >
                        <FaHeart size={18} color="red" />
                      </Button>
                      <Link
                        to={`/pet/${id}`}
                        state={{ pet: animal }}
                        className="btn btn-warning w-100"
                      >
                        {t("filters.viewMore")} {animal.name}
                      </Link>
                    </div>
                  </Card.Body>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* paginación */}
      {filtered.length > 0 && totalPages > 1 && (
        <Pagination className="justify-content-center mt-4">
          {[...Array(totalPages)].map((_, idx) => {
            const n = idx + 1;
            return (
              <Pagination.Item
                key={n}
                active={n === currentPage}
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

      {/* Modal confirmación quitar favorito */}
      <Modal
        show={confirmOpen}
        onHide={() => {
          if (confirmBusy) return;
          setConfirmOpen(false);
          setTarget(null);
          setConfirmErr("");
        }}
        centered
      >
        <Modal.Header closeButton>
          <Modal.Title>
            {t("favorites.confirmRemoveTitle") || "Quitar de favoritos"}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <div className="d-flex align-items-center gap-3">
            <img
              src={firstImageOrPlaceholder(target?.images)}
              alt={target?.name || "pet"}
              style={{
                width: 96,
                height: 64,
                objectFit: "cover",
                borderRadius: 8,
              }}
            />
            <div>
              <p className="mb-1">
                {t("favorites.confirmRemoveText", {
                  defaultValue:
                    "¿Seguro que quieres quitar «{{name}}» de tus favoritos?",
                  name: target?.name || "",
                })}
              </p>
              <small className="text-muted">
                {labelFrom(target?.species_id, lang)} ·{" "}
                {labelFrom(target?.breed_id, lang)}
              </small>
            </div>
          </div>

          {confirmErr && (
            <div className="alert alert-danger mt-3 mb-0">{confirmErr}</div>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button
            variant="secondary"
            onClick={() => {
              if (confirmBusy) return;
              setConfirmOpen(false);
              setTarget(null);
              setConfirmErr("");
            }}
            disabled={confirmBusy}
          >
            {t("common.cancel") || "Cancelar"}
          </Button>
          <Button
            variant="danger"
            onClick={confirmRemove}
            disabled={confirmBusy}
          >
            {confirmBusy ? (
              <>
                <Spinner size="sm" className="me-2" />{" "}
                {t("common.working") || "Procesando..."}
              </>
            ) : (
              t("favorites.remove") || "Quitar"
            )}
          </Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
};

export default FavoritePets;
