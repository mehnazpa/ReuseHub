
const multer = require("multer");

const MAX_DONATION_PHOTOS = 5;
const MAX_PHOTO_SIZE = 5 * 1024 * 1024;

const ALLOWED_IMAGE_TYPES = {
  "image/jpeg": ["jpg", "jpeg"],
  "image/png": ["png"],
};

const storage = multer.memoryStorage();

const uploadDonationPhotos = multer({
  storage,
  limits: {
    fileSize: MAX_PHOTO_SIZE,
    files: MAX_DONATION_PHOTOS,
  },
  fileFilter: (req, file, callback) => {
    const allowedExtensions = ALLOWED_IMAGE_TYPES[file.mimetype];
    const extension = file.originalname
      .split(".")
      .pop()
      .toLowerCase();

    if (!allowedExtensions || !allowedExtensions.includes(extension)) {
      return callback(new Error("Only JPG and PNG images are allowed."));
    }

    callback(null, true);
  },
}).array("photos", MAX_DONATION_PHOTOS);

module.exports = {
  uploadDonationPhotos,
  MAX_DONATION_PHOTOS,
  MAX_PHOTO_SIZE,
};
