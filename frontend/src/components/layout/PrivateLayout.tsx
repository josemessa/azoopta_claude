import { Outlet, Navigate } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Navbar } from './Navbar';
import { useAuth } from '../../context/AuthContext';
import { Toaster } from '../common/Toast';

export function PrivateLayout() {
  const { isAuthenticated, user } = useAuth();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  const isEntity = user?.role === 'entity';

  return (
    <>
      <Navbar />
      <div className="d-flex">
        {isEntity && <Sidebar />}
        <main className="flex-grow-1 p-4">
          <Outlet />
        </main>
      </div>
      <Toaster position="top-right" />
    </>
  );
}
