import { ErrorMessage, Field } from "formik";
import React, { useState } from "react";
import ErrorComponent from "../components/ErrorComponent/ErrorComponent";

const PasswordFields = () => {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  return (
    <div className="row bg-primary text-white rounded-10">
      {/* Password */}
      <div className="col-md-6 mb-3">
        <label className="form-label">Password</label>
        <div className="input-group">
          <Field
            name="password"
            type={showPassword ? "text" : "password"}
            className="form-control"
          />
          <span
            className="input-group-text"
            style={{ cursor: "pointer" }}
            onClick={() => setShowPassword((prev) => !prev)}
          >
            <i className={`fas ${showPassword ? "fa-eye-slash" : "fa-eye"}`}></i>
          </span>
        </div>
        <ErrorMessage name="password" component={ErrorComponent} />
      </div>

      {/* Confirmar Password */}
      <div className="col-md-6 mb-3">
        <label className="form-label">Confirmar Password</label>
        <div className="input-group">
          <Field
            name="confirmPassword"
            type={showConfirm ? "text" : "password"}
            className="form-control"
          />
          <span
            className="input-group-text"
            style={{ cursor: "pointer" }}
            onClick={() => setShowConfirm((prev) => !prev)}
          >
            <i className={`fas ${showConfirm ? "fa-eye-slash" : "fa-eye"}`}></i>
          </span>
        </div>
        <ErrorMessage name="confirmPassword" component={ErrorComponent} />
      </div>
    </div>
  );
};

export default PasswordFields;
