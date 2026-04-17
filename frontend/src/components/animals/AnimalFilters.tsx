import { Form, Row, Col, Button } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { Select } from '../common/Select';

interface AnimalFiltersProps {
  onFilter: (filters: Record<string, string>) => void;
  initialValues?: Record<string, string>;
}

export function AnimalFilters({ onFilter, initialValues = {} }: AnimalFiltersProps) {
  const { register, handleSubmit } = useForm({
    defaultValues: initialValues,
  });

  return (
    <Form onSubmit={handleSubmit(onFilter)} className="mb-4">
      <Row className="g-3">
        <Col md={2}>
          <Select {...register('species')} defaultValue="">
            <option value="">Todas especies</option>
            <option value="dog">🐕 Perro</option>
            <option value="cat">🐈 Gato</option>
            <option value="rabbit">🐰 Conejo</option>
            <option value="bird">🐦 Pájaro</option>
            <option value="other">🐾 Otro</option>
          </Select>
        </Col>
        <Col md={2}>
          <Select {...register('size')} defaultValue="">
            <option value="">Todos tamaños</option>
            <option value="small">Pequeño</option>
            <option value="medium">Mediano</option>
            <option value="large">Grande</option>
            <option value="giant">Gigante</option>
          </Select>
        </Col>
        <Col md={2}>
          <Select {...register('gender')} defaultValue="">
            <option value="">Todos géneros</option>
            <option value="male">♂ Macho</option>
            <option value="female">♀ Hembra</option>
          </Select>
        </Col>
        <Col md={4}>
          <Form.Control {...register('q')} placeholder="Buscar por nombre..." />
        </Col>
        <Col md={2}>
          <Button type="submit" className="w-100">🔍 Buscar</Button>
        </Col>
      </Row>
    </Form>
  );
}
