import React, { useState, useEffect, useMemo } from "react";
import { Button, Modal, Form, Badge, Row, Col } from "react-bootstrap";
import { useTranslation } from "react-i18next";
import notfound from "../../assets/notfound.png";
import { useAuthFetchJSON } from "../../customHooks/useAuthFetchJSON";
import Loader from "../../common/Loader";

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

// Igual que en tu otro componente
const labelFrom = (obj, lang = "es") => {
  if (!obj) return "-";
  if (typeof obj === "string") return obj;
  if (lang?.startsWith("en")) return obj.name_en || obj.name_es || "-";
  return obj.name_es || obj.name_en || "-";
};

// Clave estable para filtrar por especie (id si existe; si no, nombre normalizado)
const speciesKeyOf = (pet) => {
  if (!pet) return "";
  const id =
    pet?.species_id?._id ||
    pet?.species?._id ||
    pet?.speciesId ||
    pet?.species_id ||
    pet?.type_id ||
    "";
  if (id) return String(id);
  const name =
    pet?.species?.name_es ||
    pet?.species?.name_en ||
    pet?.species?.name ||
    pet?.species ||
    pet?.type ||
    "";
  return String(name).trim().toLowerCase();
};
const speciesLabelOf = (pet, lang = "es") => {
  if (!pet) return "-";
  const fromObj =
    pet?.species ||
    pet?.species_id ||
    (typeof pet?.species === "string" ? { name_es: pet.species } : null);
  return labelFrom(fromObj, lang) ||
    pet?.type ||
    "-";
};

/* ----------------------------- component ----------------------------- */
const MyRequests = () => {
  const fetchJSON = useAuthFetchJSON();
  const { t, i18n } = useTranslation();
  const lang = i18n.language || "es";

  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [requests, setRequests] = useState([]);

  // filtros
  const [filterStatus, setFilterStatus] = useState("");
  const [filterSpecies, setFilterSpecies] = useState("all");
  const [sortBy, setSortBy] = useState("NEWEST");

  // móvil: colapsables por id
  const [expandedMob, setExpandedMob] = useState({});

  // modal opcional (lo dejamos por si lo necesitas)
  const [showModal, setShowModal] = useState(false);
  const [selectedShelter, setSelectedShelter] = useState(null);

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
  }, [t]);

  // Opciones de especie/tipo (igual enfoque que en tu componente base)
  const speciesOptions = useMemo(() => {
    const map = new Map(); // key -> label
    for (const r of requests) {
      const k = speciesKeyOf(r?.pet);
      if (!k) continue;
      const label = speciesLabelOf(r?.pet, lang) || "-";
      if (!map.has(k)) map.set(k, label);
    }
    return Array.from(map.entries()).map(([value, label]) => ({ value, label }));
  }, [requests, lang]);

  // Aplicar filtros/orden
  const filtered = useMemo(() => {
    let list = [...requests];
    if (filterStatus) list = list.filter((r) => r.status === filterStatus);
    if (filterSpecies !== "all") {
      list = list.filter((r) => speciesKeyOf(r?.pet) === filterSpecies);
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
    <div className="py-4">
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
            <option key={opt.value || "unk"} value={opt.value || "unk"}>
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

                  {/* Centro: nombre + fecha + mensaje + especie */}
                  <Col className="min-w-0">
                    <div className="d-flex align-items-center gap-2 flex-wrap">
                      <h6 className="mb-0 text-truncate" title={r.pet?.name || ""}>
                        {r.pet?.name || t("pet.unknown", "Mascota")}
                      </h6>
                      <small className="text-muted">
                        <i className="fa-regular fa-calendar-days me-1" />
                        {new Date(r.createdAt).toLocaleString()}
                      </small>
                      {/* especie */}
                      {speciesLabelOf(r.pet, lang) !== "-" && (
                        <Badge bg="secondary" className="ms-1">
                          {speciesLabelOf(r.pet, lang)}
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
                  <Col md={4} className="d-none d-md-flex align-items-center justify-content-end gap-2">
                    {r.shelter?.logo && (
                      <img
                        src={logoUrl(r.shelter.logo)}
                        alt="logo"
                        style={{
                          height: 64,
                          width: 64,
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
                            height: 64,
                            width: 64,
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
