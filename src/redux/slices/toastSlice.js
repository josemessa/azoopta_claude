import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  show: false,
  message: "",
  variant: "danger", // "success", "warning", "info", etc.
  delay: 3000,
};

const toastSlice = createSlice({
  name: "toast",
  initialState,
  reducers: {
    addToast: (state, { payload }) => {
      const { message, variant = "danger", delay = 3000 } = payload || {};
      state.show = true;
      state.message = message || "";
      state.variant = variant;
      state.delay = delay;
    },
    removeToast: (state) => {
      state.show = false;
    },
  },
});

export const { addToast, removeToast } = toastSlice.actions;
export default toastSlice.reducer;
