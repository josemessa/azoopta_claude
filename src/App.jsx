import { BrowserRouter, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import "./App.css";
import RegisterPageComponent from "../src/components/RegisterComponent/RegisterPageComponent";
import "bootstrap/dist/css/bootstrap.min.css";
import "@fortawesome/fontawesome-free/css/all.min.css";
import i18n from "./i18n";
import LogoutPageComponent from "../src/pages/LogoutComponent/LogoutComponent";
import ProfilePage from "../src/components/ProfileComponent/ProfilePageComponent";
import PublicLayout from "../src/layouts/PublicLayout";
import LandingHome from "../src/pages/LandingHome/LandingHomeComponent";
import SearchByLocation from "../src/pages/SearchByLocation/SearchByLocation";
import PetDetails from "../src/pages/PetDetailsPage/PetDetailsPage";
import { useEffect } from "react";
import RegisterUserComponent from "../src/components/RegisterComponent/RegisterUserComponent";
import PrivateLayout from "../src/layouts/PrivateLayout";
import FavoritePets from "../src/pages/FavouritesPage/FavouritesComponent";
import NewAnimalComponent from "../src/components/NewAnimalComponent/NewAnimalComponent";
import { LoadScript } from "@react-google-maps/api";
import MyAnimals from "../src/components/MyAnimals/MyAnimals";
import EditAnimalComponent from "../src/components/EditAnimalComponent/EditAnimalComponent";
import ShelterPage from "../src/pages/ShelterPage/ShelterPageComponent";
import AdoptionRequestsPage from "../src/pages/RequestPage/AdoptionRequestsPage";
import AnimalsByAreaPage from "../src/pages/AnimalsbyLocation/AnimalsbyLocationComponent";
import Dashboard from "../src/pages/Dashboard/Dashboard";
import { useSelector } from "react-redux";
import ComingSoon from "../src/pages/ComingSoon/ComingSoon";
import EditUserProfile from "../src/components/UserProfile/UserProfile";
import MyRequests from "./components/MyRequests/MyRequestsComponent";

// 👇 Nueva guardia declarativa
import RequireAuthModal from "./routes/RequireAuthModal";
import TermsShelters from "./common/TermsShelters";
import PasswordResetRequest from "./common/PasswordResetRequest";
import PasswordReset from "./common/PasswordReset";
import NotFound from "./pages/NotFound/Notfound";
import ConfirmAccountPage from "./pages/ConfirmAccount/ConfirmAccountPage";

/** Redirección automática solo la primera vez que se entra a "/" por sesión. */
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
    const savedLang = localStorage.getItem("lang");
    if (savedLang) {
      i18n.changeLanguage(savedLang);
    } else {
      const browserLang = navigator.languages?.[0] || navigator.language || "es";
      const langCode = browserLang.split("-")[0];
      i18n.changeLanguage(langCode);
    }
  }, []);

  return (
    <LoadScript
      googleMapsApiKey={import.meta.env.VITE_GOOGLE_MAPS_API_KEY}
      libraries={["places"]}
      language="es"
    >
      <BrowserRouter>
        <AutoRedirectRootOnce />

        <Routes>
            <Route path="/user/confirm-account" element={<ConfirmAccountPage />} />
            <Route path="/entity/confirm-account" element={<ConfirmAccountPage />} />

            <Route path="forgot-password" element={<PasswordResetRequest />} />
            <Route path="reset-password" element={<PasswordReset />} />
          {/* Públicas */}
          <Route path="/" element={<PublicLayout />}>
            <Route index element={<LandingHome />} />
            <Route path="pet/:id" element={<PetDetails />} />
            <Route path="search-location" element={<SearchByLocation />} />
            <Route path="bylocation" element={<AnimalsByAreaPage />} />
            <Route path="favourites" element={<FavoritePets />} />
            <Route path="myprofile" element={<EditUserProfile />} />
            <Route path="shelter/:shelter_slug" element={<ShelterPage />} />


            <Route
              path="legal/condiciones-protectoras"
              element={<TermsShelters />}
            />
            {/* myrequests requiere login (usuario o entidad) */}
            <Route element={<RequireAuthModal roles={["user", "entity"]} />}>
              <Route path="myrequests" element={<MyRequests />} />
            </Route>
          </Route>

          <Route path="/register" element={<RegisterPageComponent />} />
          <Route path="/register-user" element={<RegisterUserComponent />} />
          <Route path="/logout" element={<LogoutPageComponent />} />

          {/* Privadas de entidad: guardia -> layout -> páginas */}
          <Route element={<RequireAuthModal roles={["entity"]} />}>
            <Route element={<PrivateLayout />}>
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/animals/new-animal" element={<NewAnimalComponent />} />
              <Route path="/animals/myanimals" element={<MyAnimals />} />
              <Route path="/animals/:id/edit" element={<EditAnimalComponent />} />
              <Route path="/adopciones/solicitudes" element={<AdoptionRequestsPage />} />
              <Route path="/comingsoon" element={<ComingSoon />} />
              <Route path="/profile" element={<ProfilePage />} />
            </Route>
          </Route>

          {/* 404 opcional */}
 <Route path="*" element={<NotFound />} />        </Routes>
      </BrowserRouter>
    </LoadScript>
  );
}

export default App;
