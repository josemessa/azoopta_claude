import React, { useState, useEffect, useMemo } from "react";
import { Button, Modal, Form, Badge, Row, Col } from "react-bootstrap";
import { useTranslation } from "react-i18next";
import notfound from "../../assets/notfound.png";
import { useAuthFetchJSON } from "../../customHooks/useAuthFetchJSON";
import Loader from "../../common/Loader";
import { Link } from "react-router-dom";

const API = import.meta.env.VITE_API_URL;

/* ------------------------------ helpers ------------------------------ */
const petImg = (img) =>
  !img
    ? "https://via.placeholder.com/120x80?text=AZOOPTA"
    : /^https?:\/\//i.test(img)
    ? img
    : `${API}/uploads/animals/${img}`;

const logoUrl = (logo) => {
  if (!logo) return "/images/no-logo.png";
  if (/^https?:\/\//i.test(logo)) return logo;
  return `${API}${logo.startsWith("/") ? "" : "/"}${logo}`;
};

const labelFrom = (obj, lang = "es") => {
  if (!obj) return "-";
  if (typeof obj === "string") return obj; // si es ID, luego lo resolvemos con speciesMap
  if (lang?.startsWith("en")) return obj.name_en || obj.name_es || "-";
  return obj.name_es || obj.name_en || "-";
};

// extrae el _id de especie desde distintas formas
const getSpeciesIdFromPet = (pet) =>
  String(
    pet?.species_id?._id ??
      pet?.species?._id ??
      pet?.species_id ??
      pet?.speciesId ??
      pet?.type_id ??
      ""
  );

/* ----------------------------- component ----------------------------- */
const MyRequests = () => {
  const fetchJSON = useAuthFetchJSON();
  const { t, i18n } = useTranslation();
  const lang = i18n.language || "es";

  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [requests, setRequests] = useState([]);

  // catálogo de especies para mostrar NOMBRES (no IDs)
  const [speciesCat, setSpeciesCat] = useState([]);

  // filtros
  const [filterStatus, setFilterStatus] = useState("");
  const [filterSpecies, setFilterSpecies] = useState("all");
  const [sortBy, setSortBy] = useState("NEWEST");

  // móvil: colapsables por id
  const [expandedMob, setExpandedMob] = useState({});

  // modal opcional
  const [showModal, setShowModal] = useState(false);
  const [selectedShelter, setSelectedShelter] = useState(null);

  // cargar catálogo de especies (para pintar nombres)
  useEffect(() => {
    (async () => {
      try {
        const res = await fetchJSON(`${API}/species?active=true`);
        const data = Array.isArray(res) ? res : res?.data || [];
        setSpeciesCat(data);
      } catch (e) {
        console.error("Error cargando species:", e);
        setSpeciesCat([]);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // map id -> nombre por idioma
  const speciesMap = useMemo(() => {
    const map = new Map();
    for (const s of speciesCat) {
      const id = String(s?._id || "");
      if (!id) continue;
      map.set(id, labelFrom(s, lang));
    }
    return map;
  }, [speciesCat, lang]);

  // opciones del selector (desde catálogo)
  const speciesOptions = useMemo(() => {
    return (speciesCat || [])
      .filter((s) => s?._id)
      .map((s) => ({ value: String(s._id), label: labelFrom(s, lang) }));
  }, [speciesCat, lang]);

  // cargar solicitudes
  useEffect(() => {
    let cancel = false;
    (async () => {
      try {
        setLoading(true);
        setErr("");
        const res = await fetchJSON(`${API}/adoptions/myrequests`);
        if (!cancel) setRequests(res?.data || []);
      } catch (e) {
        console.error(e);
        if (!cancel) setErr(t("requests.load_error", "Error cargando solicitudes"));
      } finally {
        if (!cancel) setLoading(false);
      }
    })();
    return () => { cancel = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [t]);

  // nombre de especie a mostrar para una request
  const speciesNameOfRequest = (r) => {
    const pet = r?.pet;
    const id = getSpeciesIdFromPet(pet);
    if (id && speciesMap.has(id)) return speciesMap.get(id);
    // fallback si la request trae objeto en línea
    return (
      labelFrom(pet?.species, lang) ||
      labelFrom(pet?.species_id, lang) ||
      pet?.type ||
      "-"
    );
  };

  // Aplicar filtros/orden (cliente)
  const filtered = useMemo(() => {
    let list = Array.isArray(requests) ? [...requests] : [];

    if (filterStatus) {
      list = list.filter(
        (r) => String(r.status || "").toLowerCase() === filterStatus.toLowerCase()
      );
    }

    if (filterSpecies !== "all") {
      list = list.filter((r) => getSpeciesIdFromPet(r?.pet) === filterSpecies);
    }

    list.sort((a, b) => {
      const da = +new Date(a.createdAt);
      const db = +new Date(b.createdAt);
      return sortBy === "OLDEST" ? da - db : db - da;
    });
    return list;
  }, [requests, filterStatus, filterSpecies, sortBy]);

  if (loading) return <Loader show={true} text={t("loading", "Cargando…")} />;
  if (err) return <div className="alert alert-danger mt-3">{err}</div>;

  return (
    <div className="pb-4">
      <div className="d-flex justify-content-end w-100">
              <Link to="/" className="btn btn-warning btn-sm mb-3">
                <i className="fa fa-arrow-left"></i> {t("back.home")}
              </Link>
            </div>
      <h2 className="page-title text-center mb-3">
        {t("requests.my_requests", "Mis solicitudes de adopción")}
      </h2>

      {/* Filtros */}
      <div className="d-flex flex-wrap gap-2 mb-3 justify-content-center">
        <Form.Select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="w-auto"
        >
          <option value="">{t("filters.all_status", "Todos los estados")}</option>
          <option value="new">{t("request.status.new", "Nuevos")}</option>
          <option value="viewed">{t("request.status.viewed", "Vistos")}</option>
          <option value="in_progress">{t("request.status.in_progress", "En proceso")}</option>
          <option value="attended">{t("request.status.attended", "Atendidos")}</option>
          <option value="rejected">{t("request.status.rejected", "Rechazados")}</option>
        </Form.Select>

        <Form.Select
          value={filterSpecies}
          onChange={(e) => setFilterSpecies(e.target.value)}
          className="w-auto"
        >
          <option value="all">{t("filters.all_types", "Todos los tipos")}</option>
          {speciesOptions.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </Form.Select>

        <Form.Select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          className="w-auto"
        >
          <option value="NEWEST">{t("filters.date_desc", "Más recientes")}</option>
          <option value="OLDEST">{t("filters.date_asc", "Más antiguos")}</option>
        </Form.Select>
      </div>

      {/* Lista */}
      {filtered.length === 0 ? (
        <div className="text-center text-muted py-5">
          <img src={notfound} alt="No requests" className="mb-3" width={160} />
          <h5>{t("requests.none", "Aún no has enviado solicitudes.")}</h5>
        </div>
      ) : (
        <div className="list-group">
          {filtered.map((r) => {
            const id = r._id;
            const mobOpen = !!expandedMob[id];
            const speciesName = speciesNameOfRequest(r);

            return (
              <div
                key={id}
                className="list-group-item py-2 px-2"
                style={{ borderRadius: 12, marginBottom: 10 }}
              >
                <Row className="g-3 align-items-center">
                  {/* Foto mascota */}
                  <Col xs="auto">
                    <img
                      src={petImg(r.pet?.images?.[0])}
                      alt={r.pet?.name || "pet"}
                      style={{
                        width: 88,
                        height: 66,
                        objectFit: "cover",
                        borderRadius: 10,
                      }}
                    />
                  </Col>

                  {/* Centro */}
                  <Col className="min-w-0">
                    <div className="d-flex align-items-center gap-2 flex-wrap">
                      <h6 className="mb-0 text-truncate" title={r.pet?.name || ""}>
                        {r.pet?.name || t("pet.unknown", "Mascota")}
                      </h6>
                      <small className="text-muted">
                        <i className="fa-regular fa-calendar-days me-1" />
                        {new Date(r.createdAt).toLocaleString()}
                      </small>

                      {speciesName && speciesName !== "-" && (
                        <Badge bg="secondary" className="ms-1">
                          {speciesName}
                        </Badge>
                      )}
                    </div>
                    {r.applicant?.message && (
                      <div
                        className="text-muted small text-truncate"
                        title={r.applicant.message}
                        style={{ maxWidth: 640 }}
                      >
                        {r.applicant.message}
                      </div>
                    )}
                  </Col>

                  {/* Estado */}
                  <Col xs="auto" className="text-md-end">
                    <Badge bg="info" className="text-uppercase">
                      {t(`request.status.${r.status}`, r.status)}
                    </Badge>
                  </Col>

                  {/* Refugio (desktop) */}
                  <Col
                    md={4}
                    className="d-none d-md-flex align-items-center justify-content-end gap-2"
                  >
                    {r.shelter?.logo && (
                      <img
                        src={logoUrl(r.shelter.logo)}
                        alt="logo"
                        style={{
                          height: 80,
                          width: 80,
                          objectFit: "contain",
                          borderRadius: "50%",
                          background: "#fff",
                          flexShrink: 0,
                        }}
                      />
                    )}
                    <div className="small text-muted text-end">
                      <div className="fw-semibold text-dark">
                        {r.shelter?.name || "-"}
                      </div>
                      <div className="text-truncate">
                        <a href={`mailto:${r.shelter?.email || ""}`}>
                          {r.shelter?.email || "-"}
                        </a>
                      </div>
                      <div className="text-truncate">
                        <a href={`tel:${r.shelter?.phone || ""}`}>
                          {r.shelter?.phone || "-"}
                        </a>
                        {" · "}
                        {r.shelter?.city || "-"}, {r.shelter?.province || "-"}
                      </div>
                    </div>
                  </Col>

                  {/* Botón móvil para ver refugio */}
                  <Col xs="auto" className="d-md-none ms-auto">
                    <Button
                      size="sm"
                      variant="outline-primary"
                      onClick={() =>
                        setExpandedMob((p) => ({ ...p, [id]: !p[id] }))
                      }
                    >
                      {mobOpen
                        ? t("shelter.hide_details", "Ocultar refugio")
                        : t("shelter.show_details", "Ver refugio")}
                    </Button>
                  </Col>
                </Row>

                {/* Refugio móvil colapsable */}
                {mobOpen && (
                  <div className="d-md-none mt-2 pt-2 border-top">
                    <div className="d-flex align-items-center gap-2">
                      {r.shelter?.logo && (
                        <img
                          src={logoUrl(r.shelter.logo)}
                          alt="logo"
                          style={{
                            height: 80,
                            width: 80,
                            objectFit: "contain",
                            borderRadius: "50%",
                            background: "#fff",
                          }}
                        />
                      )}
                      <div className="small">
                        <div className="fw-semibold">{r.shelter?.name || "-"}</div>
                        <div>
                          <strong>{t("shelter.email", "Email")}:</strong>{" "}
                          <a href={`mailto:${r.shelter?.email || ""}`}>
                            {r.shelter?.email || "-"}
                          </a>
                        </div>
                        <div>
                          <strong>{t("shelter.phone", "Teléfono")}:</strong>{" "}
                          <a href={`tel:${r.shelter?.phone || ""}`}>
                            {r.shelter?.phone || "-"}
                          </a>
                        </div>
                        <div>
                          <strong>{t("shelter.city", "Ciudad")}:</strong>{" "}
                          {r.shelter?.city || "-"} ·{" "}
                          <strong>{t("shelter.province", "Provincia")}:</strong>{" "}
                          {r.shelter?.province || "-"}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Modal opcional */}
      <Modal show={showModal} onHide={() => setShowModal(false)} centered>
        <Modal.Header closeButton>
          <Modal.Title className="d-flex align-items-center gap-2">
            {selectedShelter?.logo && (
              <img
                src={logoUrl(selectedShelter.logo)}
                alt="logo"
                style={{ height: 32, width: 32, objectFit: "contain", borderRadius: "50%" }}
              />
            )}
            {selectedShelter?.name}
          </Modal.Title>
        </Modal.Header>
      </Modal>
    </div>
  );
};

export default MyRequests;
