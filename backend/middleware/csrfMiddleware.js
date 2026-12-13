const { isAllowedOrigin } = require("../config/cors");
const { ApiError } = require("./errorMiddleware");

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

function originFromReferer(referer) {
  if (!referer) {
    return "";
  }

  try {
    return new URL(referer).origin;
  } catch {
    return "";
  }
}

// Cookie-based authentication is only safe against cross-site requests when
// mutating requests prove they came from an allowed frontend origin. The
// check runs on every non-safe request, including logout.
function requireTrustedOrigin(req, res, next) {
  if (SAFE_METHODS.has(req.method)) {
    return next();
  }

  const origin = req.get("origin") || originFromReferer(req.get("referer"));

  if (origin) {
    if (isAllowedOrigin(origin)) {
      return next();
    }

    return next(
      new ApiError(403, "This request was blocked by cross-site request protection.")
    );
  }

  // Tools such as curl and the automated tests do not send Origin/Referer
  // headers. Only allow that outside production.
  if (process.env.NODE_ENV !== "production") {
    return next();
  }

  return next(
    new ApiError(403, "This request was blocked by cross-site request protection.")
  );
}

module.exports = { requireTrustedOrigin };
