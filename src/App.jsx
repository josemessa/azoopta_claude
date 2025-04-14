import { BrowserRouter, Route, Routes, Navigate } from "react-router-dom";
import './App.css'
import RegisterPageComponent from '../components/RegisterComponent/RegisterPageComponent';
import LoginPageComponent from '../components/LoginComponent/LoginPageComponent';
import 'bootstrap/dist/css/bootstrap.min.css';
import '@fortawesome/fontawesome-free/css/all.min.css';
import i18n from './i18n';
import LogoutPageComponent from '../components/LogoutComponent/LogoutComponent';
import ProfilePage from '../components/ProfilePageComponent/ProfilePageComponent';
import MainLayout from './MainLayout';
import PrivateRoute from './routes/PrivateRoute';
import PublicLayout from "./PublicLayout";
import LandingHome from "../components/LandingHome/LandingHomeCompanent";

function App() {
  const savedLang = localStorage.getItem("lang");
  if (savedLang) {
    i18n.changeLanguage(savedLang);
  }
  return (
    <BrowserRouter>
      <Routes>
        {/* Rutas públicas */}
        <Route path="/" element={<PublicLayout />}> 
        <Route index element={<LandingHome />} />
        </Route>
        <Route path="/login" element={<LoginPageComponent />} />
        <Route path="/register" element={<RegisterPageComponent />} />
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
