import { useEffect, useState } from 'react';
import { Container } from 'react-bootstrap';
import { AnimalGallery } from '../../components/animals/AnimalGallery';
import { Loader } from '../../components/common/Loader';
import { toast } from '../../components/common/Toast';
import { apiClient } from '../../api/client';

interface FavoriteAnimal {
  id: string;
  [key: string]: any;
}

interface FavoritesResponse {
  animals: FavoriteAnimal[];
}

export function FavoritesPage() {
  const [animals, setAnimals] = useState<FavoriteAnimal[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [favorites, setFavorites] = useState<string[]>([]);

  useEffect(() => {
    loadFavorites();
  }, []);

  const loadFavorites = async () => {
    try {
      const data = await apiClient.get<FavoritesResponse>('/favorites');
      setAnimals(data.animals || []);
      setFavorites((data.animals || []).map((a) => a.id));
    } catch {
      toast.error('Error cargando favoritos');
    } finally {
      setIsLoading(false);
    }
  };

  const handleToggleFavorite = async (animalId: string) => {
    try {
      await apiClient.post(`/favorites/${animalId}/toggle`, {});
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