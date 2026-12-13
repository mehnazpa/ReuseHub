function FormField({ id, label, error, className = "", children }) {
  return (
    <div className={`reg-field${className ? ` ${className}` : ""}`}>
      <label htmlFor={id}>{label}</label>
      {children}
      {error ? (
        <span className="reg-error" id={`${id}-error`} role="alert">
          {error}
        </span>
      ) : null}
    </div>
  );
}

export default FormField;
