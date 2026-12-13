const express = require("express");

const {
  getCurrentUser,
  getOrganizationVerificationStatus,
  login,
  logout,
  registerIndividual,
  registerOrganization,
} = require("../controllers/authController");
const {
  authenticate,
  requireOrganization,
} = require("../middleware/authMiddleware");
const { authLimiter, loginLimiter } = require("../middleware/rateLimiters");
const { uploadCertificate } = require("../middleware/uploadMiddleware");
const {
  validateIndividualRegistration,
  validateLogin,
  validateOrganizationRegistration,
} = require("../middleware/validationMiddleware");

const router = express.Router();

router.post(
  "/register/individual",
  authLimiter,
  validateIndividualRegistration,
  registerIndividual
);

router.post(
  "/register/organization",
  authLimiter,
  uploadCertificate,
  validateOrganizationRegistration,
  registerOrganization
);

router.post("/login", loginLimiter, validateLogin, login);

router.get("/me", authenticate, getCurrentUser);

router.post("/logout", logout);

router.get(
  "/organization/status",
  authenticate,
  requireOrganization,
  getOrganizationVerificationStatus
);

module.exports = router;
