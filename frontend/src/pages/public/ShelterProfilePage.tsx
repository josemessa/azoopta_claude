import { useEffect, useState } from 'react';
import { Container, Row, Col, Card, Badge } from 'react-bootstrap';
import { useParams } from 'react-router-dom';
import { Loader } from '../../components/common/Loader';
import { AnimalGallery } from '../../components/animals/AnimalGallery';
import { apiClient } from '../../api/client';

interface ShelterData {
  id: string;
  name: string;
  slug: string;
  logo?: string;
  agency_type?: string;
  is_verified?: boolean;
  description?: string;
  address?: { city: string; province: string };
  phone?: string;
  email?: string;
  social_media?: { web?: string; facebook?: string; instagram?: string };
}

interface AnimalsData {
  animals: any[];
}

export function ShelterProfilePage() {
  const { slug } = useParams<{ slug: string }>();
  const [shelter, setShelter] = useState<ShelterData | null>(null);
  const [animals, setAnimals] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadShelter();
  }, [slug]);

  const loadShelter = async () => {
    if (!slug) return;
    setIsLoading(true);
    try {
      const shelterData = await apiClient.get<ShelterData>(`/entities/slug/${slug}`);
      setShelter(shelterData);
      const animalsData = await apiClient.get<AnimalsData>(`/entities/${shelterData.id}/animals`);
      setAnimals(animalsData.animals || []);
    } catch (error) {
      console.error('Error loading shelter:', error);
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) return <Loader />;
  if (!shelter) return null;

  return (
    <Container className="py-5">
      <Card className="mb-5">
        <Card.Body>
          <Row>
            <Col md={3}>
              {shelter.logo ? (
                <img src={shelter.logo} alt={shelter.name} className="img-fluid rounded" />
              ) : (
                <div className="bg-secondary rounded d-flex align-items-center justify-content-center" style={{ height: '150px', fontSize: '4rem' }}>
                  🏠
                </div>
              )}
            </Col>
            <Col md={9}>
              <div className="d-flex justify-content-between align-items-start">
                <div>
                  <h2>{shelter.name}</h2>
                  <Badge bg="secondary" className="me-2">{shelter.agency_type}</Badge>
                  {shelter.is_verified && <Badge bg="success">✓ Verificada</Badge>}
                </div>
              </div>
              <p className="mt-3">{shelter.description}</p>
              <div className="d-flex gap-3 flex-wrap">
                {shelter.address && (
                  <span>📍 {shelter.address.city}, {shelter.address.province}</span>
                )}
                {shelter.phone && <span>📞 {shelter.phone}</span>}
                {shelter.email && <span>✉️ {shelter.email}</span>}
              </div>
              {shelter.social_media && (
                <div className="d-flex gap-3 mt-3">
                  {shelter.social_media.web && <a href={shelter.social_media.web} target="_blank">🌐 Web</a>}
                  {shelter.social_media.facebook && <a href={shelter.social_media.facebook} target="_blank">📘 Facebook</a>}
                  {shelter.social_media.instagram && <a href={shelter.social_media.instagram} target="_blank">📸 Instagram</a>}
                </div>
              )}
            </Col>
          </Row>
        </Card.Body>
      </Card>

      <h3 className="mb-4">🐕 Animales de {shelter.name}</h3>
      <AnimalGallery animals={animals} />
    </Container>
  );
}
