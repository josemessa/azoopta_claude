import { Row, Col } from 'react-bootstrap';
import { AnimalCard } from './AnimalCard';
import { AnimalCardSkeleton } from './AnimalCardSkeleton';

interface AnimalGalleryProps {
  animals: any[];
  isLoading?: boolean;
  onFavoriteToggle?: (animalId: string) => void;
  favorites?: string[];
}

export function AnimalGallery({ animals, isLoading, onFavoriteToggle, favorites = [] }: AnimalGalleryProps) {
  if (isLoading) {
    return (
      <Row className="g-4">
        {[...Array(8)].map((_, i) => (
          <Col key={i} sm={6} md={4} lg={3}>
            <AnimalCardSkeleton />
          </Col>
        ))}
      </Row>
    );
  }

  if (animals.length === 0) {
    return (
      <div className="text-center py-5">
        <p className="text-muted">No se encontraron animales con esos criterios.</p>
      </div>
    );
  }

  return (
    <Row className="g-4">
      {animals.map((animal) => (
        <Col key={animal.id} sm={6} md={4} lg={3}>
          <AnimalCard
            animal={animal}
            isFavorite={favorites.includes(animal.id)}
            onFavoriteToggle={() => onFavoriteToggle?.(animal.id)}
          />
        </Col>
      ))}
    </Row>
  );
}
