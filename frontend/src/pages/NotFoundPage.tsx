import { Container, Button } from 'react-bootstrap';
import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <Container className="py-5 text-center">
      <h1 style={{ fontSize: '6rem' }}>404</h1>
      <p className="lead">Página no encontrada</p>
      <Button as={Link} to="/" variant="primary">
        Volver al inicio
      </Button>
    </Container>
  );
}
