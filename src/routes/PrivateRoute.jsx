import { Navigate } from "react-router-dom";
import { useSelector } from "react-redux";

const PrivateRoute = ({ children }) => {
  const { userData, token } = useSelector((state) => state.auth);

  const isAuthenticated = !!token && !!userData;
  const isAdmin = userData?.role === "admin";

  // Si no está autenticado o no es admin, redirige al login
  if (!isAuthenticated || !isAdmin) {
    return <Navigate to="/" replace />;
  }

  return children;
};

export default PrivateRoute;
