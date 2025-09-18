import React from "react";

const ErrorComponent = (props) => {
  return <div className="text-danger mt-1" style={{ fontSize: "0.875rem" }}>{props.children}</div>;
};

export default ErrorComponent;