const jwt = require("jsonwebtoken");

const AUTH_COOKIE_NAME = process.env.AUTH_COOKIE_NAME || "reusehub_token";
const DEFAULT_EXPIRES_IN = "1d";
const MIN_SECRET_LENGTH = 32;

const DURATION_MULTIPLIERS = {
  ms: 0.001,
  s: 1,
  m: 60,
  h: 60 * 60,
  d: 24 * 60 * 60,
};

function getJwtSecret() {
  const secret = String(process.env.JWT_SECRET || "").trim();

  if (!secret) {
    throw new Error(
      "JWT_SECRET is not configured. Add a long random value to backend/.env (see README.md)."
    );
  }

  if (secret.length < MIN_SECRET_LENGTH) {
    throw new Error(
      `JWT_SECRET must be at least ${MIN_SECRET_LENGTH} characters long. Generate one with: node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"`
    );
  }

  return secret;
}

// Converts values such as "1d", "12h", or "3600" into seconds so the JWT
// expiry and the cookie lifetime always agree.
function resolveExpirySeconds(value) {
  const input = String(value || DEFAULT_EXPIRES_IN).trim();
  const match = /^(\d+)\s*(ms|s|m|h|d)?$/i.exec(input);

  if (!match) {
    return DURATION_MULTIPLIERS.d * 1;
  }

  const amount = Number(match[1]);
  const unit = (match[2] || "s").toLowerCase();
  const seconds = Math.floor(amount * DURATION_MULTIPLIERS[unit]);

  return seconds > 0 ? seconds : DURATION_MULTIPLIERS.d;
}

function getCookieSameSite() {
  const value = String(process.env.COOKIE_SAME_SITE || "lax").toLowerCase();

  if (value === "strict" || value === "none") {
    return value;
  }

  return "lax";
}

function buildCookieOptions() {
  const sameSite = getCookieSameSite();
  const secure = process.env.NODE_ENV === "production" || sameSite === "none";

  return {
    httpOnly: true,
    secure,
    sameSite,
    path: "/",
    maxAge: resolveExpirySeconds(process.env.JWT_EXPIRES_IN) * 1000,
  };
}

function signAuthToken(user) {
  const expiresIn = resolveExpirySeconds(process.env.JWT_EXPIRES_IN);

  return jwt.sign(
    {
      sub: user._id.toString(),
      role: user.role,
    },
    getJwtSecret(),
    { expiresIn }
  );
}

function verifyAuthToken(token) {
  return jwt.verify(token, getJwtSecret());
}

function setAuthCookie(res, token) {
  res.cookie(AUTH_COOKIE_NAME, token, buildCookieOptions());
}

function clearAuthCookie(res) {
  const options = buildCookieOptions();
  delete options.maxAge;

  res.clearCookie(AUTH_COOKIE_NAME, options);
}

module.exports = {
  AUTH_COOKIE_NAME,
  MIN_SECRET_LENGTH,
  getJwtSecret,
  resolveExpirySeconds,
  signAuthToken,
  verifyAuthToken,
  setAuthCookie,
  clearAuthCookie,
};
