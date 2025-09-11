import React, { useEffect, useMemo, useState } from "react";
import {
  Card,
  Modal,
  Carousel,
  Pagination,
  Spinner,
  Form,
  Row,
  Col,
  InputGroup,
  Badge,
} from "react-bootstrap";
import { Link, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import notfound from "../../src/assets/notfound.png";

const API = import.meta.env.VITE_API_URL;

/* --------------------------------- helpers --------------------------------- */
const unwrap = (r) => (r && typeof r === "object" && "data" in r ? r.data : r);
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

const SORTS = {
  NEWEST: "NEWEST",
  OLDEST: "OLDEST",
  NAME_ASC: "NAME_ASC",
  NAME_DESC: "NAME_DESC",
  AGE_ASC: "AGE_ASC",
  AGE_DESC: "AGE_DESC",
};

function useQuery() {
  const { search } = useLocation();
  return useMemo(() => new URLSearchParams(search), [search]);
}

/* =============================== Componente ================================ */
const AnimalsByAreaPage = () => {
  const { t, i18n } = useTranslation();
  const lang = i18n.language || "es";
  const q = useQuery();

  const provinceQ = q.get("province") || "";
  const cityQ = q.get("city") || "";

  // Datos
  const [animals, setAnimals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  // Filtros/orden/paginación
  const [text, setText] = useState("");
  const [speciesId, setSpeciesId] = useState("");
  const [breedId, setBreedId] = useState("");
  const [sizeId, setSizeId] = useState("");
  const [ageMin, setAgeMin] = useState("");
  const [ageMax, setAgeMax] = useState("");
  const [sortBy, setSortBy] = useState(SORTS.NEWEST);

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(18);
  const [total, setTotal] = useState(0);
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  // Modal
  const [showModal, setShowModal] = useState(false);
  const [selectedPet, setSelectedPet] = useState(null);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  // Cargar animales por área + filtros
  useEffect(() => {
    let cancel = false;
    (async () => {
      if (!provinceQ) {
        setErr(t("locationSearch.selectProvince") || "Selecciona una provincia.");
        setAnimals([]);
        setLoading(false);
        return;
      }
      try {
        setLoading(true);
        setErr("");
        const qs = new URLSearchParams();
        qs.set("province", provinceQ);
        if (cityQ) qs.set("city", cityQ);
        if (text.trim()) qs.set("q", text.trim());
        if (speciesId) qs.set("species_id", speciesId);
        if (breedId) qs.set("breed_id", breedId);
        if (sizeId) qs.set("size_id", sizeId);
        if (ageMin !== "") qs.set("min_age", String(ageMin));
        if (ageMax !== "") qs.set("max_age", String(ageMax));
        qs.set("page", String(page));
        qs.set("limit", String(pageSize));

        const r = await fetch(`${API}/animals/by-area?${qs.toString()}`, {
          headers: { "Content-Type": "application/json" },
        });
        if (!r.ok) throw new Error(await r.text());
        const data = await r.json();

        const items = Array.isArray(data?.data)
          ? data.data
          : Array.isArray(data)
          ? data
          : [];
        const pag = data?.pagination || {};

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
  }, [provinceQ, cityQ, text, speciesId, breedId, sizeId, ageMin, ageMax, page, pageSize, t]);

  // Reset página cuando cambian filtros
  useEffect(() => {
    setPage(1);
  }, [text, speciesId, breedId, sizeId, ageMin, ageMax, pageSize]);

  // Derivar opciones desde el listado actual (como en tu ShelterPage)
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
    return Array.from(map.values()).sort((x, y) => x.label.localeCompare(y.label, "es"));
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
    return Array.from(map.values()).sort((x, y) => x.label.localeCompare(y.label, "es"));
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
    return Array.from(map.values()).sort((x, y) => x.label.localeCompare(y.label, "es"));
  }, [animals, lang]);

  // Ordenación
  const sorted = useMemo(() => {
    const list = animals.slice();
    switch (sortBy) {
      case SORTS.NAME_ASC:
        return list.sort((a, b) => String(a.name || "").localeCompare(String(b.name || "")));
      case SORTS.NAME_DESC:
        return list.sort((a, b) => String(b.name || "").localeCompare(String(a.name || "")));
      case SORTS.AGE_ASC:
        return list.sort((a, b) => (a.age ?? Infinity) - (b.age ?? Infinity));
      case SORTS.AGE_DESC:
        return list.sort((a, b) => (b.age ?? -Infinity) - (a.age ?? -Infinity));
      case SORTS.OLDEST:
        return list.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
      default:
        return list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    }
  }, [animals, sortBy]);

  return (
    <div className="mt-4">
      {/* Cabecera de área seleccionada */}
      <div className="d-flex flex-wrap align-items-center justify-content-between mb-3">
        <div className="d-flex align-items-center gap-2">
          <Link to="/search-location" className="btn btn-warning btn-sm"><i class="fa fa-arrow-left"></i> {t("back.home")}</Link>
          <h3 className="mb-0">
            {t("locationSearch.animalsIn", "Animales en")}{" "}
            <Badge bg="primary" className="me-2">{provinceQ}</Badge>
            {cityQ && <Badge bg="info">{cityQ}</Badge>}
          </h3>
        </div>
        <div className="text-muted small">
          {t("filters.results", { defaultValue: "Resultados" })}: <strong>{total}</strong>
        </div>
      </div>

      {/* Barra de filtros */}
      <div className="p-3 border rounded-3 bg-primary mb-3">
        <Row className="g-2">
          <Col md={4}>
            <InputGroup>
              <InputGroup.Text>🔎</InputGroup.Text>
              <Form.Control
                placeholder={
                  t("filters.typeto") || "Buscar por nombre, descripción, raza..."
                }
                value={text}
                onChange={(e) => setText(e.target.value)}
              />
            </InputGroup>
          </Col>

          <Col md={2}>
            <Form.Select value={speciesId} onChange={(e) => setSpeciesId(e.target.value)}>
              <option value="">{t("filters.species") || "Especie"}</option>
              {speciesOptions.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </Form.Select>
          </Col>

          <Col md={2}>
            <Form.Select value={breedId} onChange={(e) => setBreedId(e.target.value)}>
              <option value="">{t("filters.breed") || "Raza"}</option>
              {breedOptions.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </Form.Select>
          </Col>

          <Col md={2}>
            <Form.Select value={sizeId} onChange={(e) => setSizeId(e.target.value)}>
              <option value="">{t("filters.size") || "Tamaño"}</option>
              {sizeOptions.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </Form.Select>
          </Col>

          <Col md={2}>
            <Form.Select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
              <option value={SORTS.NEWEST}>{t("filters.sort.newest") || "Más nuevos"}</option>
              <option value={SORTS.OLDEST}>{t("filters.sort.oldest") || "Más antiguos"}</option>
              <option value={SORTS.NAME_ASC}>{t("filters.sort.name_asc") || "Nombre A–Z"}</option>
              <option value={SORTS.NAME_DESC}>{t("filters.sort.name_desc") || "Nombre Z–A"}</option>
              <option value={SORTS.AGE_ASC}>{t("filters.sort.age_asc") || "Edad ↑"}</option>
              <option value={SORTS.AGE_DESC}>{t("filters.sort.age_desc") || "Edad ↓"}</option>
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
            <Form.Select value={pageSize} onChange={(e) => setPageSize(Number(e.target.value))}>
              {[12,16,20, 24].map((n) => (
                <option key={n} value={n}>
                  {`${n} ${t("filters.perPage", { defaultValue: "por página" })}`}
                </option>
              ))}
            </Form.Select>
          </Col>
        </Row>
      </div>

      {/* Contenido */}
      {loading ? (
        <div className="d-flex justify-content-center py-5">
          <Spinner animation="border" role="status" variant="primary" />
        </div>
      ) : err ? (
        <div className="alert alert-danger">{err}</div>
      ) : sorted.length === 0 ? (
        <div className="col-12 d-flex flex-column align-items-center justify-content-center py-5">
          <img src={notfound} alt="No animals found" className="mb-3 rounded notfound-img" />
          <h5 className="text-center text-muted">
            {t("filters.noResults") || "¡Ups! No encontramos ningún peludo con esos filtros."}
          </h5>
          <p className="text-center text-secondary">
            {t("filters.setFiltersAdmin") ||
              "Prueba a quitar algunos filtros o buscar por otra especie/raza"}
          </p>
        </div>
      ) : (
        <div className="row">
          {sorted.map((animal) => {
            const id = getId(animal);
            const firstImg = firstImageOrPlaceholder(animal.images);
            return (
              <div key={id} className="col-6 col-md-4 col-lg-2 mb-4">
                <Card className="h-100 shadow-sm p-0 border-0">
                  <div
                    className="position-relative"
                    style={{ cursor: "pointer" }}
                    onClick={() => {
                      setSelectedPet(animal);
                      setCurrentImageIndex(0);
                      setShowModal(true);
                    }}
                  >
                    <Card.Img variant="top" src={firstImg} style={{ height: 200, objectFit: "cover" }} />

                    <div
                      className="position-absolute bottom-0 start-0 w-100"
                      style={{
                        background:
                          "linear-gradient(to top, rgba(0,0,0,0.8) 0%, rgba(0,0,0,0.4) 50%, transparent 100%)",
                        height: 50,
                      }}
                    />

                    <div
                      className="position-absolute bottom-0 start-0 px-2 pb-1"
                      style={{
                        color: "#fff",
                        fontWeight: 600,
                        fontSize: "1.1rem",
                        textShadow: "0 2px 4px rgba(0,0,0,0.6)",
                      }}
                    >
                      {animal.name}
                    </div>
                  </div>

                  <Card.Body className="p-2 d-flex flex-column">
                    <Card.Text className="mb-2 small flex-grow-1">
                      <strong>{t("filters.breed")}:</strong> {labelFrom(animal.breed_id, lang)}
                      <br />
                      <strong>{t("filters.size")}:</strong> {labelFrom(animal.size_id, lang)}
                    </Card.Text>

                    <Link to={`/pet/${id}`} state={{ pet: animal }} className="btn btn-warning w-100 btn-sm mt-auto">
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
              <Pagination.Item key={n} active={n === page} onClick={() => setPage(n)}>
                {n}
              </Pagination.Item>
            );
          })}
        </Pagination>
      )}

      {/* Modal imágenes */}
      <Modal show={showModal} onHide={() => setShowModal(false)} centered size="lg">
        <Modal.Header closeButton>
          <Modal.Title>{selectedPet?.name}</Modal.Title>
        </Modal.Header>
        <Modal.Body className="p-0">
          <Carousel interval={3000} indicators defaultActiveIndex={currentImageIndex} variant="dark">
            {(selectedPet?.images && selectedPet.images.length ? selectedPet.images : [null]).map((img, idx) => {
              const url = img
                ? absImageUrl(img)
                : "https://via.placeholder.com/1200x800?text=A+Z+O+O+P+T+A";
              return (
                <Carousel.Item key={idx}>
                  <img src={url} className="d-block w-100" style={{ height: "60vh", objectFit: "cover" }} alt={`Imagen ${idx + 1}`} />
                </Carousel.Item>
              );
            })}
          </Carousel>
        </Modal.Body>
      </Modal>
    </div>
  );
};

export default AnimalsByAreaPage;
