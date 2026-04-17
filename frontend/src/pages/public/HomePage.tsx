import { useEffect, useState } from 'react';
import { Container, Row, Col } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { AnimalGallery } from '../../components/animals/AnimalGallery';
import { AnimalFilters } from '../../components/animals/AnimalFilters';
import { apiClient } from '../../api/client';

interface AnimalsResponse {
  animals: any[];
}

export function HomePage() {
  const [animals, setAnimals] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filters, setFilters] = useState<Record<string, string>>({});

  useEffect(() => {
    loadAnimals();
  }, [filters]);

  const loadAnimals = async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams(filters);
      if (!params.has('status')) params.set('status', '1'); // Available only
      const { animals: data } = await apiClient.get<AnimalsResponse>(`/animals?${params}`);
      setAnimals(data);
    } catch (error) {
      console.error('Error loading animals:', error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      {/* Hero Section */}
      <div className="bg-primary text-white py-5 mb-5">
        <Container>
          <Row className="align-items-center">
            <Col md={6}>
              <h1 className="display-4 fw-bold mb-4">
                🐾 Dale una segunda oportunidad
              </h1>
              <p className="lead mb-4">
                Miles de animales esperan encontrar un hogar definitivo.
              </p>
              <div className="d-flex gap-3">
                <Link to="/animals" className="btn btn-secondary btn-lg">
                  Ver animales
                </Link>
                <Link to="/shelters" className="btn btn-outline-light btn-lg">
                  Ver protectoras
                </Link>
              </div>
            </Col>
            <Col md={6} className="text-center">
              <div style={{ fontSize: '150px' }}>🐕🐈🐰</div>
            </Col>
          </Row>
        </Container>
      </div>

      {/* Animals Section */}
      <Container>
        <h2 className="mb-4">🔥 Animales disponibles</h2>
        <AnimalFilters onFilter={setFilters} initialValues={filters} />
        <AnimalGallery animals={animals} isLoading={isLoading} />

        <div className="text-center mt-5">
          <Link to="/animals" className="btn btn-outline-primary btn-lg">
            Ver todos los animales →
          </Link>
        </div>
      </Container>

      {/* How It Works Section */}
      <Container className="my-5 py-5">
        <h2 className="text-center mb-5">¿Cómo funciona?</h2>
        <Row className="g-4">
          <Col md={4} className="text-center">
            <div style={{ fontSize: '3rem' }}>🔍</div>
            <h4>Busca</h4>
            <p className="text-muted">Encuentra el animal perfecto según tu estilo de vida.</p>
          </Col>
          <Col md={4} className="text-center">
            <div style={{ fontSize: '3rem' }}>💬</div>
            <h4>Contacta</h4>
            <p className="text-muted">Envía una solicitud a la protectora.</p>
          </Col>
          <Col md={4} className="text-center">
            <div style={{ fontSize: '3rem' }}>🏠</div>
            <h4>Adopta</h4>
            <p className="text-muted">¡Bienvenido a tu nuevo mejor amigo!</p>
          </Col>
        </Row>
      </Container>
    </>
  );
}