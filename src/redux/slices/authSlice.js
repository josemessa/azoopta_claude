import { createSlice } from "@reduxjs/toolkit";

const LS_AUTH = "authData";
const LS_TOKEN = "token";
const LS_REFRESH = "refresh_token";

const initialState = {
  // mantenemos compat con tu clave actual
  userData: JSON.parse(localStorage.getItem(LS_AUTH)) || null,
  token: localStorage.getItem(LS_TOKEN) || null,
  refreshToken: localStorage.getItem(LS_REFRESH) || null,
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    // Úsalo después del /auth/login
    loginSuccess: (state, { payload }) => {
      // admite payloads con distintos nombres por compatibilidad
      const userData = payload?.userData || payload?.data || payload?.entity || null;
      const token = payload?.token || null;
      const refreshToken = payload?.refreshToken || payload?.token_refresh || null;

      if (userData !== undefined) {
        state.userData = userData;
        localStorage.setItem(LS_AUTH, JSON.stringify(userData));
      }
      if (token) {
        state.token = token;
        localStorage.setItem(LS_TOKEN, token);
      }
      if (refreshToken) {
        state.refreshToken = refreshToken;
        localStorage.setItem(LS_REFRESH, refreshToken);
      }
    },

    // Útil tras /auth/refresh
    setTokens: (state, { payload }) => {
      const { token, refreshToken } = payload || {};
      if (token) {
        state.token = token;
        localStorage.setItem(LS_TOKEN, token);
      }
      if (refreshToken) {
        state.refreshToken = refreshToken;
        localStorage.setItem(LS_REFRESH, refreshToken);
      }
    },

    logout: (state) => {
      state.userData = null;
      state.token = null;
      state.refreshToken = null;
      localStorage.removeItem(LS_AUTH);
      localStorage.removeItem(LS_TOKEN);
      localStorage.removeItem(LS_REFRESH);
    },
  },
});

export const { loginSuccess, setTokens, logout } = authSlice.actions;
export default authSlice.reducer;
