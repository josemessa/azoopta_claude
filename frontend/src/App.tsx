import { Routes, Route } from 'react-router-dom';
import { Layout } from './components/Layout';
import HomePage from './pages/HomePage';
import AnimalsPage from './pages/AnimalsPage';
import AnimalDetailPage from './pages/AnimalDetailPage';
import SheltersPage from './pages/SheltersPage';
import ShelterDetailPage from './pages/ShelterDetailPage';
import FavoritesPage from './pages/FavoritesPage';
import MyRequestsPage from './pages/MyRequestsPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import EntityDashboard from './pages/entity/Dashboard';
import EntityAnimalsPage from './pages/entity/AnimalsPage';
import EntityAnimalNewPage from './pages/entity/AnimalNewPage';
import EntityAnimalEditPage from './pages/entity/AnimalEditPage';
import EntityRequestsPage from './pages/entity/RequestsPage';

function App() {
  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="animals" element={<AnimalsPage />} />
        <Route path="animals/:id" element={<AnimalDetailPage />} />
        <Route path="shelters" element={<SheltersPage />} />
        <Route path="shelters/:slug" element={<ShelterDetailPage />} />
        <Route path="favorites" element={<FavoritesPage />} />
        <Route path="myrequests" element={<MyRequestsPage />} />
        <Route path="login" element={<LoginPage />} />
        <Route path="register" element={<RegisterPage />} />
      </Route>
      <Route path="/entity" element={<EntityDashboard />} />
      <Route path="/entity/animals" element={<EntityAnimalsPage />} />
      <Route path="/entity/animals/new" element={<EntityAnimalNewPage />} />
      <Route path="/entity/animals/:id/edit" element={<EntityAnimalEditPage />} />
      <Route path="/entity/requests" element={<EntityRequestsPage />} />
    </Routes>
  );
}

export default App;
