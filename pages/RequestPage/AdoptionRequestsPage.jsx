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
import { useToast } from "../../src/customHooks/useToast";
import { useAuthFetchJSON } from "../../src/customHooks/useAuthFetchJSON";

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
      pet?.images?.[0]?.url ?? // objeto { url }
      pet?.images?.[0] ?? // string
      pet?.imageUrl ?? // otros posibles campos
      pet?.photoUrl ??
      null;

    if (!raw) return null;

    // si ya es absoluta, la devolvemos; si no, la montamos como en Top
    if (/^https?:\/\//i.test(raw)) return raw;
    return `${API}/uploads/animals/${raw}`;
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

  // ====== Opciones de estado para el selector (i18n)
  const STATUS_OPTIONS = [
    { value: "new", label: statusLabel("new") },
    { value: "viewed", label: statusLabel("viewed") },
    { value: "in_progress", label: statusLabel("in_progress") },
    { value: "attended", label: statusLabel("attended") },
    { value: "rejected", label: statusLabel("rejected") },
    { value: "archived", label: statusLabel("archived") },
  ];

  return (
    <div className=" my-4">
      {/* estilos mínimos para UX móvil/tablet */}
      <style>{`
        .mobile-pager{position:sticky;bottom:0;background:#fff;padding:.5rem;border-top:1px solid rgba(0,0,0,.06);z-index:5;}
        .text-clip{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
        @media (min-width:992px){
          .list-card{border:1px solid rgba(0,0,0,.08);border-radius:12px;background:#fff;padding:12px 14px;margin-bottom:12px;transition:box-shadow .15s ease,border-color .15s ease,transform .05s ease;cursor:pointer;overflow:hidden;}
          .list-card:hover{box-shadow:0 6px 18px rgba(0,0,0,.06);border-color:rgba(25,103,210,.25);}
          .list-grid{display:grid;grid-template-columns:56px minmax(180px,1.2fr) minmax(180px,1fr) minmax(220px,1.2fr) minmax(160px,.9fr) auto;align-items:center;column-gap:16px;row-gap:6px;min-width:0;}
        }
          /* thumbnail mascota */
        .pet-thumb{
          width: 40px;
          height: 40px;
          object-fit: cover;
          border-radius: 8px; /* pon 50% si la quieres circular */
          box-shadow: 0 1px 3px rgba(0,0,0,.08);
          flex: 0 0 40px;
        }
        @media (min-width: 992px){
          .pet-thumb{ width: 44px; height: 44px; }
        }
/* Más ancha en tablet, y limitar a viewport */
.modal-ado-req {
  max-width: min(1100px, 96vw);
}

/* Fuerza un ancho generoso entre 768px y 1199px (tablets) */
@media (min-width: 768px) and (max-width: 1199.98px) {
  .modal-ado-req {
    max-width: 960px;      /* ajusta a tu gusto: 880–1024px */
  }
}

/* Opcional: que el body tenga altura útil y scrollee mejor */
.modal-ado-req .modal-content {
  max-height: 90vh;
}

      `}</style>

      <Row className="mb-3">
        <Col>
          <h3 className="fw-bold">
            {tr("adopt.requests", "Solicitudes de adopción")}
          </h3>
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
                  placeholder={tr(
                    "filters.searchnamePlaceholder",
                    "Nombre, email, teléfono, mensaje…"
                  )}
                  value={q}
                  onChange={(e) => {
                    setQ(e.target.value);
                    setPage(1);
                  }}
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
                onChange={(e) => {
                  setStatus(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">{tr("filters.all", "Todos")}</option>
                {STATUS_OPTIONS.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </Form.Select>
            </Col>
            <Col md={2}>
              <Form.Label>{tr("common.from", "Desde")}</Form.Label>
              <Form.Control
                type="date"
                value={dateFrom}
                onChange={(e) => {
                  setDateFrom(e.target.value);
                  setPage(1);
                }}
              />
            </Col>
            <Col md={2}>
              <Form.Label>{tr("common.to", "Hasta")}</Form.Label>
              <Form.Control
                type="date"
                value={dateTo}
                onChange={(e) => {
                  setDateTo(e.target.value);
                  setPage(1);
                }}
              />
            </Col>
            <Col md={1}>
              <Form.Label>{tr("common.limit", "Límite")}</Form.Label>
              <Form.Select
                value={limit}
                onChange={(e) => {
                  setLimit(Number(e.target.value));
                  setPage(1);
                }}
              >
                {[10, 20, 50, 100].map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </Form.Select>
            </Col>
          </Row>
        </Card.Body>
      </Card>

      {/* Encabezado de orden y contador */}
      <Card className="mb-3">
        <Card.Header className="d-flex justify-content-between align-items-center">
          <div className="small text-muted">
            {tr("adopt.total", "Resultados")}:{" "}
            {total
              ? `${(page - 1) * limit + 1}-${Math.min(
                  page * limit,
                  total
                )} ${tr("adopt.total", "de")} ${total}`
              : "0"}
          </div>
          <Form.Select
            style={{ width: 220 }}
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setPage(1);
            }}
          >
            <option value="-createdAt">
              {tr("filters.sort.newest", "Más recientes")}
            </option>
            <option value="createdAt">
              {tr("filters.sort.oldest", "Más antiguas")}
            </option>
          </Form.Select>
        </Card.Header>

        <Card.Body className="p-3">
          {err && (
            <Alert variant="danger" className="mb-3">
              {err}
            </Alert>
          )}

          {loading ? (
            <div className="text-center py-5">
              <Spinner animation="border" />
              <div className="mt-2">
                {tr("loading.searching", "Buscando...")}
              </div>
            </div>
          ) : items.length === 0 ? (
            <div className="text-center py-4 text-muted">
              {tr(
                "filters.setFiltersAdmin",
                "No hay solicitudes con estos filtros."
              )}
            </div>
          ) : (
            <>
              {/* === DESKTOP (lg+) → LISTA === */}
              <div className="d-none d-lg-block">
                {items.map((r, idx) => (
                  <div
                    key={r._id}
                    className="list-card"
                    onClick={() => openDetail(r._id)}
                  >
                    <div className="list-grid">
                      <div className="mono text-muted">
                        #{(page - 1) * limit + idx + 1}
                      </div>

                      {/* Pet + estado + fecha con thumbnail */}
                      <div className="min-w-0">
                        <div className="d-flex align-items-center gap-2">
                          {getPetThumb(r?.pet) && (
                            <img
                              src={getPetThumb(r?.pet)}
                              alt={r?.pet?.name || "pet"}
                              className="pet-thumb"
                              loading="lazy"
                              onClick={(e) => e.stopPropagation()}
                            />
                          )}
                          <div className="min-w-0">
                            <div className="d-flex align-items-center gap-2">
                              <div className="fw-semibold h6 mb-0 text-clip">
                                {r?.pet?.name || tr("pet.notFound", "Mascota")}
                              </div>
                              {statusBadge(r.status)}
                            </div>
                            <div className="text-muted meta">
                              {fmtDate(r.createdAt)}
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="min-w-0">
                        <div className="fw-semibold text-clip">
                          {r?.applicant?.full_name || "-"}
                        </div>
                        <div className="meta d-flex align-items-center gap-2">
                          {r?.applicant?.lang && (
                            <span>{r.applicant.lang.toUpperCase()}</span>
                          )}
                          <Badge
                            bg={r?.applicant?.user ? "success" : "secondary"}
                          >
                            {r?.applicant?.user
                              ? tr("common.registered_user", "Registrado")
                              : tr("common.unregistered_user", "No registrado")}
                          </Badge>
                        </div>
                      </div>

                      <div className="min-w-0 small">
                        <div className="text-clip">
                          <span className="text-muted">Email:</span>{" "}
                          {r?.applicant?.email ? (
                            <a
                              href={`mailto:${r.applicant.email}`}
                              onClick={(e) => e.stopPropagation()}
                            >
                              {r.applicant.email}
                            </a>
                          ) : (
                            "-"
                          )}
                        </div>
                        <div className="text-clip">
                          <span className="text-muted">
                            {tr("form.phone", "Teléfono")}:
                          </span>{" "}
                          {r?.applicant?.phone ? (
                            <a
                              href={`tel:${r.applicant.phone}`}
                              onClick={(e) => e.stopPropagation()}
                            >
                              {r.applicant.phone}
                            </a>
                          ) : (
                            "-"
                          )}
                        </div>
                      </div>

                      <div className="min-w-0 text-clip">
                        <span className="text-muted">
                          {tr("profile.edit", "Asignado")}:
                        </span>{" "}
                        {r?.assignedTo?.name ||
                          r?.assignedTo?.email ||
                          r?.assignedTo ||
                          "-"}
                      </div>

                      <div className="d-flex align-items-center justify-content-end gap-2">
                        <Badge bg="light" text="dark" className="px-2">
                          {r?.counters?.views ?? 0}
                        </Badge>
                        <Button
                          size="sm"
                          variant="outline-primary"
                          onClick={(e) => {
                            e.stopPropagation();
                            openDetail(r._id);
                          }}
                        >
                          {tr("filters.viewData", "Ver detalle")}
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* === MOBILE/TABLET (xs–md–lg<992) → CARDS === */}
              <div className="d-lg-none">
                <Row xs={1} className="g-2">
                  {items.map((r, idx) => (
                    <Col key={r._id}>
                      <Card
                        className="h-100 shadow-sm p-0"
                        onClick={() => openDetail(r._id)}
                      >
                        <Card.Body className="p-0">
                          <div className="d-flex justify-content-between align-items-start">
                            <div className="pe-2">
                              <div className="text-muted small">
                                #{(page - 1) * limit + idx + 1}
                              </div>
                              <div className="fw-semibold h6 mb-1 text-clip d-flex align-items-center gap-2">
                                {r?.pet?.name || tr("pet.notFound", "Mascota")}
                                {getPetThumb(r?.pet) && (
                                  <img
                                    src={getPetThumb(r?.pet)}
                                    alt={r?.pet?.name || "pet"}
                                    className="pet-thumb"
                                    loading="lazy"
                                    onClick={(e) => e.stopPropagation()}
                                  />
                                )}
                              </div>
                              <div className="text-muted small">
                                {fmtDate(r.createdAt)}
                              </div>
                            </div>
                            <div className="ms-2 flex-shrink-0">
                              {statusBadge(r.status)}
                            </div>
                          </div>

                          <hr />

                          <div className="mb-2">
                            <div className="small text-muted">
                              {tr("adopt.full_name", "Solicitante")}
                            </div>
                            <div className="fw-semibold text-clip">
                              {r?.applicant?.full_name || "-"}
                            </div>
                            <div className="text-muted small">
                              {r?.applicant?.lang?.toUpperCase() || ""}
                              {r?.applicant?.user ? (
                                <Badge bg="success" className="ms-2">
                                  {tr("register.yes", "Sí")}
                                </Badge>
                              ) : (
                                <Badge bg="secondary" className="ms-2">
                                  {tr("register.no", "No")}
                                </Badge>
                              )}
                            </div>
                          </div>

                          <div className="mb-2 small">
                            {r?.applicant?.email && (
                              <div className="text-clip">
                                <a
                                  href={`mailto:${r.applicant.email}`}
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  {r.applicant.email}
                                </a>
                              </div>
                            )}
                            {r?.applicant?.phone && (
                              <div className="text-clip">
                                <a
                                  href={`tel:${r.applicant.phone}`}
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  {r.applicant.phone}
                                </a>
                              </div>
                            )}
                          </div>

                          <div className="d-flex align-items-center justify-content-around">
                            <div className="small text-clip">
                              {r?.assignedTo ? (
                                <>
                                  <span className="text-muted">
                                    {t("profile.assigned_to", "Asignado")}:
                                  </span>{" "}
                                  {r?.assignedTo?.name ||
                                    r?.assignedTo?.email ||
                                    r?.assignedTo}
                                </>
                              ) : (
                                <span className="text-muted">
                                  {t("common.no_assigned", "Sin asignar")}
                                </span>
                              )}
                            </div>

                            <div>
                              <span className="text-muted">
                                {tr("pet.views", "Visualizaciones")}:
                              </span>{" "}
                              <Badge bg="light" text="dark">
                                {r?.counters?.views ?? 0}
                              </Badge>
                            </div>
                          </div>
                        </Card.Body>

                        <Card.Footer className="bg-transparent border-0 pt-0">
                          <div className="d-grid gap-2">
                            <Button
                              size="sm"
                              variant="primary"
                              onClick={(e) => {
                                e.stopPropagation();
                                openDetail(r._id);
                              }}
                            >
                              {tr("filters.viewData", "Ver detalle")}
                            </Button>
                          </div>
                        </Card.Footer>
                      </Card>
                    </Col>
                  ))}
                </Row>
              </div>
            </>
          )}
        </Card.Body>

        {/* Paginación */}
        {!loading && pages > 1 && (
          <>
            {/* Escritorio */}
            <Card.Footer className="d-none d-lg-flex justify-content-center">
              <Pagination className="mb-0">
                <Pagination.First
                  disabled={page === 1}
                  onClick={() => setPage(1)}
                />
                <Pagination.Prev
                  disabled={page === 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                />
                {Array.from({ length: pages }, (_, i) => i + 1)
                  .slice(Math.max(0, page - 3), Math.min(pages, page + 2))
                  .map((p) => (
                    <Pagination.Item
                      key={p}
                      active={p === page}
                      onClick={() => setPage(p)}
                    >
                      {p}
                    </Pagination.Item>
                  ))}
                <Pagination.Next
                  disabled={page === pages}
                  onClick={() => setPage((p) => Math.min(pages, p + 1))}
                />
                <Pagination.Last
                  disabled={page === pages}
                  onClick={() => setPage(pages)}
                />
              </Pagination>
            </Card.Footer>

            {/* Móvil/Tablet */}
            <div className="mobile-pager d-lg-none">
              <Pagination className="justify-content-center mb-0">
                <Pagination.Prev
                  disabled={page === 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                />
                <Pagination.Item active>{page}</Pagination.Item>
                <Pagination.Next
                  disabled={page === pages}
                  onClick={() => setPage((p) => Math.min(pages, p + 1))}
                />
              </Pagination>
            </div>
          </>
        )}
      </Card>

      {/* MODAL DETALLE */}
     <Modal
  show={showDetail}
  onHide={closeDetail}
  centered
  scrollable
  size="xl"
  dialogClassName="modal-ado-req"
>

        <Modal.Header closeButton>
          <Modal.Title>
            {tr("filters.viewData", "Detalle de solicitud")}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {detailLoading ? (
            <div className="text-center py-5">
              <Spinner animation="border" />
            </div>
          ) : detailError ? (
            <Alert variant="danger">{detailError}</Alert>
          ) : !current ? null : (
            <>
              <Row className="gy-3">
                <Col md={7}>
                  <Card className="h-100">
                    <Card.Body>
                      <div className="d-flex justify-content-between align-items-start">
                        <div>
                          <div className="mb-1">
                            {statusBadge(current.status)}
                          </div>
                          <div className="h5 mb-0">
                            {current?.pet?.name ||
                              tr("pet.notFound", "Mascota")}
                          </div>
                          <div className="text-muted small">
                            ID: {current._id}
                          </div>
                        </div>
                        <div className="text-end small">
                          <div>
                            {tr("register.success_update", "Creada")}:{" "}
                            <strong>{fmtDate(current.createdAt)}</strong>
                          </div>
                          <div>
                            {tr("common.firstView", "Primera vista")}:{" "}
                            <strong>{fmtDate(current.firstViewedAt)}</strong>
                          </div>
                          <div>
                            {tr("common.firstResponse", "Primera respuesta")}:{" "}
                            <strong>{fmtDate(current.firstResponseAt)}</strong>
                          </div>
                          <div>
                            {tr("pet.views", "Visualizaciones")}:{" "}
                            <Badge bg="light" text="dark">
                              {current?.counters?.views ?? 0}
                            </Badge>
                          </div>
                        </div>
                      </div>

                      <hr />

                      <div className="mb-3">
                        <div className="fw-semibold">
                          {tr("profile.title", "Solicitante")}
                        </div>
                        <div className="small">
                          <div>
                            {tr("form.name", "Nombre")}:{" "}
                            {current?.applicant?.full_name || "-"}
                          </div>
                          <div>
                            {tr("form.email", "Email")}:{" "}
                            {current?.applicant?.email || "-"}
                          </div>
                          <div>
                            {tr("form.phone", "Teléfono")}:{" "}
                            {current?.applicant?.phone || "-"}
                          </div>
                          <div>
                            {tr("pet.gender", "Idioma")}:{" "}
                            {(current?.applicant?.lang || "-").toUpperCase()}
                          </div>
                          <div>
                            {tr("register.registered", "Usuario registrado")}:{" "}
                            {current?.applicant?.user ? (
                              <Badge bg="success">
                                {tr("general.yes", "Sí")}
                              </Badge>
                            ) : (
                              <Badge bg="secondary">
                                {tr("general.no", "No")}
                              </Badge>
                            )}
                          </div>
                        </div>
                      </div>

                      {current?.applicant?.message && (
                        <div className="mb-3">
                          <div className="fw-semibold">
                            {tr("form.message", "Mensaje")}
                          </div>
                          <div
                            className="small text-muted"
                            style={{ whiteSpace: "pre-wrap" }}
                          >
                            {current.applicant.message}
                          </div>
                        </div>
                      )}

                      <div className="mb-3">
                        <div className="fw-semibold">
                          {tr("privacy.consent", "Consentimiento")}
                        </div>
                        <div className="small">
                          {tr("privacy.accepted", "Aceptado")}:{" "}
                          {current?.consent?.accepted ? (
                            <Badge bg="success">
                              {tr("general.yes", "Sí")}
                            </Badge>
                          ) : (
                            <Badge bg="danger">{tr("general.no", "No")}</Badge>
                          )}{" "}
                          {current?.consent?.at && (
                            <>({fmtDate(current.consent.at)})</>
                          )}
                        </div>
                      </div>

                      <div className="mb-3">
                        <div className="fw-semibold">
                          {tr("profile.location", "Meta")}
                        </div>
                        <div className="small">
                          <div>IP: {current?.meta?.ip || "-"}</div>
                          <div>
                            User-Agent:{" "}
                            <span className="text-break">
                              {current?.meta?.userAgent || "-"}
                            </span>
                          </div>
                          <div>
                            Referer:{" "}
                            <span className="text-break">
                              {current?.meta?.referer || "-"}
                            </span>
                          </div>
                          <div>
                            {tr("locationSearch.initialLocation", "Origen")}:{" "}
                            {current?.meta?.source || "-"}
                          </div>
                        </div>
                      </div>
                    </Card.Body>
                  </Card>
                </Col>

                <Col md={5}>
                  <Card className="mb-3">
                    <Card.Body>
                      <div className="fw-semibold mb-2">
                        {tr("navbar.settings", "Gestión")}
                      </div>

                      <Form.Group className="mb-2">
                        <Form.Label className="small">
                          {tr("common.status", "Estado")}
                        </Form.Label>
                        <InputGroup>
                          <Form.Select
                            value={current.status}
                            onChange={(e) => onChangeStatus(e.target.value)}
                            disabled={savingStatus}
                          >
                            {STATUS_OPTIONS.map((o) => (
                              <option key={o.value} value={o.value}>
                                {o.label}
                              </option>
                            ))}
                          </Form.Select>
                          <Button
                            variant="outline-success"
                            disabled={savingStatus}
                            onClick={() => onChangeStatus("attended")}
                          >
                            {savingStatus ? (
                              <Spinner size="sm" animation="border" />
                            ) : (
                              tr("common.confirm", "Marcar atendida")
                            )}
                          </Button>
                        </InputGroup>
                      </Form.Group>

                      <Form.Group>
                        <Form.Label className="small">
                          {tr("profile.manager_name", "Asignar a (userId)")}
                        </Form.Label>
                        <InputGroup>
                          <Form.Control
                            placeholder={tr(
                              "profile.manager_name",
                              "ID de usuario (staff)"
                            )}
                            value={assignUserId}
                            onChange={(e) => setAssignUserId(e.target.value)}
                          />
                          <Button
                            variant="outline-primary"
                            onClick={onAssign}
                            disabled={savingAssign}
                          >
                            {savingAssign ? (
                              <Spinner size="sm" animation="border" />
                            ) : (
                              tr("animals.save", "Asignar")
                            )}
                          </Button>
                        </InputGroup>
                        <div className="small text-muted mt-1">
                          {tr(
                            "common.hint",
                            "* Sustituye por un selector de staff si tienes un endpoint (p. ej. /entity/staff)."
                          )}
                        </div>
                      </Form.Group>
                    </Card.Body>
                  </Card>

                  <Card>
                    <Card.Body>
                      <div className="fw-semibold mb-2">
                        {tr("filters.notes", "Notas internas")}
                      </div>
                      {noteError && <Alert variant="danger">{noteError}</Alert>}
                      <InputGroup className="mb-2">
                        <Form.Control
                          as="textarea"
                          rows={2}
                          placeholder={tr(
                            "filters.notePlaceholder",
                            "Escribe una nota interna…"
                          )}
                          value={noteBody}
                          onChange={(e) => setNoteBody(e.target.value)}
                        />
                      </InputGroup>
                      <div className="d-grid">
                        <Button onClick={addNote} disabled={noteSending}>
                          {noteSending ? (
                            <Spinner size="sm" animation="border" />
                          ) : (
                            tr("animals.save", "Guardar nota")
                          )}
                        </Button>
                      </div>

                      <hr />

                      <div className="small">
                        {notes.length === 0 ? (
                          <div className="text-muted">
                            {tr("filters.noNotes", "Sin notas todavía.")}
                          </div>
                        ) : (
                          notes.map((n) => (
                            <div key={n._id} className="mb-3">
                              <div className="d-flex justify-content-between">
                                <div className="fw-semibold">
                                  {n?.author?.name ||
                                    n?.author?.email ||
                                    tr("common.unknown", "Usuario")}
                                </div>
                                <div className="text-muted">
                                  {fmtDate(n?.createdAt)}
                                </div>
                              </div>
                              <div
                                className="text-muted"
                                style={{ whiteSpace: "pre-wrap" }}
                              >
                                {n?.body}
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </Card.Body>
                  </Card>
                </Col>
              </Row>
            </>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={closeDetail}>
            {tr("common.cancel", "Cancelar")}
          </Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
};

export default AdoptionRequestsPage;
