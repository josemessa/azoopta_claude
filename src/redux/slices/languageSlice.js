import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  lang: localStorage.getItem("lang") || "es", // persistencia opcional
};

const languageSlice = createSlice({
  name: "language",
  initialState,
  reducers: {
    setLanguage: (state, action) => {
      state.lang = action.payload;
      localStorage.setItem("lang", action.payload); // persistencia
    },
  },
});

export const { setLanguage } = languageSlice.actions;
export default languageSlice.reducer;
