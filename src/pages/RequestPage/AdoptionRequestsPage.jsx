import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Row,
  Col,
  Card,
  Button,
  Form,
  InputGroup,
  Badge,
  Modal,
  Spinner,
  Alert,
  Pagination,
} from "react-bootstrap";
import { useTranslation } from "react-i18next";
import { useToast } from "../../customHooks/useToast";
import { useAuthFetchJSON } from "../../customHooks/useAuthFetchJSON";
import "./AdoptionRequests.css";
import ChatBox from "../../common/ChatBox";

const API = import.meta.env.VITE_API_URL;

const AdoptionRequestsPage = () => {
  const showToast = useToast();
  const fetchJSON = useAuthFetchJSON(showToast);
  const fetchJSONRef = useRef(fetchJSON);
  useEffect(() => {
    fetchJSONRef.current = fetchJSON;
  }, [fetchJSON]);

  const { t } = useTranslation();
  const tr = (k, fallback) => t(k, { defaultValue: fallback });

  // -------- Filtros / Estado lista
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [sort, setSort] = useState("-createdAt");

  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  const useDebounced = (value, delay = 400) => {
    const [v, setV] = useState(value);
    useEffect(() => {
      const id = setTimeout(() => setV(value), delay);
      return () => clearTimeout(id);
    }, [value, delay]);
    return v;
  };
  const debouncedQ = useDebounced(q, 450);
  const [reloadKey, setReloadKey] = useState(0);

  // -------- Detalle
  const [showDetail, setShowDetail] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");
  const [current, setCurrent] = useState(null);

  // Notas
  const [notes, setNotes] = useState([]);
  const [noteBody, setNoteBody] = useState("");
  const [noteSending, setNoteSending] = useState(false);
  const [noteError, setNoteError] = useState("");

  // Cambios de estado / asignación
  const [savingStatus, setSavingStatus] = useState(false);
  const [savingAssign, setSavingAssign] = useState(false);
  const [assignUserId, setAssignUserId] = useState("");

  // Chat (modal)
  const [activeChat, setActiveChat] = useState(null); // { requestId, applicantId, applicantName, petName }

  // ====== i18n helpers
  const statusLabel = (s) =>
    t(`adopt.status.${s}`, {
      defaultValue:
        s === "new"
          ? "Nueva"
          : s === "viewed"
          ? "Vista"
          : s === "in_progress"
          ? "En curso"
          : s === "attended"
          ? "Atendida"
          : s === "rejected"
          ? "Rechazada"
          : s === "archived"
          ? "Archivada"
          : s || tr("common.unknown", "Desconocida"),
    });

  const statusBadge = (s) => {
    const label = statusLabel(s);
    switch (s) {
      case "new":
        return <Badge bg="secondary">{label}</Badge>;
      case "viewed":
        return <Badge bg="info">{label}</Badge>;
      case "in_progress":
        return <Badge bg="warning">{label}</Badge>;
      case "attended":
        return <Badge bg="success">{label}</Badge>;
      case "rejected":
        return <Badge bg="danger">{label}</Badge>;
      case "archived":
        return <Badge bg="dark">{label}</Badge>;
      default:
        return (
          <Badge bg="light" text="dark">
            {label}
          </Badge>
        );
    }
  };

  const fmtDate = (d) => {
    if (!d) return "-";
    try {
      return new Date(d).toLocaleString();
    } catch {
      return "-";
    }
  };

  // -------------- CARGA LISTA
  useEffect(() => {
    let abort = false;
    (async () => {
      try {
        setLoading(true);
        setErr("");
        const params = new URLSearchParams();
        if (debouncedQ) params.set("q", debouncedQ);
        if (status) params.set("status", status);
        if (dateFrom) params.set("date_from", dateFrom);
        if (dateTo) params.set("date_to", dateTo);
        if (sort) params.set("sort", sort);
        params.set("page", String(page));
        params.set("limit", String(limit));
        const data = await fetchJSONRef.current(
          `${API}/adoptions/requests?${params.toString()}`
        );
        if (abort) return;
        setItems(data?.data || []);
        setTotal(data?.total || 0);
        setPages(data?.pages || 1);
      } catch (e) {
        if (!abort)
          setErr(tr("animals.error_message", "No se pudo cargar el listado."));
      } finally {
        if (!abort) setLoading(false);
      }
    })();
    return () => {
      abort = true;
    };
  }, [debouncedQ, status, dateFrom, dateTo, page, limit, sort, reloadKey]);

  // -------------- DETALLE
  const openDetail = async (id) => {
    try {
      setShowDetail(true);
      setDetailLoading(true);
      setDetailError("");
      setCurrent(null);
      setNotes([]);
      setAssignUserId("");

      const data = await fetchJSONRef.current(
        `${API}/adoptions/requests/${id}?markViewed=true`
      );
      setCurrent(data?.data || data);

      const dataNotes = await fetchJSONRef.current(
        `${API}/adoptions/requests/${id}/notes`
      );
      setNotes(dataNotes?.data || []);

      setAssignUserId(
        data?.data?.assignedTo?._id || data?.data?.assignedTo || ""
      );
      setReloadKey((k) => k + 1);
    } catch {
      setDetailError(tr("adopt.error", "No se pudo abrir la solicitud."));
    } finally {
      setDetailLoading(false);
    }
  };

  const getPetThumb = (pet) => {
    const raw =
      pet?.images?.[0]?.url ??
      pet?.images?.[0] ??
      pet?.imageUrl ??
      pet?.photoUrl ??
      null;
    if (!raw) return null;
    return /^https?:\/\//i.test(raw) ? raw : `${API}/uploads/animals/${raw}`;
  };

  const getApplicantAvatar = (applicant) => {
    const raw = applicant?.avatar?.url ?? applicant?.avatar ?? null;
    if (!raw) return null; // si no hay avatar, no devuelve nada
    return /^https?:\/\//i.test(raw) ? raw : `${API}${raw}`;
  };

  const closeDetail = () => {
    setShowDetail(false);
    setCurrent(null);
    setNotes([]);
    setNoteBody("");
    setNoteError("");
  };

  // -------------- ACCIONES DETALLE
  const onChangeStatus = async (newStatus) => {
    if (!current?._id) return;
    try {
      setSavingStatus(true);
      const data = await fetchJSONRef.current(
        `${API}/adoptions/requests/${current._id}/status`,
        { method: "PATCH", body: { status: newStatus } }
      );
      setCurrent((c) => ({
        ...(c || {}),
        status: newStatus,
        firstResponseAt: data?.data?.firstResponseAt ?? c?.firstResponseAt,
      }));
      setReloadKey((k) => k + 1);
    } catch {
      alert(tr("animals.error_message", "No se pudo actualizar el estado."));
    } finally {
      setSavingStatus(false);
    }
  };

  const onAssign = async () => {
    if (!current?._id) return;
    try {
      setSavingAssign(true);
      const data = await fetchJSONRef.current(
        `${API}/adoptions/requests/${current._id}/assign`,
        { method: "PATCH", body: { userId: assignUserId || null } }
      );
      setCurrent((c) => ({
        ...(c || {}),
        assignedTo: data?.data?.assignedTo || assignUserId || null,
      }));
      setReloadKey((k) => k + 1);
    } catch {
      alert(tr("animals.error_message", "No se pudo asignar la solicitud."));
    } finally {
      setSavingAssign(false);
    }
  };

  const addNote = async () => {
    if (!current?._id) return;
    if (!noteBody.trim()) {
      setNoteError(tr("common.required", "La nota no puede estar vacía"));
      return;
    }
    try {
      setNoteSending(true);
      setNoteError("");
      const data = await fetchJSONRef.current(
        `${API}/adoptions/requests/${current._id}/notes`,
        { method: "POST", body: { body: noteBody } }
      );
      if (!data?.data) throw new Error("Unexpected");
      setNotes((prev) => [data.data, ...prev]);
      setNoteBody("");
    } catch (e) {
      setNoteError(tr("animals.error_message", "No se pudo guardar la nota."));
    } finally {
      setNoteSending(false);
    }
  };

  // -------------- LABEL RESULTADOS
  const totalLabel = useMemo(() => {
    const from = (page - 1) * limit + 1;
    const to = Math.min(page * limit, total);
    return total ? `${from}-${to} ${tr("adopt.total", "de")} ${total}` : "0";
  }, [page, limit, total]);

  // ====== Opciones de estado
  const STATUS_OPTIONS = [
    { value: "new", label: statusLabel("new") },
    { value: "viewed", label: statusLabel("viewed") },
    { value: "in_progress", label: statusLabel("in_progress") },
    { value: "attended", label: statusLabel("attended") },
    { value: "rejected", label: statusLabel("rejected") },
    { value: "archived", label: statusLabel("archived") },
  ];

  return (
    <div className="my-4">
      <style>{`
        .mobile-pager{position:sticky;bottom:0;background:#fff;padding:.5rem;border-top:1px solid rgba(0,0,0,.06);z-index:5;}
        .text-clip{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
        .list-card{border:1px solid rgba(0,0,0,.08);border-radius:10px;background:#fff;padding:14px 16px;margin-bottom:12px;transition:box-shadow .15s ease,border-color .15s ease;cursor:pointer;}
        .list-card:hover{box-shadow:0 6px 16px rgba(0,0,0,.08);border-color:rgba(25,103,210,.25);}
        .list-grid{display:grid;grid-template-columns:56px minmax(180px,1.5fr) minmax(180px,1fr) minmax(220px,1.2fr) minmax(140px,.8fr) auto;align-items:center;column-gap:18px;row-gap:6px;min-width:0;}
        .pet-thumb{width:44px;height:44px;object-fit:cover;border-radius:8px;box-shadow:0 1px 3px rgba(0,0,0,.08);}
        .views-pill{display:inline-block;padding:.25rem .6rem;border-radius:999px;background:#f1f3f5;font-weight:600;font-size:.85rem;}
        .modal-ado-req{max-width:min(1100px,96vw);}
        @media (min-width:768px) and (max-width:1199.98px){.modal-ado-req{max-width:960px;}}
        .modal-ado-req .modal-content{max-height:90vh;}

        /* Fila resaltada del chat activo */
        .request-table tbody tr.chat-active-row,
        .request-table tbody tr.chat-active-row > td{
          background-color:#e8f7ec !important;
        }
        .request-table tbody tr.chat-active-row > td:first-child{
          box-shadow: inset 4px 0 0 #2ecc71;
        }

        /* Modal de chat responsive */
        .chat-modal .modal-content{height:80vh;border-radius:12px;overflow:hidden;}
        @media (max-width:768px){
          .chat-modal .modal-dialog{margin:0;max-width:100%;height:100%;}
          .chat-modal .modal-content{height:100vh;border-radius:0;}
          .chat-modal .modal-body{height:calc(100vh - 60px);}
        }
      `}</style>

      <Row className="mb-3">
        <Col>
          <h3 className="fw-bold">{tr("adopt.requests", "Solicitudes de adopción")}</h3>
        </Col>
      </Row>

      {/* Filtros */}
      <Card className="mb-3">
        <Card.Body>
          <Row className="g-2 align-items-end">
            <Col md={4}>
              <Form.Label>{tr("common.search", "Buscar")}</Form.Label>
              <InputGroup>
                <Form.Control
                  placeholder={tr("filters.searchnamePlaceholder", "Nombre, email, teléfono, mensaje…")}
                  value={q}
                  onChange={(e) => { setQ(e.target.value); setPage(1); }}
                />
                {q && (
                  <Button variant="outline-secondary" onClick={() => setQ("")}>
                    {tr("filters.reset", "Borrar filtros")}
                  </Button>
                )}
              </InputGroup>
            </Col>
            <Col md={3}>
              <Form.Label>{tr("common.status", "Estado")}</Form.Label>
              <Form.Select
                value={status}
                onChange={(e) => { setStatus(e.target.value); setPage(1); }}
              >
                <option value="">{tr("filters.all", "Todos")}</option>
                {STATUS_OPTIONS.map((s) => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </Form.Select>
            </Col>
            <Col md={2}>
              <Form.Label>{tr("common.from", "Desde")}</Form.Label>
              <Form.Control type="date" value={dateFrom} onChange={(e) => { setDateFrom(e.target.value); setPage(1); }} />
            </Col>
            <Col md={2}>
              <Form.Label>{tr("common.to", "Hasta")}</Form.Label>
              <Form.Control type="date" value={dateTo} onChange={(e) => { setDateTo(e.target.value); setPage(1); }} />
            </Col>
            <Col md={1}>
              <Form.Label>{tr("common.limit", "Límite")}</Form.Label>
              <Form.Select value={limit} onChange={(e) => { setLimit(Number(e.target.value)); setPage(1); }}>
                {[10, 20, 50, 100].map((n) => <option key={n} value={n}>{n}</option>)}
              </Form.Select>
            </Col>
          </Row>
        </Card.Body>
      </Card>

      {/* Encabezado + Tabla */}
      <Card className="mb-3">
        <Card.Header className="d-flex justify-content-between align-items-center">
          <div className="small text-muted">{tr("adopt.total", "Resultados")}: {totalLabel}</div>
          <Form.Select style={{ width: 220 }} value={sort} onChange={(e) => { setSort(e.target.value); setPage(1); }}>
            <option value="-createdAt">{tr("filters.sort.newest", "Más recientes")}</option>
            <option value="createdAt">{tr("filters.sort.oldest", "Más antiguas")}</option>
          </Form.Select>
        </Card.Header>

        <Card.Body className="p-3">
          {err && <Alert variant="danger" className="mb-3">{err}</Alert>}

          {loading ? (
            <div className="text-center py-5">
              <Spinner animation="border" />
              <div className="mt-2">{tr("loading.searching", "Buscando...")}</div>
            </div>
          ) : items.length === 0 ? (
            <div className="text-center py-4 text-muted">
              {tr("filters.setFiltersAdmin", "No hay solicitudes con estos filtros.")}
            </div>
          ) : (
            <div>
              {/* Desktop / Tablet (≥ md): TABLA */}
              <div className="d-none d-md-block">
                <div className="table-responsive">
                  <table className="table align-middle request-table">
                    <thead>
                      <tr>
                        <th style={{ width: 64 }}>#</th>
                        <th>{tr("pet.title", "Mascota")}</th>
                        <th style={{ width: 160 }}>{tr("common.date", "Fecha")}</th>
                        <th style={{ width: 140 }}>{tr("common.status", "Estado")}</th>
                        <th>{tr("profile.title", "Solicitante")}</th>
                        <th style={{ width: 180 }}>{tr("profile.assigned_to", "Asignado")}</th>
                        <th style={{ width: 120 }}>{tr("pet.views", "Vistas")}</th>
                        <th style={{ width: 180 }}></th>
                      </tr>
                    </thead>
                    <tbody>
                      {items.map((r, idx) => {
                        const isActiveChat = activeChat?.requestId === r._id;
                        return (
                          <tr key={r._id} className={isActiveChat ? "chat-active-row" : ""}>
                            <td className="text-muted fw-semibold">
                              #{(page - 1) * limit + idx + 1}
                            </td>

                            {/* Mascota */}
                            <td>
                              <div className="d-flex align-items-center gap-2">
                                {getPetThumb(r?.pet) && (
                                  <img
                                    src={getPetThumb(r.pet)}
                                    alt={r?.pet?.name || "pet"}
                                    className="pet-thumb"
                                  />
                                )}
                                <div className="min-w-0">
                                  <div className="fw-semibold text-truncate">
                                    {r?.pet?.name || tr("pet.notFound", "Mascota")}
                                  </div>
                                </div>
                              </div>
                            </td>

                            {/* Fecha */}
                            <td className="text-muted small">{fmtDate(r.createdAt)}</td>

                            {/* Estado */}
                            <td>{statusBadge(r.status)}</td>

                            {/* Solicitante */}
                            <td>
                              <div className="d-flex align-items-center gap-2">
                                {getApplicantAvatar(r?.applicant) ? (
                                  <img
                                    src={getApplicantAvatar(r.applicant)}
                                    alt={r?.applicant?.full_name || "avatar"}
                                    className="rounded-circle"
                                    style={{ width: 60, height: 60, objectFit: "cover" }}
                                  />
                                ) : (
                                  <span
                                    className="rounded-circle"
                                    style={{ width: 60, height: 60, background: "transparent" }}
                                  />
                                )}

                                <div className="min-w-0">
                                  <div className="fw-semibold text-truncate">
                                    {r?.applicant?.full_name || "-"}
                                  </div>
                                  <div className="small text-muted text-truncate">
                                    {r?.applicant?.email || "-"}{" "}
                                    {r?.applicant?.phone ? ` · ${r.applicant.phone}` : ""}
                                  </div>
                                </div>
                              </div>
                            </td>

                            {/* Asignado */}
                            <td className="small text-truncate">
                              {r?.assignedTo?.name ||
                                r?.assignedTo?.email ||
                                r?.assignedTo ||
                                tr("common.no_assigned", "Sin asignar")}
                            </td>

                            {/* Vistas */}
                            <td>
                              <span className="views-chip">
                                👁 <strong>{r?.counters?.views ?? 0}</strong>
                              </span>
                            </td>

                            {/* Acción */}
                            <td className="text-end">
                              <Button
                                size="sm"
                                variant="primary"
                                className="me-2"
                                onClick={() => openDetail(r._id)}
                              >
                                {tr("filters.viewData", "Ver detalle")}
                              </Button>
                              <Button
                                size="sm"
                                variant={isActiveChat ? "success" : "outline-success"}
                                onClick={() =>
                                  setActiveChat({
                                    requestId: r._id,
                                    applicantId: r.applicant?._id,
                                    applicantName: r.applicant?.full_name,
                                    petName: r.pet?.name,
                                  })
                                }
                              >
                                💬 Chat
                              </Button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Mobile (< md): CARDS */}
              <div className="d-md-none">
                <Row xs={1} className="g-2">
                  {items.map((r, idx) => {
                    const isActiveChat = activeChat?.requestId === r._id;
                    return (
                      <Col key={r._id}>
                        <Card className={`request-card ${isActiveChat ? "active" : ""}`}>
                          <Card.Body className="p-3">
                            <div className="d-flex align-items-center justify-content-between gap-2">
                              <div className="d-flex align-items-center gap-2">
                                <div className="text-muted small">
                                  #{(page - 1) * limit + idx + 1}
                                </div>
                                {getPetThumb(r?.pet) && (
                                  <img
                                    src={getPetThumb(r.pet)}
                                    alt={r?.pet?.name || "pet"}
                                    className="pet-thumb"
                                  />
                                )}
                                <div className="min-w-0">
                                  <div className="fw-semibold text-truncate">
                                    {r?.pet?.name || tr("pet.notFound", "Mascota")}
                                  </div>
                                  <div className="text-muted small">
                                    {fmtDate(r.createdAt)}
                                  </div>
                                </div>
                              </div>
                              <div>{statusBadge(r.status)}</div>
                            </div>

                            <hr className="my-3" />

                            <div className="d-flex align-items-start gap-3">
                              {getApplicantAvatar(r?.applicant) ? (
                                <img
                                  src={getApplicantAvatar(r.applicant)}
                                  alt={r?.applicant?.full_name || "avatar"}
                                  className="rounded-circle"
                                  style={{ width: 40, height: 40, objectFit: "cover" }}
                                />
                              ) : (
                                <span
                                  className="rounded-circle"
                                  style={{ width: 40, height: 40, background: "transparent" }}
                                />
                              )}

                              <div className="min-w-0">
                                <div className="fw-semibold text-truncate">
                                  {r?.applicant?.full_name || "-"}
                                </div>
                                <div className="small text-muted text-truncate">
                                  {r?.applicant?.email || "-"}
                                </div>
                                <div className="small text-muted">
                                  {r?.applicant?.phone || "-"}
                                </div>
                                <div className="small mt-1 text-truncate">
                                  <span className="text-muted">
                                    {tr("profile.assigned_to", "Asignado")}:
                                  </span>{" "}
                                  {r?.assignedTo?.name ||
                                    r?.assignedTo?.email ||
                                    r?.assignedTo ||
                                    tr("common.no_assigned", "Sin asignar")}
                                </div>
                              </div>
                            </div>

                            <div className="d-flex align-items-center justify-content-between mt-3">
                              <span className="views-chip">
                                👁 <strong>{r?.counters?.views ?? 0}</strong>
                                <span className="text-muted ms-1">{tr("pet.views", "vistas")}</span>
                              </span>
                              <div>
                                <Button
                                  size="sm"
                                  variant="primary"
                                  className="me-2"
                                  onClick={() => openDetail(r._id)}
                                >
                                  {tr("filters.viewData", "Ver detalle")}
                                </Button>
                                <Button
                                  size="sm"
                                  variant={isActiveChat ? "success" : "outline-success"}
                                  onClick={() =>
                                    setActiveChat({
                                      requestId: r._id,
                                      applicantId: r.applicant?._id,
                                      applicantName: r.applicant?.full_name,
                                      petName: r.pet?.name,
                                    })
                                  }
                                >
                                  💬 Chat
                                </Button>
                              </div>
                            </div>
                          </Card.Body>
                        </Card>
                      </Col>
                    );
                  })}
                </Row>
              </div>
            </div>
          )}
        </Card.Body>

        {/* Paginación */}
        {!loading && pages > 1 && (
          <>
            {/* Escritorio */}
            <Card.Footer className="d-none d-lg-flex justify-content-center">
              <Pagination className="mb-0">
                <Pagination.First disabled={page === 1} onClick={() => setPage(1)} />
                <Pagination.Prev disabled={page === 1} onClick={() => setPage(p => Math.max(1, p - 1))} />
                {Array.from({ length: pages }, (_, i) => i + 1)
                  .slice(Math.max(0, page - 3), Math.min(pages, page + 2))
                  .map((p) => (
                    <Pagination.Item key={p} active={p === page} onClick={() => setPage(p)}>
                      {p}
                    </Pagination.Item>
                  ))}
                <Pagination.Next disabled={page === pages} onClick={() => setPage(p => Math.min(pages, p + 1))} />
                <Pagination.Last disabled={page === pages} onClick={() => setPage(pages)} />
              </Pagination>
            </Card.Footer>

            {/* Móvil/Tablet */}
            <div className="mobile-pager d-lg-none">
              <Pagination className="justify-content-center mb-0">
                <Pagination.Prev disabled={page === 1} onClick={() => setPage(p => Math.max(1, p - 1))} />
                <Pagination.Item active>{page}</Pagination.Item>
                <Pagination.Next disabled={page === pages} onClick={() => setPage(p => Math.min(pages, p + 1))} />
              </Pagination>
            </div>
          </>
        )}
      </Card>

      {/* Modal Detalle */}
      <Modal
        show={showDetail}
        onHide={closeDetail}
        centered
        scrollable
        size="xl"
        dialogClassName="modal-ado-req"
      >
        <Modal.Header closeButton>
          <Modal.Title>{tr("filters.viewData", "Detalle de solicitud")}</Modal.Title>
        </Modal.Header>

        <Modal.Body>
          {detailLoading ? (
            <div className="text-center py-5">
              <Spinner animation="border" />
            </div>
          ) : detailError ? (
            <Alert variant="danger">{detailError}</Alert>
          ) : !current ? null : (
            <Row className="gy-3">
              {/* Columna izquierda: datos de solicitud */}
              <Col md={7}>
                <Card className="h-100">
                  <Card.Body>
                    {/* Solicitante con avatar */}
                    <h6 className="fw-semibold">{tr("profile.title", "Solicitante")}</h6>
                    <div className="small mb-3 d-flex align-items-center gap-3 flex-wrap">
                      {getApplicantAvatar(current?.applicant) ? (
                        <img
                          src={getApplicantAvatar(current.applicant)}
                          alt={current?.applicant?.full_name || "avatar"}
                          className="rounded-circle"
                          style={{ width: 180, height: 180, objectFit: "cover" }}
                        />
                      ) : (
                        <div className="rounded-circle" />
                      )}

                      <div>
                        <div>
                          {tr("form.name", "Nombre")}: {current?.applicant?.full_name || "-"}
                        </div>
                        <div>
                          {tr("form.email", "Email")}: {current?.applicant?.email || "-"}
                        </div>
                        <div>
                          {tr("form.phone", "Teléfono")}: {current?.applicant?.phone || "-"}
                        </div>
                        <div>
                          {tr("pet.gender", "Idioma")}: {(current?.applicant?.lang || "-").toUpperCase()}
                        </div>
                        <div>
                          {tr("register.registered", "Usuario registrado")}:{" "}
                          {current?.applicant?.user ? (
                            <Badge bg="success">{tr("general.yes", "Sí")}</Badge>
                          ) : (
                            <Badge bg="secondary">{tr("general.no", "No")}</Badge>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Mensaje del solicitante */}
                    {current?.applicant?.message && (
                      <div className="mb-3">
                        <h6 className="fw-semibold">{tr("form.message", "Mensaje")}</h6>
                        <div className="small text-muted" style={{ whiteSpace: "pre-wrap" }}>
                          {current.applicant.message}
                        </div>
                      </div>
                    )}

                    {/* Consentimiento */}
                    <h6 className="fw-semibold">{tr("privacy.consent", "Consentimiento")}</h6>
                    <div className="small mb-3">
                      {tr("privacy.accepted", "Aceptado")}:{" "}
                      {current?.consent?.accepted ? (
                        <Badge bg="success">{tr("general.yes", "Sí")}</Badge>
                      ) : (
                        <Badge bg="danger">{tr("general.no", "No")}</Badge>
                      )}{" "}
                      {current?.consent?.at && <>({fmtDate(current.consent.at)})</>}
                    </div>

                    <hr />

                    {/* Bloque mascota + fechas */}
                    <div className="d-flex flex-wrap justify-content-between align-items-start mb-2">
                      <div className="d-flex align-items-center gap-3 flex-grow-1">
                        {getPetThumb(current?.pet) ? (
                          <img
                            src={getPetThumb(current.pet)}
                            alt={current?.pet?.name || "pet"}
                            style={{ width: 64, height: 64, objectFit: "cover", borderRadius: 8 }}
                          />
                        ) : (
                          <div style={{ width: 64, height: 64, borderRadius: 8 }} />
                        )}

                        <div>
                          <div className="mb-1">{statusBadge(current.status)}</div>
                          <h5 className="mb-0">
                            {current?.pet?.name || tr("pet.notFound", "Mascota")}
                          </h5>
                          <div className="text-muted small">ID: {current._id}</div>
                        </div>
                      </div>

                      {/* Fechas */}
                      <div className="small text-end ms-auto mt-3 mt-md-0 w-100 w-md-auto">
                        <div>
                          {tr("register.success_update", "Creada")}: <strong>{fmtDate(current.createdAt)}</strong>
                        </div>
                        <div>
                          {tr("common.firstView", "Primera vista")}: <strong>{fmtDate(current.firstViewedAt)}</strong>
                        </div>
                        <div>
                          {tr("common.firstResponse", "Primera respuesta")}: <strong>{fmtDate(current.firstResponseAt)}</strong>
                        </div>
                        <div>
                          {tr("pet.views", "Visualizaciones")}:{" "}
                          <Badge bg="light" text="dark">{current?.counters?.views ?? 0}</Badge>
                        </div>
                      </div>
                    </div>
                  </Card.Body>
                </Card>
              </Col>

              {/* Columna derecha: gestión y notas */}
              <Col md={5}>
                <Card className="mb-3">
                  <Card.Body>
                    <h6 className="fw-semibold mb-2">{tr("navbar.settings", "Gestión")}</h6>
                    <Form.Group className="mb-3">
                      <Form.Label className="small">{tr("common.status", "Estado")}</Form.Label>
                      <InputGroup>
                        <Form.Select
                          value={current.status}
                          onChange={(e) => onChangeStatus(e.target.value)}
                          disabled={savingStatus}
                        >
                          {STATUS_OPTIONS.map((o) => (
                            <option key={o.value} value={o.value}>{o.label}</option>
                          ))}
                        </Form.Select>
                      </InputGroup>
                    </Form.Group>

                    <Form.Group>
                      <Form.Label className="small">{tr("profile.manager_name", "Asignar a (userId)")}</Form.Label>
                      <InputGroup>
                        <Form.Control
                          placeholder={tr("profile.manager_name", "ID de usuario (staff)")}
                          value={assignUserId}
                          onChange={(e) => setAssignUserId(e.target.value)}
                        />
                        <Button variant="outline-primary" onClick={onAssign} disabled={savingAssign}>
                          {savingAssign ? <Spinner size="sm" animation="border" /> : tr("animals.assign", "Asignar")}
                        </Button>
                      </InputGroup>
                    </Form.Group>
                  </Card.Body>
                </Card>

                <Card>
                  <Card.Body>
                    <h6 className="fw-semibold mb-2">{tr("filters.notes", "Notas internas")}</h6>
                    {noteError && <Alert variant="danger">{noteError}</Alert>}
                    <InputGroup className="mb-2">
                      <Form.Control
                        as="textarea"
                        rows={2}
                        placeholder={tr("filters.notePlaceholder", "Escribe una nota interna…")}
                        value={noteBody}
                        onChange={(e) => setNoteBody(e.target.value)}
                      />
                    </InputGroup>
                    <div className="d-grid mb-3">
                      <Button onClick={addNote} disabled={noteSending}>
                        {noteSending ? <Spinner size="sm" animation="border" /> : tr("notes.save", "Guardar nota")}
                      </Button>
                    </div>
                    <div className="small">
                      {notes.length === 0 ? (
                        <div className="text-muted">{tr("filters.noNotes", "Sin notas todavía.")}</div>
                      ) : (
                        notes.map((n) => (
                          <div key={n._id} className="mb-3">
                            <div className="d-flex justify-content-between">
                              <div className="fw-semibold">
                                {n?.author?.name || n?.author?.email || tr("common.unknown", "Usuario")}
                              </div>
                              <div className="text-muted">{fmtDate(n?.createdAt)}</div>
                            </div>
                            <div className="text-muted" style={{ whiteSpace: "pre-wrap" }}>{n?.body}</div>
                          </div>
                        ))
                      )}
                    </div>
                  </Card.Body>
                </Card>
              </Col>
            </Row>
          )}
        </Modal.Body>

        <Modal.Footer>
          <Button variant="secondary" onClick={closeDetail}>
            {tr("common.close", "Cerrar")}
          </Button>
        </Modal.Footer>
      </Modal>

      {/* Modal de Chat */}
      <Modal
        show={!!activeChat}
        onHide={() => setActiveChat(null)}
        centered
        size="lg"
        dialogClassName="chat-modal"
      >
        <Modal.Header closeButton>
          <Modal.Title>
            💬 {tr("adopt.chat_with", "Chat con")}{" "}
            {activeChat?.applicantName || tr("adopt.applicant", "solicitante")}
            {activeChat?.petName ? ` – ${activeChat.petName}` : ""}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body style={{ height: "70vh", overflow: "hidden" }}>
          {activeChat ? (
            <ChatBox
              requestId={activeChat.requestId}
              applicantId={activeChat.applicantId}
              fetchJSON={fetchJSONRef.current}
              API={API}
              onClose={() => setActiveChat(null)}
            />
          ) : (
            <div className="text-center text-muted py-5">
              {tr("adopt.no_chat", "No se pudo cargar el chat.")}
            </div>
          )}
        </Modal.Body>
      </Modal>

      <footer className="text-center mt-3 small">
        © {new Date().getFullYear()} Azoopta. Todos los derechos reservados.
      </footer>
    </div>
  );
};

export default AdoptionRequestsPage;
