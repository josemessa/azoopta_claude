import { BrowserRouter, Route, Routes, Navigate } from "react-router-dom";
import './App.css'
import RegisterPageComponent from '../components/RegisterComponent/RegisterPageComponent';
import 'bootstrap/dist/css/bootstrap.min.css';
import '@fortawesome/fontawesome-free/css/all.min.css';
import i18n from './i18n';
import LogoutPageComponent from '../pages/LogoutComponent/LogoutComponent';
import ProfilePage from '../components/ProfileComponent/ProfilePageComponent';
import PrivateRoute from './routes/PrivateRoute';
import PublicLayout from "../layouts/PublicLayout";
import LandingHome from "../pages/LandingHome/LandingHomeComponent";
import SearchByLocation from "../components/SearchByLocation/SearchByLocation";
import PetDetails from "../pages/PetDetailsPage/PetDetailsPage";
import { useEffect } from "react";
import RegisterUserComponent from "../components/RegisterComponent/RegisterUserComponent";
import '@fortawesome/fontawesome-free/css/all.min.css';
import PrivateLayout from "../layouts/PrivateLayout";
import MainPageAdmin from "../pages/MainPageAdmin/MainPageAdmin";
import HomeComponent from "../layouts/PrivateLayout";
import FavoritePets from "../pages/FavouritesPage/FavouritesComponent";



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
        <Route path="/favourites" element={<FavoritePets />} />
        </Route>
        <Route path="/register" element={<RegisterPageComponent />} />
        <Route path="/register-user" element={<RegisterUserComponent />} />
        <Route path="/logout" element={<LogoutPageComponent />} />

        {/* Rutas privadas (con sidebar permanente) */}
        <Route
          element={
            <PrivateRoute>
              <PrivateLayout />
            </PrivateRoute>
          }>        
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/main" element={<MainPageAdmin />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
