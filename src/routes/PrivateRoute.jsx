import { Navigate } from "react-router-dom";
import { useSelector } from "react-redux";

const PrivateRoute = ({ children }) => {
  const { entityData, token } = useSelector((state) => state.auth);

  const isAuthenticated = !!token && !!entityData;

  return isAuthenticated ? children : <Navigate to="/login" replace />;
};

export default PrivateRoute;
