import React, { useEffect, useState } from "react";
import {
  Form,
  Card,
  Button,
  Pagination,
  Badge,
  ButtonGroup,
  ToggleButton,
  Row,
  Col,
} from "react-bootstrap";
import { useTranslation } from "react-i18next";
import { Link, useLocation } from "react-router-dom";
import { BsGrid3X3GapFill, BsListUl } from "react-icons/bs";
import { useSelector } from "react-redux";
import notfound from "../../assets/notfound.png";
import { useAuthFetchJSON } from "../../customHooks/useAuthFetchJSON";
import { useToast } from "../../customHooks/useToast";
import FavIcon from "../../common/FavIcon";
import Loader from "../../common/Loader";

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

const MyRequests = () => {
  const showToast = useToast();
  const fetchJSON = useAuthFetchJSON(showToast);
  const { t } = useTranslation();
  const location = useLocation();
  const lang = useSelector((state) => state.language.lang);

  // responsive: grid en móvil siempre
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== "undefined"
      ? window.matchMedia("(max-width: 767.98px)").matches
      : false
  );
  const [view, setView] = useState("list");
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
  const effectiveView = isMobile ? "grid" : view;

  // Datos y filtros
  const [requests, setRequests] = useState([]);
  const [speciesOpts, setSpeciesOpts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  const [filtros, setFiltros] = useState({
    status: "",
    species: "",
  });

  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const itemsPerPage = 10;

  // carga species
  useEffect(() => {
    (async () => {
      try {
        const res = await fetchJSON(`${API}/species?active=true`);
        const data = Array.isArray(res) ? res : res?.data || [];
        setSpeciesOpts(data);
      } catch (e) {
        console.error("Error cargando species:", e);
      }
    })();
  }, []);

  const buildQuery = () => {
    const params = new URLSearchParams();
    if (filtros.status) params.append("status", filtros.status);
    if (filtros.species) params.append("species_id", filtros.species);
    params.append("page", currentPage);
    params.append("limit", itemsPerPage);
    return params.toString();
  };

  // carga solicitudes
  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const qs = buildQuery();
        const res = await fetchJSON(`${API}/adoptions/myrequests?${qs}`);
        const data = res.data || res;
        setRequests(data);
        setTotalPages(res.pagination?.pages || 1);
        setErr("");
      } catch (e) {
        console.error(e);
        setErr("No se pudieron cargar las solicitudes");
      } finally {
        setLoading(false);
      }
    })();
  }, [filtros, currentPage]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFiltros((prev) => ({ ...prev, [name]: value }));
    setCurrentPage(1);
  };

  const firstImageUrl = (animal) => {
    const first = animal.images?.[0];
    if (!first) return "https://via.placeholder.com/300x200?text=AZOOPTA";
    if (/^https?:\/\//i.test(first)) return first;
    return `${API}/uploads/animals/${first}`;
  };

  return (
    <div className="container-fluid px-0 p-xl-2">
      {/* filtros */}
      <div className="bg-primary text-white border rounded-3 p-3">
        <Row className="g-2 align-items-end">
          <Col xs={6} md={3}>
            <Form.Label className="mb-1">{t("filters.status")}</Form.Label>
            <Form.Select
              name="status"
              value={filtros.status}
              onChange={handleChange}
            >
              <option value="">{t("filters.all")}</option>
              <option value="attended">Attended</option>
              <option value="viewed">Viewed</option>
              <option value="pending">Pending</option>
            </Form.Select>
          </Col>
          <Col xs={6} md={3}>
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
        </Row>
      </div>

      {/* resultados */}
      <div className="row g-3 mt-3">
        {loading ? (
          <Loader show={true} logo="/icon512.png" text={t("profile.loading")} />
        ) : err ? (
          <div className="alert alert-danger">{err}</div>
        ) : requests.length === 0 ? (
          <div className="col-12 text-center py-5">
            <img src={notfound} alt="No results" className="mb-3" />
            <h5 className="text-muted">{t("filters.noResults")}</h5>
          </div>
        ) : effectiveView === "list" ? (
          requests.map((req) => (
            <div key={req._id} className="col-12">
              <div className="list-group-item py-3 border rounded-3 shadow-sm">
                <Row className="g-3 align-items-center">
                  <Col md="auto">
                    <img
                      src={firstImageUrl(req.animal_id)}
                      alt={req.animal_id?.name}
                      style={{
                        width: 100,
                        height: 70,
                        objectFit: "cover",
                        borderRadius: 8,
                      }}
                    />
                  </Col>
                  <Col>
                    <h5 className="mb-1">{req.animal_id?.name}</h5>
                    <div className="text-muted small">
                      {req.message || "-"}
                    </div>
                  </Col>
                  <Col md="auto">
                    <Badge bg="info">{req.status}</Badge>
                  </Col>
                </Row>
              </div>
            </div>
          ))
        ) : (
          requests.map((req) => (
            <div key={req._id} className="col-6 col-md-4 col-lg-3">
              <Card>
                <Card.Img
                  variant="top"
                  src={firstImageUrl(req.animal_id)}
                  style={{ height: 160, objectFit: "cover" }}
                />
                <Card.Body>
                  <Card.Title>{req.animal_id?.name}</Card.Title>
                  <Card.Text>{req.message || "-"}</Card.Text>
                  <Badge bg="info">{req.status}</Badge>
                </Card.Body>
              </Card>
            </div>
          ))
        )}
      </div>

      {/* paginación */}
      {!loading && totalPages > 1 && (
        <Pagination className="justify-content-center mt-4">
          {[...Array(totalPages)].map((_, idx) => (
            <Pagination.Item
              key={idx}
              active={idx + 1 === currentPage}
              onClick={() => setCurrentPage(idx + 1)}
            >
              {idx + 1}
            </Pagination.Item>
          ))}
        </Pagination>
      )}
    </div>
  );
};

export default MyRequests;
