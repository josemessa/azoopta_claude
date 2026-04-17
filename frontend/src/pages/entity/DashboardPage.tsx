import { useEffect, useState } from 'react';
import { Row, Col, Card, ListGroup, Badge } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { Loader } from '../../components/common/Loader';
import { apiClient } from '../../api/client';

interface DashboardStats {
  animals: { total: number };
  views: number;
  requests: { total: number };
  donations: number;
}

interface RecentRequest {
  id: string;
  applicant: { fullName: string };
  pet?: { name: string };
  status: string;
}

interface TopAnimal {
  id: string;
  name: string;
  views: number;
}

export function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recentRequests, setRecentRequests] = useState<RecentRequest[]>([]);
  const [topAnimals, setTopAnimals] = useState<TopAnimal[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    try {
      const [statsRes, requestsRes, animalsRes] = await Promise.all([
        apiClient.get<DashboardStats>('/dashboard/stats'),
        apiClient.get<{ requests: RecentRequest[] }>('/dashboard/recent-requests'),
        apiClient.get<{ animals: TopAnimal[] }>('/dashboard/top-animals'),
      ]);
      setStats(statsRes);
      setRecentRequests(requestsRes.requests || []);
      setTopAnimals(animalsRes.animals || []);
    } catch (error) {
      console.error('Error loading dashboard:', error);
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) return <Loader />;

  return (
    <div>
      <h1 className="mb-4">📊 Dashboard</h1>

      <Row className="g-4 mb-4">
        <Col md={3}>
          <Card className="text-center">
            <Card.Body>
              <div style={{ fontSize: '2rem' }}>🐕</div>
              <h2>{stats?.animals?.total || 0}</h2>
              <p className="text-muted mb-0">Total animales</p>
            </Card.Body>
          </Card>
        </Col>
        <Col md={3}>
          <Card className="text-center">
            <Card.Body>
              <div style={{ fontSize: '2rem' }}>👁</div>
              <h2>{stats?.views || 0}</h2>
              <p className="text-muted mb-0">Vistas</p>
            </Card.Body>
          </Card>
        </Col>
        <Col md={3}>
          <Card className="text-center">
            <Card.Body>
              <div style={{ fontSize: '2rem' }}>📋</div>
              <h2>{stats?.requests?.total || 0}</h2>
              <p className="text-muted mb-0">Solicitudes</p>
            </Card.Body>
          </Card>
        </Col>
        <Col md={3}>
          <Card className="text-center">
            <Card.Body>
              <div style={{ fontSize: '2rem' }}>💰</div>
              <h2>€{stats?.donations || 0}</h2>
              <p className="text-muted mb-0">Donaciones</p>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      <Row className="g-4">
        <Col md={6}>
          <Card>
            <Card.Header className="d-flex justify-content-between align-items-center">
              <span>📋 Solicitudes recientes</span>
              <Link to="/entity/requests" className="btn btn-sm btn-primary">Ver todas</Link>
            </Card.Header>
            <ListGroup variant="flush">
              {recentRequests.map((req: any) => (
                <ListGroup.Item key={req.id} className="d-flex justify-content-between align-items-center">
                  <div>
                    <strong>{req.applicant.fullName}</strong>
                    <br />
                    <small className="text-muted">solicitó adoptar a {req.pet?.name}</small>
                  </div>
                  <Badge bg={req.status === 'new' ? 'warning' : 'success'}>{req.status}</Badge>
                </ListGroup.Item>
              ))}
              {recentRequests.length === 0 && (
                <ListGroup.Item className="text-center text-muted py-4">
                  No hay solicitudes recientes
                </ListGroup.Item>
              )}
            </ListGroup>
          </Card>
        </Col>
        <Col md={6}>
          <Card>
            <Card.Header className="d-flex justify-content-between align-items-center">
              <span>🏆 Animales más vistos</span>
              <Link to="/entity/animals" className="btn btn-sm btn-primary">Ver todos</Link>
            </Card.Header>
            <ListGroup variant="flush">
              {topAnimals.map((animal: any, idx: number) => (
                <ListGroup.Item key={animal.id} className="d-flex align-items-center gap-3">
                  <span className="text-muted">#{idx + 1}</span>
                  <span>{animal.name}</span>
                  <Badge bg="secondary" className="ms-auto">{animal.views} vistas</Badge>
                </ListGroup.Item>
              ))}
              {topAnimals.length === 0 && (
                <ListGroup.Item className="text-center text-muted py-4">
                  No hay animales todavía
                </ListGroup.Item>
              )}
            </ListGroup>
          </Card>
        </Col>
      </Row>
    </div>
  );
}
