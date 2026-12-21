import React from "react";

function LogisticsFieldError({ message }) {
  if (!message) return null;
  return (
    <span className="logistics-field-error" role="alert">
      {message}
    </span>
  );
}

export default LogisticsFieldError;

