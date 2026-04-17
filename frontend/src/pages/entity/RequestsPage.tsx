import { useEffect, useState } from 'react';
import { Container, Table, Badge } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { Loader } from '../../components/common/Loader';
import { apiClient } from '../../api/client';

interface RequestData {
  requests: any[];
}

export function RequestsPage() {
  const [requests, setRequests] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadRequests();
  }, []);

  const loadRequests = async () => {
    try {
      const data = await apiClient.get<RequestData>('/adoptions/requests');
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
    <Container className="py-4">
      <h1 className="mb-4">📋 Gestión de solicitudes</h1>

      <Table hover responsive>
        <thead>
          <tr>
            <th>ID</th>
            <th>Animal</th>
            <th>Solicitante</th>
            <th>Fecha</th>
            <th>Estado</th>
            <th>Acciones</th>
          </tr>
        </thead>
        <tbody>
          {requests.map(request => (
            <tr key={request.id}>
              <td>#{request.id.slice(-6)}</td>
              <td>{request.pet?.name || 'N/A'}</td>
              <td>{request.applicant?.fullName}</td>
              <td>{new Date(request.created_at).toLocaleDateString('es-ES')}</td>
              <td>
                <Badge bg={statusLabels[request.status]?.bg}>
                  {statusLabels[request.status]?.label}
                </Badge>
              </td>
              <td>
                <Link to={`/entity/requests/${request.id}`} className="btn btn-sm btn-primary">
                  Ver
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </Table>

      {requests.length === 0 && (
        <p className="text-center text-muted py-5">No hay solicitudes todavía.</p>
      )}
    </Container>
  );
}
