// src/components/ToastHost.jsx
import React, { useEffect, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { removeToast } from "../src/redux/slices/toastSlice";

const ToastHost = () => {
  const dispatch = useDispatch();
  const { show, message, variant, delay } = useSelector((s) => s.toast);
  const timerRef = useRef(null);

  useEffect(() => {
    if (show) {
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => dispatch(removeToast()), delay || 3000);
    }
    return () => timerRef.current && clearTimeout(timerRef.current);
  }, [show, delay, dispatch]);

  return (
    <div
      aria-live="polite"
      aria-atomic="true"
      className="position-fixed top-0 end-0 p-3"
      style={{ zIndex: 9999 }}
    >
      <div
        className={`toast align-items-center text-bg-${variant} border-0 ${
          show ? "show" : "hide"
        }`}
        role="alert"
      >
        <div className="d-flex">
          <div className="toast-body">{message}</div>
          <button
            type="button"
            className="btn-close btn-close-white me-2 m-auto"
            onClick={() => dispatch(removeToast())}
          />
        </div>
      </div>
    </div>
  );
};

export default ToastHost;
