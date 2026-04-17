import { useEffect, useState } from 'react';
import { Container, Card, Badge, Row, Col, Button } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { Loader } from '../../components/common/Loader';
import { apiClient } from '../../api/client';

interface RequestData {
  requests: any[];
}

export function MyRequestsPage() {
  const [requests, setRequests] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadRequests();
  }, []);

  const loadRequests = async () => {
    try {
      const data = await apiClient.get<RequestData>('/adoptions/myrequests');
      setRequests(data.requests || []);
    } catch (error) {
      console.error('Error loading requests:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const statusLabels: Record<string, { label: string; bg: string }> = {
    new: { label: 'Nueva', bg: 'warning' },
    viewed: { label: 'Vista', bg: 'info' },
    in_progress: { label: 'En proceso', bg: 'primary' },
    attended: { label: 'Atendida', bg: 'success' },
    rejected: { label: 'Rechazada', bg: 'danger' },
    closed: { label: 'Cerrada', bg: 'secondary' },
  };

  if (isLoading) return <Loader />;

  return (
    <Container className="py-5">
      <h1 className="mb-4">📋 Mis solicitudes de adopción</h1>

      {requests.length === 0 ? (
        <Card className="text-center py-5">
          <Card.Body>
            <p className="text-muted">No has enviado ninguna solicitud todavía.</p>
            <Link to="/animals" className="btn btn-primary">
              Ver animales disponibles
            </Link>
          </Card.Body>
        </Card>
      ) : (
        <Row className="g-4">
          {requests.map(request => (
            <Col md={6} key={request.id}>
              <Card>
                <Card.Body>
                  <div className="d-flex justify-content-between align-items-start mb-3">
                    <div>
                      <h5>{request.pet?.name || 'Animal'}</h5>
                      <p className="text-muted mb-0">
                        {request.pet?.species} • {request.pet?.size}
                      </p>
                    </div>
                    <Badge bg={statusLabels[request.status]?.bg}>
                      {statusLabels[request.status]?.label}
                    </Badge>
                  </div>
                  <p className="small text-muted">
                    Enviada el {new Date(request.created_at).toLocaleDateString('es-ES')}
                  </p>
                  <div className="d-flex gap-2">
                    <Link to={`/animals/${request.pet?.id}`} className="btn btn-sm btn-outline-primary">
                      Ver animal
                    </Link>
                    {request.status === 'in_progress' && (
                      <Button variant="primary" size="sm">
                        💬 Ver conversación
                      </Button>
                    )}
                  </div>
                </Card.Body>
              </Card>
            </Col>
          ))}
        </Row>
      )}
    </Container>
  );
}