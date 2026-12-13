import { useRef } from "react";
import { FileText, Upload, X } from "lucide-react";

import FormField from "./FormField";

function formatFileSize(bytes) {
  if (bytes < 1024) {
    return `${bytes} B`;
  }

  if (bytes < 1024 * 1024) {
    return `${Math.round(bytes / 1024)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function CertificateUpload({ file, error, onSelect, onRemove }) {
  const inputRef = useRef(null);

  const handleChange = (event) => {
    const selected =
      event.target.files && event.target.files[0] ? event.target.files[0] : null;

    onSelect(selected);

    // Allow the same file to be picked again after it has been removed.
    event.target.value = "";
  };

  return (
    <FormField
      id="certificate"
      label="Registration Certificate"
      error={error}
      className="reg-full"
    >
      <input
        ref={inputRef}
        id="certificate"
        name="certificate"
        type="file"
        accept=".pdf,.png,.jpg,.jpeg"
        className="reg-file-input"
        onChange={handleChange}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? "certificate-error" : undefined}
      />

      {file ? (
        <div className="reg-cert reg-cert-selected">
          <span className="reg-cert-icon">
            <FileText size={20} />
          </span>

          <span className="reg-cert-info">
            <span className="reg-cert-name">{file.name}</span>
            <span className="reg-cert-meta">
              {formatFileSize(file.size)}
              {error ? "" : " \u00b7 Ready to upload"}
            </span>
          </span>

          <span className="reg-cert-actions">
            <button
              type="button"
              className="reg-cert-link"
              onClick={() => inputRef.current?.click()}
            >
              Replace
            </button>

            <button
              type="button"
              className="reg-cert-remove"
              onClick={onRemove}
              aria-label={`Remove ${file.name}`}
            >
              <X size={16} />
            </button>
          </span>
        </div>
      ) : (
        <label htmlFor="certificate" className="reg-cert reg-cert-empty">
          <Upload size={20} />
          <span className="reg-cert-info">
            <span className="reg-cert-name">
              Upload official registration certificate
            </span>
            <span className="reg-cert-meta">
              PDF, PNG, JPG or JPEG &middot; Max 5 MB
            </span>
          </span>
        </label>
      )}
    </FormField>
  );
}

export default CertificateUpload;
