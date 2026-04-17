import { Routes, Route } from 'react-router-dom';
import { PublicLayout } from './components/layout/PublicLayout';
import { PrivateLayout } from './components/layout/PrivateLayout';
import { HomePage } from './pages/public/HomePage';
import { AnimalsPage } from './pages/public/AnimalsPage';
import { AnimalDetailPage } from './pages/public/AnimalDetailPage';
import { SheltersPage } from './pages/public/SheltersPage';
import { ShelterProfilePage } from './pages/public/ShelterProfilePage';
import { LoginPage } from './pages/auth/LoginPage';
import { RegisterUserPage } from './pages/auth/RegisterUserPage';
import { FavoritesPage } from './pages/user/FavoritesPage';
import { MyRequestsPage } from './pages/user/MyRequestsPage';
import { DashboardPage } from './pages/entity/DashboardPage';
import { AnimalsPage as EntityAnimalsPage } from './pages/entity/AnimalsPage';
import { NewAnimalPage } from './pages/entity/NewAnimalPage';
import { RequestsPage } from './pages/entity/RequestsPage';
import { NotFoundPage } from './pages/NotFoundPage';

function App() {
  return (
    <Routes>
      {/* Public routes with layout */}
      <Route element={<PublicLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/animals" element={<AnimalsPage />} />
        <Route path="/animals/:id" element={<AnimalDetailPage />} />
        <Route path="/shelters" element={<SheltersPage />} />
        <Route path="/shelters/:slug" element={<ShelterProfilePage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterUserPage />} />
        <Route path="/favorites" element={<FavoritesPage />} />
        <Route path="/myrequests" element={<MyRequestsPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>

      {/* Entity dashboard routes */}
      <Route element={<PrivateLayout />}>
        <Route path="/entity/dashboard" element={<DashboardPage />} />
        <Route path="/entity/animals" element={<EntityAnimalsPage />} />
        <Route path="/entity/animals/new" element={<NewAnimalPage />} />
        <Route path="/entity/animals/:id/edit" element={<NewAnimalPage />} />
        <Route path="/entity/requests" element={<RequestsPage />} />
      </Route>
    </Routes>
  );
}

export default App;
