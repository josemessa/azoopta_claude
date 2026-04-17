import { Nav } from 'react-bootstrap';
import { Link, useLocation } from 'react-router-dom';

const sidebarItems = [
  { path: '/entity/dashboard', icon: '🏠', label: 'Dashboard' },
  { path: '/entity/animals', icon: '🐕', label: 'Animales' },
  { path: '/entity/requests', icon: '📋', label: 'Solicitudes' },
  { path: '/entity/donations', icon: '💰', label: 'Donaciones' },
  { path: '/entity/profile', icon: '👤', label: 'Perfil' },
];

export function Sidebar() {
  const location = useLocation();

  return (
    <Nav className="flex-column bg-light p-3 vh-100" style={{ width: '250px' }}>
      {sidebarItems.map((item) => (
        <Nav.Link
          key={item.path}
          as={Link}
          to={item.path}
          className={`d-flex align-items-center gap-2 ${location.pathname === item.path ? 'bg-primary text-white' : ''}`}
        >
          <span>{item.icon}</span>
          {item.label}
        </Nav.Link>
      ))}
    </Nav>
  );
}
