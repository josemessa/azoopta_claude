import { useEffect, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  authFetchJSON,
  registerUnauthorizedHandler,
  clearUnauthorizedHandler,
} from "../api/authFetchCore";

export const useAuthFetchJSON = (showToast) => {
  const navigate = useNavigate();
  const onceRef = useRef(false);

  const onUnauthorized = useCallback(() => {
    if (onceRef.current) return;
    onceRef.current = true;

    if (typeof showToast === "function") {
      showToast("Tu sesión ha caducado. Vuelve a iniciar sesión.", "warning");
    }

    setTimeout(() => {
      localStorage.removeItem("token");
      navigate("/", { replace: true });
    }, 1400);
  }, [navigate, showToast]);

  useEffect(() => {
    registerUnauthorizedHandler(onUnauthorized);
    return () => clearUnauthorizedHandler();
  }, [onUnauthorized]);

  return authFetchJSON;
};
