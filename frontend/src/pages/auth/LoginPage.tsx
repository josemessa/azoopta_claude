import { useState } from 'react';
import { Container, Card, Form, Button, Alert, Tabs, Tab } from 'react-bootstrap';
import { useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { Input } from '../../components/common/Input';
import { toast } from '../../components/common/Toast';
import { useAuth } from '../../context/AuthContext';

interface LoginForm {
  email: string;
  password: string;
}

export function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const { register, handleSubmit, formState: { errors } } = useForm<LoginForm>();

  const onSubmit = async (data: LoginForm) => {
    setIsLoading(true);
    setError('');
    try {
      await login({ email: data.email, password: data.password });
      toast.success('¡Bienvenido!');
      navigate('/');
    } catch (err: any) {
      setError(err.message || 'Credenciales inválidas');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Container className="py-5 d-flex justify-content-center">
      <Card style={{ width: '100%', maxWidth: '450px' }}>
        <Card.Body className="p-4">
          <h2 className="text-center mb-4">🔐 Iniciar sesión</h2>

          {error && <Alert variant="danger">{error}</Alert>}

          <Tabs defaultActiveKey="user" className="mb-4">
            <Tab eventKey="user" title="Usuario">
              <Form onSubmit={handleSubmit(onSubmit)}>
                <Form.Group className="mb-3">
                  <Form.Label>Email</Form.Label>
                  <Input type="email" {...register('email', { required: true })} isInvalid={!!errors.email} />
                </Form.Group>
                <Form.Group className="mb-3">
                  <Form.Label>Contraseña</Form.Label>
                  <Input type="password" {...register('password', { required: true })} isInvalid={!!errors.password} />
                </Form.Group>
                <Button type="submit" variant="primary" className="w-100" disabled={isLoading}>
                  {isLoading ? 'Cargando...' : 'Entrar'}
                </Button>
              </Form>
            </Tab>
            <Tab eventKey="entity" title="Protectora">
              <Form onSubmit={handleSubmit(onSubmit)}>
                <Form.Group className="mb-3">
                  <Form.Label>Email de la protectora</Form.Label>
                  <Input type="email" {...register('email', { required: true })} isInvalid={!!errors.email} />
                </Form.Group>
                <Form.Group className="mb-3">
                  <Form.Label>Contraseña</Form.Label>
                  <Input type="password" {...register('password', { required: true })} isInvalid={!!errors.password} />
                </Form.Group>
                <Button type="submit" variant="primary" className="w-100" disabled={isLoading}>
                  {isLoading ? 'Cargando...' : 'Entrar como protectora'}
                </Button>
              </Form>
            </Tab>
          </Tabs>

          <div className="text-center mt-3">
            <Link to="/forgot-password">¿Olvidaste tu contraseña?</Link>
          </div>
          <hr />
          <div className="text-center">
            ¿No tienes cuenta? <Link to="/register">Regístrate</Link>
          </div>
        </Card.Body>
      </Card>
    </Container>
  );
}