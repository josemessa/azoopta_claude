import { useState } from 'react';
import { Container, Card, Form, Button, Alert, Row, Col } from 'react-bootstrap';
import { useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { Input } from '../../components/common/Input';
import { toast } from '../../components/common/Toast';
import { apiClient } from '../../api/client'

interface RegisterForm {
  email: string;
  password: string;
  confirmPassword: string;
  firstName: string;
  lastName: string;
  phone?: string;
}

export function RegisterUserPage() {
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const { register, handleSubmit, watch, formState: { errors } } = useForm<RegisterForm>();
  const password = watch('password');

  const onSubmit = async (data: RegisterForm) => {
    if (data.password !== data.confirmPassword) {
      setError('Las contraseñas no coinciden');
      return;
    }
    setIsLoading(true);
    setError('');
    try {
      await apiClient.post('/auth/register', {
        email: data.email,
        password: data.password,
        firstName: data.firstName,
        lastName: data.lastName,
        phone: data.phone,
      });
      toast.success('¡Cuenta creada! Revisa tu email para verificarla.');
      navigate('/login');
    } catch (err: any) {
      setError(err.message || 'Error al registrar');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Container className="py-5 d-flex justify-content-center">
      <Card style={{ width: '100%', maxWidth: '500px' }}>
        <Card.Body className="p-4">
          <h2 className="text-center mb-4">👤 Crear cuenta de usuario</h2>

          {error && <Alert variant="danger">{error}</Alert>}

          <Form onSubmit={handleSubmit(onSubmit)}>
            <Row>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Nombre *</Form.Label>
                  <Input {...register('firstName', { required: true })} isInvalid={!!errors.firstName} />
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Apellidos *</Form.Label>
                  <Input {...register('lastName', { required: true })} isInvalid={!!errors.lastName} />
                </Form.Group>
              </Col>
            </Row>
            <Form.Group className="mb-3">
              <Form.Label>Email *</Form.Label>
              <Input type="email" {...register('email', { required: true })} isInvalid={!!errors.email} />
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>Teléfono</Form.Label>
              <Input type="tel" {...register('phone')} />
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>Contraseña *</Form.Label>
              <Input type="password" {...register('password', { required: true, minLength: 8 })} isInvalid={!!errors.password} />
              <Form.Text className="text-muted">Mínimo 8 caracteres</Form.Text>
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>Confirmar contraseña *</Form.Label>
              <Input type="password" {...register('confirmPassword', { required: true, validate: v => v === password })} isInvalid={!!errors.confirmPassword} />
              {errors.confirmPassword && <Form.Control.Feedback type="invalid">Las contraseñas no coinciden</Form.Control.Feedback>}
            </Form.Group>
            <Form.Check type="checkbox" label="Acepto los términos y condiciones" className="mb-3" />
            <Button type="submit" variant="primary" className="w-100" disabled={isLoading}>
              {isLoading ? 'Creando cuenta...' : 'Crear cuenta'}
            </Button>
          </Form>

          <div className="text-center mt-3">
            ¿Ya tienes cuenta? <Link to="/login">Inicia sesión</Link>
          </div>
        </Card.Body>
      </Card>
    </Container>
  );
}