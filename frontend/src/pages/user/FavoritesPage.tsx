import { useEffect, useState } from 'react';
import { Container, Button } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import { AnimalGallery } from '../../components/animals/AnimalGallery';
import { Loader } from '../../components/common/Loader';
import { toast } from '../../components/common/Toast';
import { api } from '../../api/client';

export function FavoritesPage() {
  const navigate = useNavigate();
  const [animals, setAnimals] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [favorites, setFavorites] = useState<string[]>([]);

  useEffect(() => {
    loadFavorites();
  }, []);

  const loadFavorites = async () => {
    try {
      const data = await api.get('/favorites');
      setAnimals(data.animals || []);
      setFavorites(data.animals.map((a: any) => a.id) || []);
    } catch {
      toast.error('Error cargando favoritos');
    } finally {
      setIsLoading(false);
    }
  };

  const handleToggleFavorite = async (animalId: string) => {
    try {
      await api.post(`/favorites/${animalId}/toggle`, {});
      setAnimals(animals.filter(a => a.id !== animalId));
      toast.success('Eliminado de favoritos');
    } catch {
      toast.error('Error al actualizar');
    }
  };

  return (
    <Container className="py-5">
      <h1 className="mb-4">❤️ Mis favoritos</h1>
      {isLoading ? (
        <Loader />
      ) : (
        <AnimalGallery
          animals={animals}
          favorites={favorites}
          onFavoriteToggle={handleToggleFavorite}
        />
      )}
    </Container>
  );
}