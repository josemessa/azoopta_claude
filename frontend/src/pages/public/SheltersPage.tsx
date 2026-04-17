import { useEffect, useState } from 'react';
import { Container, Row, Col, Card, Badge } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { Loader } from '../../components/common/Loader';
import { apiClient } from '../../api/client';

interface Shelter {
  id: string;
  name: string;
  slug: string;
  logo?: string;
  agency_type?: string;
  address?: { city: string; province: string };
}

interface SheltersResponse {
  entities: Shelter[];
}

export function SheltersPage() {
  const [shelters, setShelters] = useState<Shelter[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadShelters();
  }, []);

  const loadShelters = async () => {
    try {
      const data = await apiClient.get<SheltersResponse>('/entities');
      setShelters(data.entities || []);
    } catch (error) {
      console.error('Error loading shelters:', error);
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) return <Loader />;

  return (
    <Container className="py-5">
      <h1 className="mb-4">🏠 Directorio de protectoras</h1>
      <Row className="g-4">
        {shelters.map(shelter => (
          <Col key={shelter.id} sm={6} md={4}>
            <Card as={Link} to={`/shelters/${shelter.slug}`} className="h-100 text-decoration-none">
              {shelter.logo ? (
                <Card.Img variant="top" src={shelter.logo} style={{ height: '150px', objectFit: 'contain' }} />
              ) : (
                <div className="bg-secondary d-flex align-items-center justify-content-center" style={{ height: '150px' }}>
                  <span style={{ fontSize: '3rem' }}>🏠</span>
                </div>
              )}
              <Card.Body>
                <Card.Title>{shelter.name}</Card.Title>
                <Card.Text className="text-muted small">
                  {shelter.address?.city}, {shelter.address?.province}
                </Card.Text>
                {shelter.agency_type && (
                  <Badge bg="secondary">{shelter.agency_type}</Badge>
                )}
              </Card.Body>
            </Card>
          </Col>
        ))}
      </Row>
      {shelters.length === 0 && (
        <p className="text-center text-muted py-5">No hay protectoras registradas todavía.</p>
      )}
    </Container>
  );
}
