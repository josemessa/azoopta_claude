import { useEffect, useState } from 'react';
import { Container, Pagination } from 'react-bootstrap';
import { useSearchParams } from 'react-router-dom';
import { AnimalGallery } from '../../components/animals/AnimalGallery';
import { AnimalFilters } from '../../components/animals/AnimalFilters';
import { apiClient } from '../../api/client';

interface AnimalsResponse {
  animals: any[];
  total: number;
}

export function AnimalsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [animals, setAnimals] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);

  const filters = {
    species: searchParams.get('species') || '',
    size: searchParams.get('size') || '',
    gender: searchParams.get('gender') || '',
    q: searchParams.get('q') || '',
  };

  useEffect(() => {
    loadAnimals();
  }, [searchParams, page]);

  const loadAnimals = async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams(filters);
      params.set('page', String(page));
      params.set('limit', '12');
      if (!params.has('status')) params.set('status', '1');

      const data = await apiClient.get<AnimalsResponse>(`/animals?${params}`);
      setAnimals(data.animals);
      setTotal(data.total);
    } catch (error) {
      console.error('Error loading animals:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleFilter = (newFilters: Record<string, string>) => {
    const params = new URLSearchParams(newFilters);
    setSearchParams(params);
    setPage(1);
  };

  const totalPages = Math.ceil(total / 12);

  return (
    <Container className="py-5">
      <h1 className="mb-4">🐾 Todos los animales</h1>
      <AnimalFilters onFilter={handleFilter} initialValues={filters} />

      <p className="text-muted mb-3">{total} animales encontrados</p>

      <AnimalGallery animals={animals} isLoading={isLoading} />

      {totalPages > 1 && (
        <Pagination className="justify-content-center mt-4">
          <Pagination.Prev onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} />
          {[...Array(totalPages)].map((_, i) => (
            <Pagination.Item key={i + 1} active={page === i + 1} onClick={() => setPage(i + 1)}>
              {i + 1}
            </Pagination.Item>
          ))}
          <Pagination.Next onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages} />
        </Pagination>
      )}
    </Container>
  );
}