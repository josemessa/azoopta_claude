import React, { useEffect, useState } from "react";
import { Card, Row, Col, Spinner, Badge, ListGroup } from "react-bootstrap";
import { useSelector } from "react-redux";
import { useTranslation } from "react-i18next";
import { useAuthFetchJSON } from "../../src/customHooks/useAuthFetchJSON";
import { Link } from "react-router-dom";

const API = import.meta.env.VITE_API_URL;

function getTokenPayload() {
  try {
    const raw = localStorage.getItem("token");
    if (!raw) return null;
    const [, payload] = raw.split(".");
    if (!payload) return null;
    return JSON.parse(atob(payload));
  } catch {
    return null;
  }
}

const Dashboard = () => {
  const { t } = useTranslation();
  const { userData } = useSelector((s) => s.auth || {});
  const fetchJSON = useAuthFetchJSON();

  const payload = getTokenPayload();
  const shelterId =
    userData?.entity_id ||
    userData?.shelter_id ||
    (userData?.type === "entity" ? userData?._id : undefined) ||
    (payload?.type === "entity" ? payload?.userId : payload?.entity_id) ||
    userData?._id;

  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState(null);
  const [recent, setRecent] = useState([]);
  const [top, setTop] = useState([]);

  useEffect(() => {
    if (!shelterId) return;
    (async () => {
      try {
        setLoading(true);
        const headers = {
          "x-client-role": "entity",
          "x-shelter-id": String(shelterId || ""),
        };

        const [sum, rec, topv] = await Promise.all([
          fetchJSON(`${API}/dashboard/shelter/${shelterId}/summary?days=30`, {
            headers,
          }),
          fetchJSON(
            `${API}/dashboard/shelter/${shelterId}/recent-requests?status=new&limit=10`,
            { headers }
          ),
          fetchJSON(
            `${API}/dashboard/shelter/${shelterId}/top-animals?sort=views&limit=5`,
            { headers }
          ),
        ]);

        setSummary(sum?.data || null);
        setRecent(rec?.data || []);
        setTop(topv?.data || []);
      } finally {
        setLoading(false);
      }
    })();
  }, [shelterId, fetchJSON]);

  if (loading) {
    return (
      <div className="d-flex justify-content-center py-5">
        <Spinner animation="border" />
      </div>
    );
  }

  const logoUrl = userData?.logo
    ? userData.logo.startsWith("http")
      ? userData.logo
      : `${API}${userData.logo}`
    : "/icon512.png";

  return (
    <div className="container-fluid">
      {/* Header del refugio (solo móvil) */}
      <div className="d-flex d-md-none align-items-center gap-3 mb-3 mt-3">
        <img
          src={logoUrl}
          alt="Logo refugio"
          className="rounded border"
          style={{
            width: 80,
            height: 80,
            objectFit: "contain",
            background: "#fff",
          }}
        />
        <div>
          <h2 className="mb-0 fw-bold">
            {userData?.name || t("profile.title", "Refugio")}
          </h2>
        </div>
      </div>

      {/* Cards */}
      <Row className="g-3 my-2">
        <Col md={3} xs={6}>
          <Link to="/animals/myanimals" className="nav-link">
            <Card className="p-0 hover-card">
              <Card.Body className="d-flex align-items-center gap-3">
                <i className="fa fa-paw fa-2x text-primary"></i>
                <div>
                  <div className="text-muted small">
                    {t("dash.animalsTotal", "Animales")}
                  </div>
                  <div className="fs-4 fw-bold">
                    {summary?.animals_total ?? 0}
                  </div>
                </div>
              </Card.Body>
            </Card>
          </Link>
        </Col>

        <Col md={3} xs={6}>
          <Link to="/animals/myanimals" className="nav-link">
            <Card className="p-0 hover-card">
              <Card.Body className="d-flex align-items-center gap-3">
                <i className="fa fa-eye fa-2x text-info"></i>
                <div>
                  <div className="text-muted small">
                    {t("dash.totalViews", "Visualizaciones")}
                  </div>
                  <div className="fs-4 fw-bold">
                    {summary?.animals_views_total ?? 0}
                  </div>
                </div>
              </Card.Body>
            </Card>
          </Link>
        </Col>

        <Col md={3} xs={6}>
          <Link to="/adopciones/solicitudes" className="nav-link">
            <Card className="p-0 hover-card">
              <Card.Body className="d-flex align-items-center gap-3">
                <i className="fa fa-envelope-open-text fa-2x text-warning"></i>
                <div>
                  <div className="text-muted small">
                    {t("dash.adoptTotal", "Solicitudes")}
                  </div>
                  <div className="fs-4 fw-bold">
                    {summary?.adoption_total ?? 0}
                  </div>
                </div>
              </Card.Body>
            </Card>
          </Link>
        </Col>

        <Col md={3} xs={6}>
          <Link to="/adopciones/solicitudes" className="nav-link">
            <Card className="p-0 hover-card">
              <Card.Body className="d-flex align-items-center gap-3">
                <i className="fa fa-bell fa-2x text-success"></i>
                <div>
                  <div className="text-muted small">
                    {t("dash.adoptNew", "Nuevas")}
                  </div>
                  <div className="fs-4 fw-bold text-success">
                    {summary?.adoption_new ?? 0}
                  </div>
                </div>
              </Card.Body>
            </Card>
          </Link>
        </Col>
      </Row>

      <Row className="g-3 my-2">
        {/* Feed de solicitudes nuevas */}
        <Col md={7}>
          <Card className="shadow-sm p-0">
            <Card.Header className="fw-semibold">
              {t("dash.recentNewRequests", "Solicitudes nuevas")}
            </Card.Header>
            <Card.Body className="p-0">
              {recent.length === 0 ? (
                <div className="text-center text-muted py-3">
                  {t("dash.noNewRequests", "No hay solicitudes nuevas")}
                </div>
              ) : (
                <ListGroup variant="flush">
                  {recent.map((r) => {
                    const thumb = r.pet?.images?.[0]
                      ? /^https?:\/\//.test(r.pet.images[0])
                        ? r.pet.images[0]
                        : `${API}/uploads/animals/${r.pet.images[0]}`
                      : null;

                    const date = new Date(r.createdAt);
                    const day = date.toLocaleDateString();
                    const time = date.toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    });

                    return (
                      <ListGroup.Item key={r._id} className="py-2 px-3">
                        <div className="d-flex align-items-start gap-2">
                          {thumb && (
                            <img
                              src={thumb}
                              alt=""
                              style={{
                                width: 60,
                                height: 60,
                                objectFit: "cover",
                                borderRadius: 6,
                              }}
                            />
                          )}

                          <div className="flex-grow-1" style={{ minWidth: 0 }}>
                            <div className="d-flex align-items-center gap-2 mb-1">
                              <Badge bg="success" pill className="py-1 px-2">
                                {t("adopt.status.new", "Nueva")}
                              </Badge>
                              <div className="fw-semibold text-truncate">
                                {r.pet?.name || "-"}
                              </div>
                            </div>

                            <div className="small">
                              <div className="text-truncate">
                                {r.applicant?.full_name}
                              </div>
                              <div className="text-muted text-truncate">
                                {r.applicant?.email}
                              </div>
                            </div>

                            <div className="d-md-none small text-muted mt-1">
                              {day} · {time}
                            </div>
                          </div>

                          <div className="d-none d-md-flex flex-column align-items-end small text-muted ms-2">
                            <span>{day}</span>
                            <span className="fw-light">{time}</span>
                          </div>
                        </div>
                      </ListGroup.Item>
                    );
                  })}
                </ListGroup>
              )}
            </Card.Body>
          </Card>
        </Col>

        {/* Top animales por vistas */}
        <Col md={5}>
          <Card className="shadow-sm p-0">
            <Card.Header className="fw-semibold">
              {t("dash.topViews", "Los mas vistos")}
            </Card.Header>
            <Card.Body>
              {top.length === 0 ? (
                <div className="text-muted">{t("dash.noTop", "Sin datos")}</div>
              ) : (
                top.map((a, index) => (
                  <div className="d-flex align-items-center mb-2" key={a._id}>
                    <div
                      className="d-flex align-items-center justify-content-center me-2 rounded-circle bg-primary text-white fw-bold"
                      style={{ width: 28, height: 28, fontSize: 13 }}
                    >
                      {index + 1}
                    </div>

                    {a.images?.[0] && (
                      <img
                        src={
                          /^https?:\/\//.test(a.images[0])
                            ? a.images[0]
                            : `${API}/uploads/animals/${a.images[0]}`
                        }
                        alt=""
                        style={{
                          width: 60,
                          height: 60,
                          objectFit: "cover",
                          borderRadius: 6,
                          marginRight: 10,
                        }}
                      />
                    )}

                    <div className="flex-grow-1">
                      <div className="fw-semibold">{a.name}</div>
                      <small className="text-muted">
                        {t("dash.views", "Vistas")}:{" "}
                        <strong>{a.views ?? 0}</strong>
                      </small>
                    </div>
                  </div>
                ))
              )}
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* ====== ESTILOS LOCALES ====== */}
      <style jsx="true">{`
        .hover-card {
          transition: transform .25s ease, box-shadow .25s ease !important;
          cursor: pointer;
          border: none !important;
          box-shadow: 0 2px 8px rgba(0,0,0,.08) !important;
        }
        .hover-card:hover {
          transform: translateY(-4px) scale(1.02);
          box-shadow: 0 12px 28px rgba(0,0,0,.18) !important;
        }
      `}</style>
    </div>
  );
};

export default Dashboard;
