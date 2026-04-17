import { Card, Badge, Button } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { toast } from '../common/Toast';
import { apiClient } from '../../api/client'

interface AnimalCardProps {
  animal: {
    id: string;
    name: string;
    species: string;
    breed?: string;
    size: string;
    gender: string;
    age: { years: number; months: number };
    images: { url: string; isPrimary: boolean }[];
    shelter_id: string;
    shelterName?: string;
    city?: string;
  };
  onFavoriteToggle?: () => void;
  isFavorite?: boolean;
}

export function AnimalCard({ animal, onFavoriteToggle, isFavorite }: AnimalCardProps) {
  const { isAuthenticated } = useAuth();
  const primaryImage = animal.images.find(img => img.isPrimary) || animal.images[0];

  const handleFavorite = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isAuthenticated) {
      toast.error('Inicia sesión para guardar favoritos');
      return;
    }
    try {
      await apiClient.post(`/favorites/${animal.id}/toggle`, {});
      onFavoriteToggle?.();
      toast.success(isFavorite ? 'Eliminado de favoritos' : 'Añadido a favoritos');
    } catch {
      toast.error('Error al actualizar favoritos');
    }
  };

  const speciesIcon = animal.species === 'dog' ? '🐕' : animal.species === 'cat' ? '🐈' : '🐾';
  const genderIcon = animal.gender === 'male' ? '♂' : '♀';
  const sizeLabel: Record<string, string> = { small: 'Pequeño', medium: 'Mediano', large: 'Grande', giant: 'Gigante' };

  return (
    <Card as={Link} to={`/animals/${animal.id}`} className="text-decoration-none h-100">
      <div style={{ position: 'relative' }}>
        {primaryImage ? (
          <Card.Img variant="top" src={primaryImage.url} alt={animal.name} style={{ height: '200px', objectFit: 'cover' }} />
        ) : (
          <div className="bg-secondary d-flex align-items-center justify-content-center" style={{ height: '200px' }}>
            <span style={{ fontSize: '3rem' }}>{speciesIcon}</span>
          </div>
        )}
        <Button
          variant={isFavorite ? 'danger' : 'light'}
          className="position-absolute top-0 end-0 m-2 rounded-circle p-2"
          onClick={handleFavorite}
          style={{ lineHeight: 1 }}
        >
          {isFavorite ? '❤' : '🤍'}
        </Button>
      </div>
      <Card.Body>
        <Card.Title className="d-flex justify-content-between align-items-start">
          <span>{animal.name}</span>
          <Badge bg={animal.gender === 'male' ? 'info' : 'warning'}>{genderIcon}</Badge>
        </Card.Title>
        <Card.Text className="text-muted small">
          {animal.shelterName && <span>🏠 {animal.shelterName}</span>}
          {animal.city && <span> 📍 {animal.city}</span>}
        </Card.Text>
        <div className="d-flex gap-2 flex-wrap">
          <Badge bg="secondary">{speciesIcon} {animal.species}</Badge>
          <Badge bg="secondary">🐾 {sizeLabel[animal.size] || animal.size}</Badge>
          <Badge bg="secondary">{animal.age?.years || 0}a {animal.age?.months || 0}m</Badge>
        </div>
      </Card.Body>
    </Card>
  );
}
