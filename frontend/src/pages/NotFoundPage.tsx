import { Container } from 'react-bootstrap';
import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <Container className="py-5 text-center">
      <h1 style={{ fontSize: '6rem' }}>404</h1>
      <p className="lead">Página no encontrada</p>
      <Link to="/" className="btn btn-primary">
        Volver al inicio
      </Link>
    </Container>
  );
}
