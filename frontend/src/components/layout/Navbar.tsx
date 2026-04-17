import { Container, Navbar as BSNavbar, Nav, NavDropdown } from 'react-bootstrap';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';

export function Navbar() {
  const { isAuthenticated, user, logout } = useAuth();
  const { language, setLanguage, t } = useLanguage();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <BSNavbar bg="primary" variant="dark" sticky="top" expand="lg">
      <Container>
        <BSNavbar.Brand as={Link} to="/">
          <img src="/logo.svg" alt="Azoopta" height="30" />
        </BSNavbar.Brand>
        <BSNavbar.Toggle />
        <BSNavbar.Collapse>
          <Nav className="me-auto">
            <Nav.Link as={Link} to="/animals">{t('nav.animals')}</Nav.Link>
            <Nav.Link as={Link} to="/shelters">{t('nav.shelters')}</Nav.Link>
          </Nav>
          <Nav>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value as 'es' | 'en')}
              className="me-2 form-select"
              style={{ width: 'auto' }}
            >
              <option value="es">Español</option>
              <option value="en">English</option>
            </select>
            {isAuthenticated ? (
              <NavDropdown title={user?.first_name || 'Usuario'} id="user-dropdown">
                <NavDropdown.Item as={Link} to="/entity/dashboard">
                  {t('nav.dashboard')}
                </NavDropdown.Item>
                <NavDropdown.Divider />
                <NavDropdown.Item onClick={handleLogout}>
                  {t('nav.logout')}
                </NavDropdown.Item>
              </NavDropdown>
            ) : (
              <Link to="/login" className="btn btn-secondary btn-sm">
                {t('nav.login')}
              </Link>
            )}
          </Nav>
        </BSNavbar.Collapse>
      </Container>
    </BSNavbar>
  );
}
