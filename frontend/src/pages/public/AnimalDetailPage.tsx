import { useEffect, useState } from 'react';
import { Container, Row, Col, Badge, Button, Carousel } from 'react-bootstrap';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Loader } from '../../components/common/Loader';
import { toast } from '../../components/common/Toast';
import { apiClient } from '../../api/client';
import { useAuth } from '../../context/AuthContext';

interface AnimalData {
  id: string;
  name: string;
  species: string;
  size: string;
  gender: string;
  status: number;
  description?: string;
  images?: { url: string }[];
  shelter_id?: string;
  personality?: string[];
  medical?: {
    neutered: boolean;
    vaccinated: boolean;
    microchipped: boolean;
    chipNumber?: string;
  };
  age?: { years: number; months: number };
  isFavorite?: boolean;
  [key: string]: any;
}

interface ShelterData {
  id: string;
  name: string;
  slug: string;
  address?: { city: string; province: string };
}

export function AnimalDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [animal, setAnimal] = useState<AnimalData | null>(null);
  const [shelter, setShelter] = useState<ShelterData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadAnimal();
  }, [id]);

  const loadAnimal = async () => {
    if (!id) return;
    setIsLoading(true);
    try {
      const data = await apiClient.get<AnimalData>(`/animals/${id}`);
      setAnimal(data);
      if (data.shelter_id) {
        const shelterData = await apiClient.get<ShelterData>(`/entities/${data.shelter_id}`);
        setShelter(shelterData);
      }
    } catch {
      toast.error('Animal no encontrado');
      navigate('/animals');
    } finally {
      setIsLoading(false);
    }
  };

  const handleAdopt = () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    navigate(`/animals/${id}/request`);
  };

  if (isLoading) return <Loader />;
  if (!animal) return null;

  const speciesIcons: Record<string, string> = { dog: '🐕', cat: '🐈', rabbit: '🐰', bird: '🐦', other: '🐾' };
  const sizeLabels: Record<string, string> = { small: 'Pequeño', medium: 'Mediano', large: 'Grande', giant: 'Gigante' };
  const statusLabels: Record<number, { label: string; variant: string }> = {
    0: { label: 'Borrador', variant: 'secondary' },
    1: { label: 'Disponible', variant: 'success' },
    2: { label: 'Reservado', variant: 'warning' },
    3: { label: 'Adoptado', variant: 'info' },
    4: { label: 'Médico', variant: 'danger' },
  };

  return (
    <Container className="py-5">
      <Row>
        <Col md={6}>
          {animal.images && animal.images.length > 0 ? (
            <Carousel>
              {animal.images && animal.images.map((img: any, idx: number) => (
                <Carousel.Item key={idx}>
                  <img src={img.url} alt={animal.name} className="w-100 rounded" style={{ maxHeight: '500px', objectFit: 'cover' }} />
                </Carousel.Item>
              ))}
            </Carousel>
          ) : (
            <div className="bg-secondary rounded d-flex align-items-center justify-content-center" style={{ height: '400px', fontSize: '5rem' }}>
              {speciesIcons[animal.species] || '🐾'}
            </div>
          )}
        </Col>
        <Col md={6}>
          <div className="d-flex justify-content-between align-items-start mb-3">
            <div>
              <h1>{animal.name}</h1>
              <Badge bg={statusLabels[animal.status]?.variant}>{statusLabels[animal.status]?.label}</Badge>
            </div>
            <Button variant={animal.isFavorite ? 'danger' : 'outline-secondary'} className="rounded-circle">
              {animal.isFavorite ? '❤' : '🤍'}
            </Button>
          </div>

          <div className="mb-4">
            <Badge bg="secondary" className="me-2">{speciesIcons[animal.species]} {animal.species}</Badge>
            <Badge bg="secondary" className="me-2">🐾 {sizeLabels[animal.size]}</Badge>
            <Badge bg={animal.gender === 'male' ? 'info' : 'warning'} className="me-2">
              {animal.gender === 'male' ? '♂ Macho' : '♀ Hembra'}
            </Badge>
            <Badge bg="secondary">{animal.age?.years || 0} años {animal.age?.months || 0} meses</Badge>
          </div>

          <h4>📝 Descripción</h4>
          <p>{animal.description || 'Sin descripción disponible.'}</p>

          {animal.personality && animal.personality.length > 0 && (
            <>
              <h4>🎭 Personalidad</h4>
              <div className="d-flex gap-2 flex-wrap mb-3">
                {animal.personality && animal.personality.map((trait: string, idx: number) => (
                  <Badge key={idx} bg="primary">{trait}</Badge>
                ))}
              </div>
            </>
          )}

          <h4>💉 Información médica</h4>
          <ul className="list-unstyled">
            <li>💊 {animal.medical?.neutered ? '✅' : '❌'} Esterilizado</li>
            <li>💉 {animal.medical?.vaccinated ? '✅' : '❌'} Vacunado</li>
            <li>🔌 {animal.medical?.microchipped ? '✅' : '❌'} Microchip: {animal.medical?.chipNumber || 'N/A'}</li>
          </ul>

          {shelter && (
            <div className="bg-light p-4 rounded mb-4">
              <h5>🏠 {shelter.name}</h5>
              <p className="mb-2">{shelter.address?.city}, {shelter.address?.province}</p>
              <Link to={`/shelters/${shelter.slug}`} className="btn btn-outline-primary btn-sm">
                Ver protectora
              </Link>
            </div>
          )}

          {animal.status === 1 && (
            <Button variant="primary" size="lg" className="w-100" onClick={handleAdopt}>
              🏠 Solicitar adopción
            </Button>
          )}
        </Col>
      </Row>
    </Container>
  );
}