import React from 'react';
import { Container, Row, Col, Card } from 'react-bootstrap';

const MainPageAdmin = () => {
  return (
    <Container fluid className="py-5 bg-light">
      <Row className="justify-content-center">
        <Col md={8} lg={6}>
          <Card className="shadow-lg text-center">
            <Card.Body>
              <h1 className="mb-3">🐾 ¡Bienvenido/a al panel de administración!</h1>
              <p className="lead">
                Desde aquí podrás gestionar las protectoras de animales registradas, revisar
                sus publicaciones, y mantener el control de la plataforma.
              </p>
              <hr />
              <p className="text-muted">
                Usa el menú de navegación para acceder a la gestión de usuarios, animales, adopciones,
                y más herramientas disponibles para facilitar tu labor.
              </p>
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Container>
  );
};

export default MainPageAdmin;
