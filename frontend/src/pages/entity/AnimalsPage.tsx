import { useEffect, useState } from 'react';
import { Table, Badge as BSBadge, Dropdown } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { Loader } from '../../components/common/Loader';
import { toast } from '../../components/common';
import { apiClient } from '../../api/client';

export function AnimalsPage() {
  const [animals, setAnimals] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadAnimals();
  }, []);

  const loadAnimals = async () => {
    try {
      const { animals: data } = await apiClient.get<{ animals: any[] }>('/animals?limit=100');
      setAnimals(data);
    } catch {
      toast.error('Error cargando animales');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('¿Eliminar este animal?')) return;
    try {
      await apiClient.delete(`/animals/${id}`);
      setAnimals(animals.filter(a => a.id !== id));
      toast.success('Animal eliminado');
    } catch {
      toast.error('Error al eliminar');
    }
  };

  const statusBadge: Record<number, { label: string; bg: string }> = {
    0: { label: 'Borrador', bg: 'secondary' },
    1: { label: 'Disponible', bg: 'success' },
    2: { label: 'Reservado', bg: 'warning' },
    3: { label: 'Adoptado', bg: 'info' },
    4: { label: 'Médico', bg: 'danger' },
  };

  if (isLoading) return <Loader />;

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h1>🐕 Mis animales</h1>
        <Link to="/entity/animals/new" className="btn btn-primary">
          + Nuevo animal
        </Link>
      </div>

      <Table hover responsive>
        <thead>
          <tr>
            <th>Nombre</th>
            <th>Especie</th>
            <th>Estado</th>
            <th>Vistas</th>
            <th>Acciones</th>
          </tr>
        </thead>
        <tbody>
          {animals.map(animal => (
            <tr key={animal.id}>
              <td>{animal.name}</td>
              <td>{animal.species}</td>
              <td>
                <BSBadge bg={statusBadge[animal.status]?.bg}>
                  {statusBadge[animal.status]?.label}
                </BSBadge>
              </td>
              <td>{animal.views}</td>
              <td>
                <Dropdown>
                  <Dropdown.Toggle variant="secondary" size="sm" />
                  <Dropdown.Menu>
                    <Dropdown.Item as={Link} to={`/entity/animals/${animal.id}/edit`}>
                      ✏️ Editar
                    </Dropdown.Item>
                    <Dropdown.Divider />
                    <Dropdown.Item onClick={() => handleDelete(animal.id)} className="text-danger">
                      🗑️ Eliminar
                    </Dropdown.Item>
                  </Dropdown.Menu>
                </Dropdown>
              </td>
            </tr>
          ))}
        </tbody>
      </Table>

      {animals.length === 0 && (
        <p className="text-center text-muted py-5">
          No tienes animales registrados.
          <Link to="/entity/animals/new" className="btn btn-link">Crea el primero</Link>
        </p>
      )}
    </div>
  );
}
