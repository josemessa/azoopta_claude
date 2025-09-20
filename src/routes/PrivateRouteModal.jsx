// src/routes/PrivateRouteModal.jsx
import { useEffect } from "react";
import { useSelector } from "react-redux";
import { useLocation, useNavigate } from "react-router-dom";

const isSafe = (p) =>
  !!p && typeof p === "string" && p.startsWith("/") && !p.startsWith("//");

export default function PrivateRouteModal({ children, roles = [] }) {
  const { userData, token } = useSelector((s) => s.auth || {});
  const isAuthed = !!token && !!userData;        // 👈 requiere ambos
  const role = userData?.role;

  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const next = location.pathname + location.search;

    if (!isAuthed) {
      if (isSafe(next)) sessionStorage.setItem("nextAfterLogin", next);
      navigate("/", { replace: true, state: { openLogin: true } });
      return;
    }

    if (Array.isArray(roles) && roles.length && !roles.includes(role)) {
      navigate("/", { replace: true });
    }
  }, [isAuthed, roles, role, location.pathname, location.search, navigate]);

  if (!isAuthed) return null;
  if (Array.isArray(roles) && roles.length && !roles.includes(role)) return null;

  return children;
}
