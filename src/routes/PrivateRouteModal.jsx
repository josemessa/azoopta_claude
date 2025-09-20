// src/routes/PrivateRouteModal.jsx
import { useEffect } from "react";
import { useSelector } from "react-redux";
import { useLocation, useNavigate } from "react-router-dom";

const isSafe = (p) => !!p && typeof p === "string" && p.startsWith("/") && !p.startsWith("//");

export default function PrivateRouteModal({ children }) {
  const { userData, token } = useSelector((s) => s.auth || {});
  const isAuthed = !!userData || !!token;

  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isAuthed) {
      const next = location.pathname + location.search;
      if (isSafe(next)) sessionStorage.setItem("nextAfterLogin", next);
      navigate("/", { replace: true, state: { openLogin: true } });
    }
  }, [isAuthed, location.pathname, location.search, navigate]);

  if (!isAuthed) return null; // mientras redirige, no renderiza nada
  return children;
}
