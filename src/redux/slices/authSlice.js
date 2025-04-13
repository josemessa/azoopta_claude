import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  entityData: JSON.parse(localStorage.getItem("authData")) || null,
  token: localStorage.getItem("token") || null,
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    loginSuccess: (state, action) => {
      state.entityData = action.payload.entity;
      state.token = action.payload.token;
    },
    logout: (state) => {
      state.entityData = null;
      state.token = null; 
      localStorage.removeItem("authData");
      localStorage.removeItem("token");
    },
  },
});

export const { loginSuccess, logout } = authSlice.actions;
export default authSlice.reducer;
