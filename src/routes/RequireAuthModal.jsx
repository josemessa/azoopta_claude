// src/routes/RequireAuthModal.jsx
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useSelector } from "react-redux";

export default function RequireAuthModal({ roles }) {
  const { userData, token } = useSelector((s) => s.auth || {});
  const location = useLocation();

  const isAuthed = !!token || !!userData;
  const roleOK = !roles || roles.includes(userData?.role);

  if (!isAuthed || !roleOK) {
    const next = location.pathname + location.search;
    return (
      <Navigate
        to="/"
        replace
        state={{ openLogin: true, next }}
      />
    );
  }

  // Deja pasar a las rutas hijas
  return <Outlet />;
}
