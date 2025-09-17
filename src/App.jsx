import { BrowserRouter, Route, Routes, Navigate, useLocation, useNavigate } from "react-router-dom";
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
import HomeComponent from "../layouts/PrivateLayout";
import FavoritePets from "../pages/FavouritesPage/FavouritesComponent";
import NewAnimalComponent from "../components/NewAnimalComponent/NewAnimalComponent";
import { LoadScript } from "@react-google-maps/api";
import MyAnimals from "../components/MyAnimals/MyAnimals";
import EditAnimalComponent from "../components/EditAnimalComponent/EditAnimalComponent";
import ShelterPage from "../pages/ShelterPage/ShelterPageComponent";
import AdoptionRequestsPage from "../pages/RequestPage/AdoptionRequestsPage";
import AnimalsByAreaPage from "../pages/AnimalsbyLocation/AnimalsbyLocationComponent";
import Dashboard from "../pages/Dashboard/Dashboard";
import { useSelector } from "react-redux";
import ComingSoon from "../pages/ComingSoon/ComingSoon";
import EditUserProfile from "../components/UserProfile/UserProfile";

/** Redirección automática solo la primera vez que se entra a "/" por sesión.
 *  - Si userData?.role === "entity" → navega a /dashboard y marca la sesión.
 *  - Si la URL incluye ?stay → NO redirige.
 *  - Si el usuario vuelve manualmente a "/" en la misma sesión → NO redirige.
 */
function AutoRedirectRootOnce() {
  const { userData } = useSelector((s) => s.auth);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const isRoot = location.pathname === "/";
    if (!isRoot) return;

    const already = sessionStorage.getItem("autoRedirectDone");
    const bypass = new URLSearchParams(location.search).has("stay");

    if (!already && !bypass && userData?.role === "entity") {
      sessionStorage.setItem("autoRedirectDone", "1");
      navigate("/dashboard", { replace: true });
    }
  }, [location.pathname, location.search, userData, navigate]);

  return null;
}

function App() {
  useEffect(() => {
    // 1. Intentar leer lang guardado en localStorage
    const savedLang = localStorage.getItem("lang");

    if (savedLang) {
      i18n.changeLanguage(savedLang);
    } else {
      // 2. Si no hay lang guardado, detectar idioma del navegador
      const browserLang =
        navigator.languages?.[0] || navigator.language || "es";

      // Normalizar a dos letras (ej: "es-ES" -> "es")
      const langCode = browserLang.split("-")[0];

      i18n.changeLanguage(langCode);
    }
  }, []);


  const { userData } = useSelector((state) => state.auth);

  return (
    <LoadScript
      googleMapsApiKey={import.meta.env.VITE_GOOGLE_MAPS_API_KEY} // .env
      libraries={["places"]} // necesario para Autocomplete
      language="es"
    >
      <BrowserRouter>
        {/* Ejecuta la auto-redirección controlada al entrar a "/" */}
        <AutoRedirectRootOnce />

        <Routes>
          {/* Rutas públicas */}
          <Route path="/" element={<PublicLayout />}>
            {/* Index único: si no redirige por AutoRedirect, muestra Landing */}
            <Route index element={<LandingHome />} />
            <Route path="/pet/:id" element={<PetDetails />} />
            <Route path="/search-location" element={<SearchByLocation />} />
            <Route path="/bylocation" element={<AnimalsByAreaPage />} />
            <Route path="/favourites" element={<FavoritePets />} />
            <Route path="/myprofile" element={<EditUserProfile />} />

            <Route path="/shelter/:shelter_slug" element={<ShelterPage />} />

          </Route>

          <Route path="/register" element={<RegisterPageComponent />} />
          <Route path="/register-user" element={<RegisterUserComponent />} />
          <Route path="/logout" element={<LogoutPageComponent />} />

          {/* Rutas privadas: el layout es independiente, y cada página va protegida */}
          <Route element={<PrivateLayout />}>
                      <Route path="/comingsoon" element={<ComingSoon />} />

            <Route
              path="/profile"
              element={
                <PrivateRoute>
                  <ProfilePage />
                </PrivateRoute>
              }
            />
            <Route
              path="/dashboard"
              element={
                <PrivateRoute>
                  <Dashboard />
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

          {/* (Opcional) Fallback 404 */}
          {/* <Route path="*" element={<Navigate to="/" replace />} /> */}
        </Routes>
      </BrowserRouter>
    </LoadScript>
  );
}

export default App;
