import { BrowserRouter, Route, Routes, Navigate } from "react-router-dom";
import "./App.css";
import RegisterPageComponent from "../components/RegisterComponent/RegisterPageComponent";
import "bootstrap/dist/css/bootstrap.min.css";
import "@fortawesome/fontawesome-free/css/all.min.css";
import i18n from "./i18n";
import LogoutPageComponent from "../pages/LogoutComponent/LogoutComponent";
import ProfilePage from "../components/ProfileComponent/ProfilePageComponent";
import PrivateRoute from "./routes/PrivateRoute";
import PublicLayout from "../layouts/PublicLayout";
import LandingHome from "../pages/LandingHome/LandingHomeComponent";
import SearchByLocation from "../pages/SearchByLocation/SearchByLocation";
import PetDetails from "../pages/PetDetailsPage/PetDetailsPage";
import { useEffect } from "react";
import RegisterUserComponent from "../components/RegisterComponent/RegisterUserComponent";
import "@fortawesome/fontawesome-free/css/all.min.css";
import PrivateLayout from "../layouts/PrivateLayout";
import MainPageAdmin from "../pages/MainPageAdmin/MainPageAdmin";
import HomeComponent from "../layouts/PrivateLayout";
import FavoritePets from "../pages/FavouritesPage/FavouritesComponent";
import NewAnimalComponent from "../components/NewAnimalComponent/NewAnimalComponent";
import { LoadScript } from "@react-google-maps/api";
import MyAnimals from "../components/MyAnimals/MyAnimals";
import EditAnimalComponent from "../components/EditAnimalComponent/EditAnimalComponent";
import ShelterPage from "../pages/ShelterPage/ShelterPageComponent";
import AdoptionRequestsPage from "../pages/RequestPage/AdoptionRequestsPage";
import AnimalsByAreaPage from "../pages/AnimalsbyLocation/AnimalsbyLocationComponent";

function App() {
  useEffect(() => {
    const savedLang = localStorage.getItem("lang");
    if (savedLang) {
      i18n.changeLanguage(savedLang);
    }
  }, []);
  return (
    <LoadScript
      googleMapsApiKey={import.meta.env.VITE_GOOGLE_MAPS_API_KEY} // .env
      libraries={["places"]} // ⬅️ necesario para Autocomplete
      language="es"
    >
      <BrowserRouter>
        <Routes>
          {/* Rutas públicas */}
          <Route path="/" element={<PublicLayout />}>
            <Route index element={<LandingHome />} />
            <Route path="/pet/:id" element={<PetDetails />} />
            <Route path="/search-location" element={<SearchByLocation />} />
            <Route path="/bylocation" element={<AnimalsByAreaPage />} />

            <Route path="/favourites" element={<FavoritePets />} />
            <Route path="/shelter/:shelter_slug" element={<ShelterPage />} />
          </Route>

          <Route path="/register" element={<RegisterPageComponent />} />
          <Route path="/register-user" element={<RegisterUserComponent />} />
          <Route path="/logout" element={<LogoutPageComponent />} />

          {/* Rutas privadas: el layout es independiente, y cada página va protegida */}
          <Route element={<PrivateLayout />}>
            <Route
              path="/profile"
              element={
                <PrivateRoute>
                  <ProfilePage />
                </PrivateRoute>
              }
            />
            <Route
              path="/main"
              element={
                <PrivateRoute>
                  <MainPageAdmin />
                </PrivateRoute>
              }
            />

            <Route
              path="/animals/new-animal"
              element={
                <PrivateRoute>
                  <NewAnimalComponent />
                </PrivateRoute>
              }
            />
            <Route
              path="/animals/myanimals"
              element={
                <PrivateRoute>
                  <MyAnimals />
                </PrivateRoute>
              }
            />
            <Route
              path="/animals/:id/edit"
              element={
                <PrivateRoute>
                  <EditAnimalComponent />
                </PrivateRoute>
              }
            />
            <Route
              path="/adopciones/solicitudes"
              element={
                <PrivateRoute>
                  <AdoptionRequestsPage />
                </PrivateRoute>
              }
            />
          </Route>
        </Routes>
      </BrowserRouter>
    </LoadScript>
  );
}

export default App;
