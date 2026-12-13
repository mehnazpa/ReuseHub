const { ApiError } = require("../middleware/errorMiddleware");

const DEFAULT_FRONTEND_URL = "http://localhost:5173";

function normalizeOrigin(origin) {
  return String(origin || "").trim().replace(/\/+$/, "");
}

// FRONTEND_URL may contain a single origin or a comma-separated list so the
// same configuration works for local development and deployed frontends.
function getAllowedOrigins() {
  const raw = process.env.FRONTEND_URL || DEFAULT_FRONTEND_URL;

  return raw
    .split(",")
    .map(normalizeOrigin)
    .filter(Boolean);
}

function isAllowedOrigin(origin) {
  if (!origin) {
    return false;
  }

  return getAllowedOrigins().includes(normalizeOrigin(origin));
}

const corsOptions = {
  origin(origin, callback) {
    // Requests without an Origin header come from non-browser clients such as
    // curl or the test suite and are not subject to browser CORS rules.
    if (!origin) {
      return callback(null, true);
    }

    if (isAllowedOrigin(origin)) {
      return callback(null, true);
    }

    return callback(
      new ApiError(403, "This origin is not allowed to access the API.")
    );
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
  maxAge: 600,
};

module.exports = {
  DEFAULT_FRONTEND_URL,
  getAllowedOrigins,
  isAllowedOrigin,
  corsOptions,
};
