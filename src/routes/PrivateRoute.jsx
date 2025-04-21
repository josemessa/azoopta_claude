import { Navigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { useEffect, useState } from "react";

const PrivateRoute = ({ children }) => {
  const { userData, token } = useSelector((state) => state.auth);
  const [readyToCheck, setReadyToCheck] = useState(false);

  useEffect(() => {
      if (userData !== undefined && token !== undefined) {
      setReadyToCheck(true);
    }
  }, [userData, token]);

  const isAuthenticated = !!token && !!userData;
  const isAdmin = userData?.role === "admin";

  if (!readyToCheck) return <p>Esperando...</p>;

  if (!isAuthenticated || !isAdmin) {
    return <Navigate to="/" replace />;
  }
  return children;
};

export default PrivateRoute;
