import { useState } from 'react';
import { Container, Card, Form, Row, Col, Button, Alert } from 'react-bootstrap';
import { useNavigate, useParams } from 'react-router-dom';
import { useForm, Controller } from 'react-hook-form';
import { toast } from '../../components/common/Toast';
import { api } from '../../api/client';
import { Select } from '../../components/common/Select';

interface AnimalForm {
  name: string;
  species: string;
  size: string;
  gender: string;
  age_years: number;
  age_months: number;
  description: string;
  breed?: string;
  neutered: boolean;
  vaccinated: boolean;
  microchipped: boolean;
}

export function NewAnimalPage() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const isEditing = !!id;
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const { register, handleSubmit, control, setValue, watch } = useForm<AnimalForm>({
    defaultValues: {
      species: 'dog',
      size: 'medium',
      gender: 'male',
      age_years: 0,
      age_months: 0,
      neutered: false,
      vaccinated: false,
      microchipped: false,
    }
  });

  const onSubmit = async (data: AnimalForm) => {
    setIsLoading(true);
    setError('');
    try {
      if (isEditing) {
        await api.put(`/animals/${id}`, data);
        toast.success('Animal actualizado');
      } else {
        await api.post('/animals', data);
        toast.success('Animal creado');
      }
      navigate('/entity/animals');
    } catch (err: any) {
      setError(err.message || 'Error al guardar');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Container className="py-4">
      <Card>
        <Card.Header>
          <h4>{isEditing ? '✏️ Editar animal' : '🐕 Nuevo animal'}</h4>
        </Card.Header>
        <Card.Body>
          {error && <Alert variant="danger">{error}</Alert>}

          <Form onSubmit={handleSubmit(onSubmit)}>
            <Row className="g-3">
              <Col md={6}>
                <Form.Group>
                  <Form.Label>Nombre *</Form.Label>
                  <Form.Control {...register('name', { required: true })} />
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group>
                  <Form.Label>Especie *</Form.Label>
                  <Controller
                    name="species"
                    control={control}
                    render={({ field }) => (
                      <Select {...field}>
                        <option value="dog">🐕 Perro</option>
                        <option value="cat">🐈 Gato</option>
                        <option value="rabbit">🐰 Conejo</option>
                        <option value="bird">🐦 Pájaro</option>
                        <option value="other">🐾 Otro</option>
                      </Select>
                    )}
                  />
                </Form.Group>
              </Col>
              <Col md={4}>
                <Form.Group>
                  <Form.Label>Raza</Form.Label>
                  <Form.Control {...register('breed')} placeholder="Ej: Mestizo, Labrador..." />
                </Form.Group>
              </Col>
              <Col md={4}>
                <Form.Group>
                  <Form.Label>Tamaño *</Form.Label>
                  <Controller
                    name="size"
                    control={control}
                    render={({ field }) => (
                      <Select {...field}>
                        <option value="small">Pequeño</option>
                        <option value="medium">Mediano</option>
                        <option value="large">Grande</option>
                        <option value="giant">Gigante</option>
                      </Select>
                    )}
                  />
                </Form.Group>
              </Col>
              <Col md={4}>
                <Form.Group>
                  <Form.Label>Género *</Form.Label>
                  <Controller
                    name="gender"
                    control={control}
                    render={({ field }) => (
                      <Select {...field}>
                        <option value="male">♂ Macho</option>
                        <option value="female">♀ Hembra</option>
                      </Select>
                    )}
                  />
                </Form.Group>
              </Col>
              <Col md={3}>
                <Form.Group>
                  <Form.Label>Edad (años)</Form.Label>
                  <Form.Control type="number" {...register('age_years')} min={0} />
                </Form.Group>
              </Col>
              <Col md={3}>
                <Form.Group>
                  <Form.Label>Edad (meses)</Form.Label>
                  <Form.Control type="number" {...register('age_months')} min={0} max={11} />
                </Form.Group>
              </Col>
              <Col md={12}>
                <Form.Group>
                  <Form.Label>Descripción</Form.Label>
                  <Form.Control as="textarea" rows={4} {...register('description')} placeholder="Describe la personalidad e historia del animal..." />
                </Form.Group>
              </Col>
              <Col md={4}>
                <Form.Check type="checkbox" label="Esterilizado" {...register('neutered')} />
                <Form.Check type="checkbox" label="Vacunado" {...register('vaccinated')} />
                <Form.Check type="checkbox" label="Microchip" {...register('microchipped')} />
              </Col>
            </Row>

            <div className="d-flex gap-3 mt-4">
              <Button type="submit" variant="primary" disabled={isLoading}>
                {isLoading ? 'Guardando...' : '💾 Guardar'}
              </Button>
              <Button variant="secondary" onClick={() => navigate('/entity/animals')}>
                Cancelar
              </Button>
            </div>
          </Form>
        </Card.Body>
      </Card>
    </Container>
  );
}
