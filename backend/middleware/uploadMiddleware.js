const path = require("path");
const multer = require("multer");

const { ApiError } = require("./errorMiddleware");

const MAX_CERTIFICATE_SIZE = 5 * 1024 * 1024;

// Only these extension/MIME pairs are accepted. The pair must also match the
// file signature (magic bytes) before the upload is allowed into the request.
const CERTIFICATE_TYPES = {
  ".pdf": "application/pdf",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
};

function certificateError(message) {
  return new ApiError(400, message, { certificate: message });
}

function hasValidSignature(buffer, mimeType) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 8) {
    return false;
  }

  if (mimeType === "application/pdf") {
    return buffer.subarray(0, 5).toString("latin1") === "%PDF-";
  }

  if (mimeType === "image/png") {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47 &&
      buffer[4] === 0x0d &&
      buffer[5] === 0x0a &&
      buffer[6] === 0x1a &&
      buffer[7] === 0x0a
    );
  }

  if (mimeType === "image/jpeg") {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }

  return false;
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_CERTIFICATE_SIZE,
    files: 1,
    fields: 20,
    fieldSize: 10 * 1024,
  },
  fileFilter(req, file, callback) {
    const extension = path.extname(file.originalname || "").toLowerCase();
    const expectedMimeType = CERTIFICATE_TYPES[extension];

    if (!expectedMimeType) {
      return callback(
        certificateError("Upload a PDF, PNG, JPG, or JPEG certificate file.")
      );
    }

    if (file.mimetype !== expectedMimeType) {
      return callback(
        certificateError(
          "The certificate file type does not match its file extension."
        )
      );
    }

    return callback(null, true);
  },
});

function verifyCertificateFile(req, res, next) {
  if (!req.file) {
    return next();
  }

  const extension = path.extname(req.file.originalname || "").toLowerCase();
  const expectedMimeType = CERTIFICATE_TYPES[extension];

  if (!expectedMimeType || req.file.mimetype !== expectedMimeType) {
    return next(
      certificateError(
        "The certificate file type does not match its file extension."
      )
    );
  }

  if (!hasValidSignature(req.file.buffer, expectedMimeType)) {
    return next(
      certificateError(
        "The certificate file content does not match its file type."
      )
    );
  }

  return next();
}

// Multer can safely buffer the whole file because the size limit above keeps
// certificates at or below 5 MB, and the buffer is what we persist in MongoDB.
const uploadCertificate = [upload.single("certificate"), verifyCertificateFile];

module.exports = {
  MAX_CERTIFICATE_SIZE,
  CERTIFICATE_TYPES,
  hasValidSignature,
  uploadCertificate,
};
