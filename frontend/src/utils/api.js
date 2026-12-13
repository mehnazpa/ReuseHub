const DEFAULT_API_URL = "http://localhost:5000/api";

// Base URL for the ReUseHub backend. Configure it with VITE_API_URL; the value
// falls back to the local development server so the app works out of the box.
export const API_BASE_URL = (
  import.meta.env.VITE_API_URL || DEFAULT_API_URL
).replace(/\/+$/, "");

export class ApiError extends Error {
  constructor(message, { status = 0, errors = {}, data = null } = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.errors = errors;
    this.data = data;
  }
}

function fallbackMessage(status) {
  if (status === 400) {
    return "Please check the information you entered and try again.";
  }

  if (status === 401) {
    return "Invalid email or password.";
  }

  if (status === 403) {
    return "You do not have permission to perform this action.";
  }

  if (status === 404) {
    return "The requested resource could not be found.";
  }

  if (status === 409) {
    return "This information is already registered.";
  }

  if (status === 429) {
    return "Too many attempts. Please wait a moment and try again.";
  }

  if (status >= 500) {
    return "Something went wrong on our end. Please try again.";
  }

  return "Something went wrong. Please try again.";
}

// Sends a request to the backend with cookies enabled so the HTTP-only auth
// session is restored, and normalizes the JSON error payload used by the API.
export async function apiRequest(path, options = {}) {
  const { method = "GET", headers, body } = options;
  const url = `${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`;

  let response;

  try {
    response = await fetch(url, {
      method,
      credentials: "include",
      headers: { Accept: "application/json", ...(headers || {}) },
      body,
    });
  } catch {
    throw new ApiError(
      "Unable to connect to ReUseHub. Make sure the server is running and try again.",
      { status: 0 }
    );
  }

  const contentType = response.headers.get("content-type") || "";
  let data = null;

  if (contentType.includes("application/json")) {
    try {
      data = await response.json();
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    const message = (data && data.message) || fallbackMessage(response.status);
    const errors =
      data && data.errors && typeof data.errors === "object"
        ? data.errors
        : {};

    throw new ApiError(message, {
      status: response.status,
      errors,
      data,
    });
  }

  return data;
}

// Picks the per-field validation messages the API returned so a form can show
// them next to the matching inputs.
export function collectFieldErrors(error, allowedFields) {
  if (!error || !error.errors) {
    return {};
  }

  const fieldErrors = {};

  allowedFields.forEach((field) => {
    const message = error.errors[field];

    if (typeof message === "string" && message) {
      fieldErrors[field] = message;
    }
  });

  return fieldErrors;
}
