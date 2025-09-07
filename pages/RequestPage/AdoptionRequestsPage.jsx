import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Row,
  Col,
  Card,
  Button,
  Form,
  InputGroup,
  Table,
  Badge,
  Modal,
  Spinner,
  Alert,
  Pagination,
} from "react-bootstrap";
import { useTranslation } from "react-i18next";
import { useToast } from "../../src/customHooks/useToast";
import { useAuthFetchJSON } from "../../src/customHooks/useAuthFetchJSON";
import { useSelector } from "react-redux";

const API = "http://localhost:3001";

const STATUS_OPTIONS = [
  { value: "new", label: "Nueva" },
  { value: "viewed", label: "Vista" },
  { value: "in_progress", label: "En curso" },
  { value: "attended", label: "Atendida" },
  { value: "rejected", label: "Rechazada" },
  { value: "archived", label: "Archivada" },
];

const statusBadge = (s) => {
  switch (s) {
    case "new":
      return <Badge bg="secondary">Nueva</Badge>;
    case "viewed":
      return <Badge bg="info">Vista</Badge>;
    case "in_progress":
      return <Badge bg="warning">En curso</Badge>;
    case "attended":
      return <Badge bg="success">Atendida</Badge>;
    case "rejected":
      return <Badge bg="danger">Rechazada</Badge>;
    case "archived":
      return <Badge bg="dark">Archivada</Badge>;
    default:
      return (
        <Badge bg="light" text="dark">
          {s || "-"}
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

const useDebounced = (value, delay = 400) => {
  const [v, setV] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setV(value), delay);
    return () => clearTimeout(id);
  }, [value, delay]);
  return v;
};

const AdoptionRequestsPage = () => {
  const showToast = useToast();
  const fetchJSON = useAuthFetchJSON(showToast);
  const fetchJSONRef = useRef(fetchJSON);
  // Mantén siempre la ref actualizada pero estable
  useEffect(() => {
    fetchJSONRef.current = fetchJSON;
  }, [fetchJSON]);

  const { t } = useTranslation();
  // -------- Filtros / Estado tabla
  const [q, setQ] = useState("");
  const [status, setStatus] = useState(""); // single o CSV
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

  const debouncedQ = useDebounced(q, 450);
  const [reloadKey, setReloadKey] = useState(0); // para forzar recargas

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
        if (!abort) setErr("No se pudo cargar el listado.");
      } finally {
        if (!abort) setLoading(false);
      }
    })();
    return () => {
      abort = true;
    };
    // ❌ No dependemos de fetchJSON para evitar bucles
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

      // tras marcar vista, refresca la lista
      setReloadKey((k) => k + 1);
    } catch (e) {
      setDetailError("No se pudo abrir la solicitud.");
    } finally {
      setDetailLoading(false);
    }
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
        {
          method: "PATCH",
          body: { status: newStatus },
        }
      );
      setCurrent((c) => ({
        ...(c || {}),
        status: newStatus,
        firstResponseAt: data?.data?.firstResponseAt ?? c?.firstResponseAt,
      }));
      setReloadKey((k) => k + 1);
    } catch (e) {
      alert("No se pudo actualizar el estado.");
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
        {
          method: "PATCH",
          body: { userId: assignUserId || null },
        }
      );
      setCurrent((c) => ({
        ...(c || {}),
        assignedTo: data?.data?.assignedTo || assignUserId || null,
      }));
      setReloadKey((k) => k + 1);
    } catch (e) {
      alert("No se pudo asignar la solicitud.");
    } finally {
      setSavingAssign(false);
    }
  };

const addNote = async () => {
  if (!current?._id) return;
  if (!noteBody.trim()) {
    setNoteError("La nota no puede estar vacía");
    return;
  }
  try {
    setNoteSending(true);
    setNoteError("");

    const data = await fetchJSONRef.current(
      `${API}/adoptions/requests/${current._id}/notes`,
      {
        method: "POST",
        body: { body: noteBody },
      }
    );

    // data?.data debería venir con _id, author poblado, createdAt, etc.
    if (!data?.data) {
      // fallback defensivo si el servidor devolvió algo raro
      throw new Error("Respuesta inesperada del servidor");
    }

    setNotes((prev) => [data.data, ...prev]);
    setNoteBody("");
  } catch (e) {
    // 👇 muestra el mensaje concreto si existe
    setNoteError(e?.message || "No se pudo guardar la nota.");
  } finally {
    setNoteSending(false);
  }
};


  // -------------- RENDER
  const totalLabel = useMemo(() => {
    const from = (page - 1) * limit + 1;
    const to = Math.min(page * limit, total);
    return total ? `${from}-${to} de ${total}` : "0";
  }, [page, limit, total]);

  return (
    <div className=" my-4">
      <Row className="mb-3">
        <Col>
          <h3 className="fw-bold">Solicitudes de adopción</h3>
        </Col>
      </Row>

      {/* Filtros */}
      <Card className="mb-3">
        <Card.Body>
          <Row className="g-2 align-items-end">
            <Col md={4}>
              <Form.Label>Búsqueda</Form.Label>
              <InputGroup>
                <Form.Control
                  placeholder="Nombre, email, teléfono, mensaje…"
                  value={q}
                  onChange={(e) => {
                    setQ(e.target.value);
                    setPage(1);
                  }}
                />
                {q && (
                  <Button variant="outline-secondary" onClick={() => setQ("")}>
                    Limpiar
                  </Button>
                )}
              </InputGroup>
            </Col>
            <Col md={3}>
              <Form.Label>Estado</Form.Label>
              <Form.Select
                value={status}
                onChange={(e) => {
                  setStatus(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">Todos</option>
                {STATUS_OPTIONS.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </Form.Select>
            </Col>
            <Col md={2}>
              <Form.Label>Desde</Form.Label>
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
              <Form.Label>Hasta</Form.Label>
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
              <Form.Label>Límite</Form.Label>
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

      {/* Tabla */}
      <Card>
        <Card.Header className="d-flex justify-content-between align-items-center">
          <div className="small text-muted">Resultados: {totalLabel}</div>
          <Form.Select
            style={{ width: 220 }}
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setPage(1);
            }}
          >
            <option value="-createdAt">Más recientes</option>
            <option value="createdAt">Más antiguas</option>
          </Form.Select>
        </Card.Header>

        <Card.Body className="p-0">
          {err && <Alert variant="danger" className="m-3">{err}</Alert>}
          {loading ? (
            <div className="text-center py-5">
              <Spinner animation="border" />
            </div>
          ) : (
            <div className="table-responsive">
              <Table hover className="mb-0">
                <thead>
                  <tr>
                    <th style={{ width: 46 }}>#</th>
                    <th>Fecha</th>
                    <th>Mascota</th>
                    <th>Solicitante</th>
                    <th>Contacto</th>
                    <th>Estado</th>
                    <th>Asignado</th>
                    <th style={{ width: 120 }}>Vistas</th>
                    <th style={{ width: 120 }}>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {items.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="text-center py-4 text-muted">
                        No hay solicitudes con estos filtros.
                      </td>
                    </tr>
                  ) : (
                    items.map((r, idx) => (
                      <tr key={r._id}>
                        <td>{(page - 1) * limit + idx + 1}</td>
                        <td>
                          <div className="small">{fmtDate(r.createdAt)}</div>
                        </td>
                        <td>
                          <div className="fw-semibold">{r?.pet?.name || "-"}</div>
                        </td>
                        <td>
                          <div className="fw-semibold">{r?.applicant?.full_name || "-"}</div>
                          <div className="text-muted small">{r?.applicant?.lang?.toUpperCase() || ""}</div>
                        </td>
                        <td className="small">
                          <div>{r?.applicant?.email}</div>
                          <div>{r?.applicant?.phone}</div>
                        </td>
                        <td>{statusBadge(r.status)}</td>
                        <td className="small">
                          {r?.assignedTo?.name ||
                            r?.assignedTo?.email ||
                            r?.assignedTo ||
                            "-"}
                        </td>
                        <td>
                          <Badge bg="light" text="dark">{r?.counters?.views ?? 0}</Badge>
                        </td>
                        <td>
                          <Button
                            size="sm"
                            variant="outline-primary"
                            onClick={() => openDetail(r._id)}
                          >
                            Ver
                          </Button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </Table>
            </div>
          )}
        </Card.Body>

        {/* Paginación */}
        {!loading && pages > 1 && (
          <Card.Footer className="d-flex justify-content-center">
            <Pagination className="mb-0">
              <Pagination.First disabled={page === 1} onClick={() => setPage(1)} />
              <Pagination.Prev disabled={page === 1} onClick={() => setPage((p) => Math.max(1, p - 1))} />
              {Array.from({ length: pages }, (_, i) => i + 1)
                .slice(Math.max(0, page - 3), Math.min(pages, page + 2))
                .map((p) => (
                  <Pagination.Item key={p} active={p === page} onClick={() => setPage(p)}>
                    {p}
                  </Pagination.Item>
                ))}
              <Pagination.Next disabled={page === pages} onClick={() => setPage((p) => Math.min(pages, p + 1))} />
              <Pagination.Last disabled={page === pages} onClick={() => setPage(pages)} />
            </Pagination>
          </Card.Footer>
        )}
      </Card>

      {/* MODAL DETALLE */}
      <Modal show={showDetail} onHide={closeDetail} size="xl" centered scrollable>
        <Modal.Header closeButton>
          <Modal.Title>Detalle de solicitud</Modal.Title>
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
                          <div className="mb-1">{statusBadge(current.status)}</div>
                          <div className="h5 mb-0">{current?.pet?.name || "Mascota"}</div>
                          <div className="text-muted small">ID: {current._id}</div>
                        </div>
                        <div className="text-end small">
                          <div>Creada: <strong>{fmtDate(current.createdAt)}</strong></div>
                          <div>Primera vista: <strong>{fmtDate(current.firstViewedAt)}</strong></div>
                          <div>Primera respuesta: <strong>{fmtDate(current.firstResponseAt)}</strong></div>
                          <div>Vistas: <Badge bg="light" text="dark">{current?.counters?.views ?? 0}</Badge></div>
                        </div>
                      </div>

                      <hr />

                      <div className="mb-3">
                        <div className="fw-semibold">Solicitante</div>
                        <div className="small">
                          <div>Nombre: {current?.applicant?.full_name || "-"}</div>
                          <div>Email: {current?.applicant?.email || "-"}</div>
                          <div>Teléfono: {current?.applicant?.phone || "-"}</div>
                          <div>Idioma: {(current?.applicant?.lang || "-").toUpperCase()}</div>
                          <div>Usuario registrado: {current?.applicant?.user ? <Badge bg="success">Sí</Badge> : <Badge bg="secondary">No</Badge>}</div>
                        </div>
                      </div>

                      {current?.applicant?.message && (
                        <div className="mb-3">
                          <div className="fw-semibold">Mensaje</div>
                          <div className="small text-muted" style={{ whiteSpace: "pre-wrap" }}>
                            {current.applicant.message}
                          </div>
                        </div>
                      )}

                      <div className="mb-3">
                        <div className="fw-semibold">Consentimiento</div>
                        <div className="small">
                          Aceptado:{" "}
                          {current?.consent?.accepted ? (
                            <Badge bg="success">Sí</Badge>
                          ) : (
                            <Badge bg="danger">No</Badge>
                          )}{" "}
                          {current?.consent?.at && (<>({fmtDate(current.consent.at)})</>)}
                        </div>
                      </div>

                      <div className="mb-3">
                        <div className="fw-semibold">Meta</div>
                        <div className="small">
                          <div>IP: {current?.meta?.ip || "-"}</div>
                          <div>User-Agent: <span className="text-break">{current?.meta?.userAgent || "-"}</span></div>
                          <div>Referer: <span className="text-break">{current?.meta?.referer || "-"}</span></div>
                          <div>Origen: {current?.meta?.source || "-"}</div>
                        </div>
                      </div>
                    </Card.Body>
                  </Card>
                </Col>

                <Col md={5}>
                  <Card className="mb-3">
                    <Card.Body>
                      <div className="fw-semibold mb-2">Gestión</div>

                      <Form.Group className="mb-2">
                        <Form.Label className="small">Estado</Form.Label>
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
                          <Button
                            variant="outline-success"
                            disabled={savingStatus}
                            onClick={() => onChangeStatus("attended")}
                          >
                            {savingStatus ? <Spinner size="sm" animation="border" /> : "Marcar atendida"}
                          </Button>
                        </InputGroup>
                      </Form.Group>

                      <Form.Group>
                        <Form.Label className="small">Asignar a (userId)</Form.Label>
                        <InputGroup>
                          <Form.Control
                            placeholder="ID de usuario (staff)"
                            value={assignUserId}
                            onChange={(e) => setAssignUserId(e.target.value)}
                          />
                          <Button
                            variant="outline-primary"
                            onClick={onAssign}
                            disabled={savingAssign}
                          >
                            {savingAssign ? <Spinner size="sm" animation="border" /> : "Asignar"}
                          </Button>
                        </InputGroup>
                        <div className="small text-muted mt-1">
                          * Sustituye por un selector de staff si tienes un endpoint (p. ej. /entity/staff).
                        </div>
                      </Form.Group>
                    </Card.Body>
                  </Card>

                  <Card>
                    <Card.Body>
                      <div className="fw-semibold mb-2">Notas internas</div>
                      {noteError && <Alert variant="danger">{noteError}</Alert>}
                      <InputGroup className="mb-2">
                        <Form.Control
                          as="textarea"
                          rows={2}
                          placeholder="Escribe una nota interna…"
                          value={noteBody}
                          onChange={(e) => setNoteBody(e.target.value)}
                        />
                      </InputGroup>
                      <div className="d-grid">
                        <Button onClick={addNote} disabled={noteSending}>
                          {noteSending ? <Spinner size="sm" animation="border" /> : "Guardar nota"}
                        </Button>
                      </div>

                      <hr />

                      <div className="small">
                        {notes.length === 0 ? (
                          <div className="text-muted">Sin notas todavía.</div>
                        ) : (
                          notes.map((n) => (
                            <div key={n._id} className="mb-3">
                              <div className="d-flex justify-content-between">
                                <div className="fw-semibold">
                                  {n?.author?.name || n?.author?.email || "Usuario"}
                                </div>
                                <div className="text-muted">{fmtDate(n?.createdAt)}</div>
                              </div>
                              <div className="text-muted" style={{ whiteSpace: "pre-wrap" }}>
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
          <Button variant="secondary" onClick={closeDetail}>Cerrar</Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
};

export default AdoptionRequestsPage;
