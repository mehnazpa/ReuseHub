const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_ALLOWED_PATTERN = /^\+?[0-9\s().-]+$/;
const PIN_CODE_PATTERN = /^\d{4,10}$/;

export const MIN_PASSWORD_LENGTH = 8;
export const CERTIFICATE_MAX_BYTES = 5 * 1024 * 1024;

const CERTIFICATE_EXTENSIONS = ["pdf", "png", "jpg", "jpeg"];
const CERTIFICATE_MIME_TYPES = ["application/pdf", "image/png", "image/jpeg"];

export function isEmail(value) {
  return EMAIL_PATTERN.test(value.trim());
}

export function isPhone(value) {
  const trimmed = value.trim();

  if (!PHONE_ALLOWED_PATTERN.test(trimmed)) {
    return false;
  }

  const digits = trimmed.replace(/\D/g, "");
  return digits.length >= 7 && digits.length <= 15;
}

export function isPinCode(value) {
  return PIN_CODE_PATTERN.test(value.trim());
}

export function validateCertificate(file) {
  if (!file) {
    return "Registration certificate is required.";
  }

  const extension = file.name.includes(".")
    ? file.name.split(".").pop().toLowerCase()
    : "";

  const typeIsAllowed =
    CERTIFICATE_MIME_TYPES.includes(file.type) ||
    CERTIFICATE_EXTENSIONS.includes(extension);

  if (!typeIsAllowed) {
    return "Upload a PDF, PNG, JPG, or JPEG file.";
  }

  if (file.size === 0) {
    return "The selected file is empty.";
  }

  if (file.size > CERTIFICATE_MAX_BYTES) {
    return "Certificate file must be 5 MB or smaller.";
  }

  return "";
}
