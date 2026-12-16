
const express = require("express");

const {
  createDonation,
  getMyDonations,
  getAvailableDonations,
} = require("../controllers/donationController");

const { authenticate } = require("../middleware/authMiddleware");

const {
  validateDonation,
} = require("../middleware/validationMiddleware");

const {
  uploadDonationPhotos,
} = require("../middleware/donationUploadMiddleware");

const router = express.Router();

// Add a new donation with photos
router.post(
  "/",
  authenticate,
  uploadDonationPhotos,
  validateDonation,
  createDonation
);

// Get donations created by the logged-in user
router.get(
  "/mine",
  authenticate,
  getMyDonations
);

// Browse all available donations
router.get(
  "/available",
  getAvailableDonations
);

module.exports = router;
