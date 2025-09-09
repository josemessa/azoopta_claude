// useAuthFetchJSON.js
import { useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { logout, setTokens } from "../redux/slices/authSlice";

const API = import.meta.env.VITE_API_URL;
let refreshingPromise = null;

export const useAuthFetchJSON = (showToast) => {
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const doLogout = useCallback(() => {
    dispatch(logout());
    if (typeof showToast === "function") {
      showToast("Tu sesión ha caducado. Vuelve a iniciar sesión.", "warning");
    }
    navigate("/", { replace: true });
  }, [dispatch, navigate, showToast]);

  const refreshAccessToken = useCallback(async () => {
    if (refreshingPromise) return refreshingPromise;

    const rt = localStorage.getItem("refresh_token");
    if (!rt) throw new Error("No refresh token");

    refreshingPromise = (async () => {
      const res = await fetch(`${API}/auth/refresh`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${rt}`,
          "Content-Type": "application/json",
        },
      });
      if (!res.ok) throw new Error(await res.text());

      const data = await res.json(); // { token, token_refresh }
      const rtHeader = res.headers.get("refresh-token");

      if (data?.token) localStorage.setItem("token", data.token);
      if (data?.token_refresh || rtHeader) {
        localStorage.setItem("refresh_token", data.token_refresh || rtHeader);
      }
      dispatch(
        setTokens({
          token: data?.token,
          refreshToken: data?.token_refresh || rtHeader,
        })
      );

      return data?.token || localStorage.getItem("token");
    })();

    try {
      return await refreshingPromise;
    } finally {
      refreshingPromise = null;
    }
  }, [dispatch]);

  // 👇 pequeña utilidad para preparar headers/body correctamente
  const buildRequest = (access, options = {}) => {
    const isForm = options?.body instanceof FormData;

    // Base headers
    const baseHeaders = {
      Authorization: `Bearer ${access}`,
      Accept: "application/json",
      ...(options.headers || {}),
    };

    // Nunca fuerces Content-Type para FormData
    if (isForm) {
      // borra cualquier Content-Type que te hayan pasado por accidente
      for (const k of Object.keys(baseHeaders)) {
        if (k.toLowerCase() === "content-type") delete baseHeaders[k];
      }
      return {
        ...options,
        headers: baseHeaders,
        body: options.body,
      };
    }

    // Si el body es un objeto plano, serialízalo como JSON
    const isPlainObject =
      options?.body &&
      typeof options.body === "object" &&
      !(options.body instanceof Blob);

    if (isPlainObject) {
      return {
        ...options,
        headers: { ...baseHeaders, "Content-Type": "application/json" },
        body: JSON.stringify(options.body),
      };
    }

    // Para strings/GET sin body, tal cual
    return { ...options, headers: baseHeaders };
  };

  const fetchJSON = useCallback(
    async (url, options = {}, _retried = false) => {
      const access = localStorage.getItem("token") || "";
      const req1 = buildRequest(access, options);

      const res = await fetch(url, req1);

      if (res.ok) {
        const ct = (res.headers.get("content-type") || "").toLowerCase();
        return ct.includes("application/json") ? res.json() : null;
      }

      if (res.status === 401 && !_retried) {
        // Detectar motivo
        let code = "TOKEN_INVALID";
        try {
          const body = await res.clone().json();
          if (body?.code) code = body.code;
        } catch {
          try {
            const text = await res.clone().text();
            if (
              text.toLowerCase().includes("expired") ||
              text.toLowerCase().includes("expirad")
            ) {
              code = "TOKEN_EXPIRED";
            }
          } catch {}
        }

        if (code === "TOKEN_EXPIRED") {
          try {
            const newAccess = await refreshAccessToken();
            if (!newAccess) throw new Error("No new access token");

            const req2 = buildRequest(newAccess, options);
            const res2 = await fetch(url, req2);

            if (!res2.ok) {
              const msg = (await res2.text()) || `HTTP ${res2.status}`;
              throw new Error(msg);
            }
            const ct2 = (res2.headers.get("content-type") || "").toLowerCase();
            return ct2.includes("application/json") ? res2.json() : null;
          } catch {
            doLogout();
            throw new Error("Unauthorized");
          }
        } else {
          doLogout();
          throw new Error("Unauthorized");
        }
      }

      const msg = (await res.text()) || `HTTP ${res.status}`;
      throw new Error(msg);
    },
    [doLogout, refreshAccessToken]
  );

  return fetchJSON;
};
