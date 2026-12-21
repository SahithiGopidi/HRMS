import React, { forwardRef } from "react";
import LogisticsFieldError from "./LogisticsFieldError";

function resolveClasses(variant) {
  if (variant === "log") {
    return {
      field: "log-field",
      label: "log-field-label",
      input: "log-input",
      select: "log-select",
      textarea: "log-textarea",
      error: "log-field-error",
    };
  }
  return {
    field: "logistics-field",
    label: "",
    input: "logistics-input",
    select: "logistics-select",
    textarea: "logistics-textarea",
    error: "logistics-field-error",
  };
}

function renderFieldError(error, variant) {
  if (!error) return null;
  if (variant === "log") {
    return (
      <span className="log-field-error" role="alert">
        {error}
      </span>
    );
  }
  return <LogisticsFieldError message={error} />;
}

/**
 * Shared controlled input field defined at module scope so React never remounts
 * `<input>` elements across parent state updates.
 */
export const LogisticsInput = forwardRef(function LogisticsInput(
  {
    label,
    required = false,
    error = "",
    variant = "logistics",
    className = "",
    fieldClassName = "",
    type = "text",
    value,
    onChange,
    id,
    name,
    ...rest
  },
  ref
) {
  const cls = resolveClasses(variant);
  const normalizedValue = value === undefined || value === null ? "" : value;

  return (
    <div className={`${cls.field} ${fieldClassName}`.trim()}>
      {label && (
        <label htmlFor={id} className={cls.label || undefined}>
          {label}
          {required && variant === "log" ? (
            <>
              {" "}
              <span className="log-field-required">*</span>
            </>
          ) : required ? (
            " *"
          ) : null}
        </label>
      )}
      <input
        ref={ref}
        id={id}
        name={name}
        type={type}
        required={required}
        className={`${cls.input} ${error ? "is-invalid" : ""} ${className}`.trim()}
        aria-invalid={Boolean(error)}
        value={normalizedValue}
        onChange={onChange}
        {...rest}
      />
      {renderFieldError(error, variant)}
    </div>
  );
});

/**
 * Shared controlled select field defined at module scope.
 */
export const LogisticsSelect = forwardRef(function LogisticsSelect(
  {
    label,
    required = false,
    error = "",
    variant = "logistics",
    className = "",
    fieldClassName = "",
    value,
    onChange,
    options,
    placeholder,
    id,
    name,
    children,
    ...rest
  },
  ref
) {
  const cls = resolveClasses(variant);
  const normalizedValue = value === undefined || value === null ? "" : value;

  return (
    <div className={`${cls.field} ${fieldClassName}`.trim()}>
      {label && (
        <label htmlFor={id} className={cls.label || undefined}>
          {label}
          {required && variant === "log" ? (
            <>
              {" "}
              <span className="log-field-required">*</span>
            </>
          ) : required ? (
            " *"
          ) : null}
        </label>
      )}
      <select
        ref={ref}
        id={id}
        name={name}
        required={required}
        className={`${cls.select} ${error ? "is-invalid" : ""} ${className}`.trim()}
        aria-invalid={Boolean(error)}
        value={normalizedValue}
        onChange={onChange}
        {...rest}
      >
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {Array.isArray(options)
          ? options.map((opt) => (
              <option key={opt.value} value={opt.value} disabled={opt.disabled}>
                {opt.label}
              </option>
            ))
          : children}
      </select>
      {renderFieldError(error, variant)}
    </div>
  );
});

/**
 * Shared controlled textarea field defined at module scope.
 */
export const LogisticsTextarea = forwardRef(function LogisticsTextarea(
  {
    label,
    required = false,
    error = "",
    variant = "logistics",
    className = "",
    fieldClassName = "",
    value,
    onChange,
    id,
    name,
    rows = 2,
    ...rest
  },
  ref
) {
  const cls = resolveClasses(variant);
  const normalizedValue = value === undefined || value === null ? "" : value;

  return (
    <div className={`${cls.field} ${fieldClassName}`.trim()}>
      {label && (
        <label htmlFor={id} className={cls.label || undefined}>
          {label}
          {required && variant === "log" ? (
            <>
              {" "}
              <span className="log-field-required">*</span>
            </>
          ) : required ? (
            " *"
          ) : null}
        </label>
      )}
      <textarea
        ref={ref}
        id={id}
        name={name}
        rows={rows}
        required={required}
        className={`${cls.textarea} ${error ? "is-invalid" : ""} ${className}`.trim()}
        aria-invalid={Boolean(error)}
        value={normalizedValue}
        onChange={onChange}
        {...rest}
      />
      {renderFieldError(error, variant)}
    </div>
  );
});
