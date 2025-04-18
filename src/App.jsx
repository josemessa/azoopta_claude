import { BrowserRouter, Route, Routes, Navigate } from "react-router-dom";
import './App.css'
import RegisterPageComponent from '../components/RegisterComponent/RegisterPageComponent';
import LoginPageComponent from '../pages/LoginComponent/LoginPageComponent';
import 'bootstrap/dist/css/bootstrap.min.css';
import '@fortawesome/fontawesome-free/css/all.min.css';
import i18n from './i18n';
import LogoutPageComponent from '../pages/LogoutComponent/LogoutComponent';
import ProfilePage from '../components/ProfileComponent/ProfilePageComponent';
import MainLayout from '../layouts/MainLayout';
import PrivateRoute from './routes/PrivateRoute';
import PublicLayout from "../layouts/PublicLayout";
import LandingHome from "../pages/LandingHome/LandingHomeCompanent";
import SearchByLocation from "../components/SearchByLocation/SearchByLocation";
import PetDetails from "../pages/PetDetailsPage/PetDetailsPage";
import { useEffect } from "react";
import RegisterUserComponent from "../components/RegisterComponent/RegisterUserComponent";
import ShelterAnimalsPage from "../pages/ShelterAnimalsPage/ShelterAnimalsPage";

function App() {
  useEffect(() => {
    const savedLang = localStorage.getItem("lang");
    if (savedLang) {
      i18n.changeLanguage(savedLang);
    }
  }, []);
  return (
    <BrowserRouter>
      <Routes>
        {/* Rutas públicas */}
        <Route path="/" element={<PublicLayout />}> 
        <Route index element={<LandingHome />} />
        <Route path="/pet/:id" element={<PetDetails />} />
        <Route path="/search-location" element={<SearchByLocation />} />
        </Route>
        <Route path="/login" element={<LoginPageComponent />} />
        <Route path="/register" element={<RegisterPageComponent />} />
        <Route path="/register-user" element={<RegisterUserComponent />} />

        <Route path="/logout" element={<LogoutPageComponent />} />

        {/* Rutas privadas (con sidebar permanente) */}
        <Route
          element={
            <PrivateRoute>
              <MainLayout />
            </PrivateRoute>
          }>        
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/" element={<Navigate to="/login" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
