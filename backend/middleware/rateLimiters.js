const { rateLimit } = require("express-rate-limit");

function tooManyRequests(req, res) {
  res.status(429).json({
    success: false,
    message: "Too many requests. Please try again later.",
  });
}

function isTestEnvironment() {
  return process.env.NODE_ENV === "test";
}

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  handler: tooManyRequests,
  skip: isTestEnvironment,
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  handler: tooManyRequests,
  skip: isTestEnvironment,
});

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  handler: tooManyRequests,
  skip: isTestEnvironment,
});

module.exports = { apiLimiter, authLimiter, loginLimiter };
