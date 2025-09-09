import { configureStore } from "@reduxjs/toolkit";
import authReducer from "./slices/authSlice";
import languageReducer from "./slices/languageSlice";
import toastReducer from "./slices/toastSlice"; 

export const store = configureStore({
  reducer: {
    auth: authReducer,
    language: languageReducer,
    toast: toastReducer,
  },
});
