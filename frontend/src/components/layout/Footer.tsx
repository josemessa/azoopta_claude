import { Container, Row, Col } from 'react-bootstrap';

export function Footer() {
  return (
    <footer className="bg-primary text-white py-4 mt-5">
      <Container>
        <Row>
          <Col md={4}>
            <h5>Azoopta</h5>
            <p className="text-white-50">
              Plataforma de adopción de animales. Dale una segunda oportunidad a tu mejor compañero.
            </p>
          </Col>
          <Col md={4}>
            <h5>Enlaces</h5>
            <ul className="list-unstyled">
              <li><a href="/animals" className="text-white-50">Animales</a></li>
              <li><a href="/shelters" className="text-white-50">Protectoras</a></li>
              <li><a href="/about" className="text-white-50">Cómo funciona</a></li>
            </ul>
          </Col>
          <Col md={4}>
            <h5>Legal</h5>
            <ul className="list-unstyled">
              <li><a href="/legal/terms" className="text-white-50">Términos</a></li>
              <li><a href="/legal/privacy" className="text-white-50">Privacidad</a></li>
            </ul>
          </Col>
        </Row>
        <hr className="bg-white" />
        <p className="text-center text-white-50 mb-0">
          © 2026 Azoopta. Todos los derechos reservados.
        </p>
      </Container>
    </footer>
  );
}
