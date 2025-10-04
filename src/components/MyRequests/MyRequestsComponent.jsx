import React, { useState, useEffect, useMemo } from "react";
import { Button, Modal, Form, Badge } from "react-bootstrap";
import { useTranslation } from "react-i18next";
import notfound from "../../assets/notfound.png";
import { useAuthFetchJSON } from "../../customHooks/useAuthFetchJSON";
import Loader from "../../common/Loader";
import { Link, useNavigate } from "react-router-dom";
import ChatBox from "../../common/ChatBox";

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
  if (typeof obj === "string") return obj;
  if (lang?.startsWith("en")) return obj.name_en || obj.name_es || "-";
  return obj.name_es || obj.name_en || "-";
};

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
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [requests, setRequests] = useState([]);

  const [speciesCat, setSpeciesCat] = useState([]);

  // filtros
  const [filterStatus, setFilterStatus] = useState("");
  const [filterSpecies, setFilterSpecies] = useState("all");
  const [sortBy, setSortBy] = useState("NEWEST");

  // móvil: colapsables
  const [expandedMob, setExpandedMob] = useState({});

  // chat modal
  const [activeChat, setActiveChat] = useState(null);

  // cargar especies
  useEffect(() => {
    (async () => {
      try {
        const res = await fetchJSON(`${API}/species?active=true`);
        setSpeciesCat(Array.isArray(res) ? res : res?.data || []);
      } catch {
        setSpeciesCat([]);
      }
    })();
  }, [fetchJSON]);

  const speciesMap = useMemo(() => {
    const map = new Map();
    for (const s of speciesCat) {
      if (s?._id) map.set(String(s._id), labelFrom(s, lang));
    }
    return map;
  }, [speciesCat, lang]);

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
      } catch {
        if (!cancel) setErr(t("requests.load_error", "Error cargando solicitudes"));
      } finally {
        if (!cancel) setLoading(false);
      }
    })();
    return () => {
      cancel = true;
    };
  }, [fetchJSON, t]);

  const speciesNameOfRequest = (r) => {
    const pet = r?.pet;
    const id = getSpeciesIdFromPet(pet);
    if (id && speciesMap.has(id)) return speciesMap.get(id);
    return (
      labelFrom(pet?.species, lang) ||
      labelFrom(pet?.species_id, lang) ||
      pet?.type ||
      "-"
    );
  };

  const filtered = useMemo(() => {
    let list = [...(requests || [])];
    if (filterStatus) list = list.filter((r) => r.status === filterStatus);
    if (filterSpecies !== "all")
      list = list.filter((r) => getSpeciesIdFromPet(r?.pet) === filterSpecies);
    list.sort((a, b) =>
      sortBy === "OLDEST"
        ? +new Date(a.createdAt) - +new Date(b.createdAt)
        : +new Date(b.createdAt) - +new Date(a.createdAt)
    );
    return list;
  }, [requests, filterStatus, filterSpecies, sortBy]);

  if (loading) return <Loader show text={t("loading", "Cargando…")} />;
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
        <div className="requests-container">
          {/* Tabla en escritorio */}
          <div className="d-none d-md-block">
            <table className="table align-middle table-hover">
              <thead>
                <tr>
                  <th>{t("pet.photo", "Foto")}</th>
                  <th>{t("pet.name", "Mascota")}</th>
                  <th>{t("request.date", "Fecha")}</th>
                  <th>{t("request.species", "Especie")}</th>
                  <th>{t("request.status", "Estado")}</th>
                  <th>{t("shelter.shelter", "Refugio")}</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((r) => (
                  <tr key={r._id}>
                    <td>
                      <img
                        src={petImg(r.pet?.images?.[0])}
                        alt={r.pet?.name || "pet"}
                        style={{
                          width: 80,
                          height: 60,
                          objectFit: "cover",
                          borderRadius: 8,
                        }}
                      />
                    </td>
                    <td>{r.pet?.name || "-"}</td>
                    <td>{new Date(r.createdAt).toLocaleString()}</td>
                    <td>{speciesNameOfRequest(r)}</td>
                    <td>
                      <Badge bg="info">
                        {t(`request.status.${r.status}`, r.status)}
                      </Badge>
                    </td>
                    <td>{r.shelter?.name || "-"}</td>
                    <td>
                      {r.messagesCount > 0 && (
                        <Button
                          size="sm"
                          variant="outline-primary"
                          className="mt-2"
                          onClick={(e) => {
                            e.preventDefault();
                            setActiveChat({
                              requestId: r._id,
                              applicantName: r.applicant?.full_name || "Solicitante",
                              shelterName: r.shelter?.name || "Refugio", // 👈 añadido
                              petName: r.pet?.name || "",
                            });
                          }}
                        >
                          💬 Abrir chat
                        </Button>
                      )}

                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Versión móvil */}
          <div className="d-md-none">
            <div className="list-group">
              {filtered.map((r) => {
                const id = r._id;
                const mobOpen = !!expandedMob[id];
                const petId = r.pet?._id;

                return (
                  <div
                    key={id}
                    className="list-group-item py-3 px-2"
                    style={{ borderRadius: 12, marginBottom: 10 }}
                  >
                    <div className="d-flex align-items-center gap-2">
                      <img
                        src={petImg(r.pet?.images?.[0])}
                        alt={r.pet?.name || "pet"}
                        style={{
                          width: 80,
                          height: 60,
                          objectFit: "cover",
                          borderRadius: 8,
                        }}
                      />
                      <div className="flex-grow-1">
                        <div className="fw-bold">
                          {r.pet?.name || t("pet.unknown", "Mascota")}
                        </div>
                        <small className="text-muted">
                          {new Date(r.createdAt).toLocaleString()}
                        </small>
                      </div>
                      <Badge bg="info">
                        {t(`request.status.${r.status}`, r.status)}
                      </Badge>
                    </div>

                    {r.applicant?.message && (
                      <div className="mt-2 small text-muted">
                        {r.applicant.message}
                      </div>
                    )}

                    <Button
                      size="sm"
                      variant="outline-primary"
                      className="mt-2"
                      onClick={() =>
                        setExpandedMob((p) => ({ ...p, [id]: !p[id] }))
                      }
                    >
                      {mobOpen
                        ? t("shelter.hide_details", "Ocultar refugio")
                        : t("shelter.show_details", "Ver refugio")}
                    </Button>

                    {mobOpen && (
                      <div className="mt-2 border-top pt-2 small">
                        {r.shelter?.logo && (
                          <img
                            src={logoUrl(r.shelter.logo)}
                            alt="logo"
                            style={{
                              width: 60,
                              height: 60,
                              objectFit: "contain",
                              borderRadius: "50%",
                              marginBottom: 5,
                            }}
                          />
                        )}
                        <div className="fw-semibold">
                          {r.shelter?.name || "-"}
                        </div>
                        <div>
                          <strong>{t("shelter.email", "Email")}:</strong>{" "}
                          {r.shelter?.email || "-"}
                        </div>
                        <div>
                          <strong>{t("shelter.phone", "Teléfono")}:</strong>{" "}
                          {r.shelter?.phone || "-"}
                        </div>
                        <div>
                          <strong>{t("shelter.city", "Ciudad")}:</strong>{" "}
                          {r.shelter?.city || "-"} ·{" "}
                          <strong>{t("shelter.province", "Provincia")}:</strong>{" "}
                          {r.shelter?.province || "-"}
                        </div>
                      </div>
                    )}

                    {/* Botón de chat en móvil */}
                    {r.messagesCount > 0 && (
                      <Button
                        size="sm"
                        variant="outline-primary"
                        className="mt-2"
                        onClick={(e) => {
                          e.preventDefault();
                          setActiveChat({
                            requestId: r._id,
                            applicantName: r.applicant?.full_name || "Solicitante",
                            shelterName: r.shelter?.name || "Refugio", // 👈 añadido
                            petName: r.pet?.name || "",
                          });
                        }}
                      >
                        💬 Abrir chat
                      </Button>
                    )}

                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Modal de chat */}
      <Modal
        show={!!activeChat}
        onHide={() => setActiveChat(null)}
        centered
        size="lg"
        dialogClassName="chat-modal"
      >
        {activeChat ? (
          <>
            <ChatBox
              requestId={activeChat.requestId}
              applicantName={activeChat.applicantName}
              shelterName={activeChat.shelterName}
              petName={activeChat.petName}
              currentActor="applicant"
              fetchJSON={fetchJSON}
              API={API}
              onClose={() => setActiveChat(null)}
            />
          </>
        ) : (
          <div className="text-center text-muted py-5">
            {tr("adopt.no_chat", "No se pudo cargar el chat.")}
          </div>
        )}
      </Modal>

    </div>
  );
};

export default MyRequests;
