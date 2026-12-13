const multer = require("multer");

class ApiError extends Error {
  constructor(statusCode, message, errors, details) {
    super(message);
    this.name = "ApiError";
    this.statusCode = statusCode;

    if (errors) {
      this.errors = errors;
    }

    if (details) {
      this.details = details;
    }
  }
}

function notFound(req, res, next) {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

function duplicateKeyDetails(error) {
  const keyValue = error.keyValue || {};
  const field = Object.keys(error.keyPattern || keyValue)[0];

  if (field === "email") {
    return {
      statusCode: 409,
      message: "An account with this email already exists.",
      errors: { email: "This email is already registered." },
    };
  }

  if (field === "registrationNumber") {
    return {
      statusCode: 409,
      message: "An organization with this registration number already exists.",
      errors: { registrationNumber: "This registration number is already in use." },
    };
  }

  if (field === "userId") {
    return {
      statusCode: 409,
      message: "An organization profile already exists for this account.",
      errors: { email: "This email is already linked to an organization." },
    };
  }

  return {
    statusCode: 409,
    message: "A record with these details already exists.",
  };
}

// eslint-disable-next-line no-unused-vars
function errorHandler(error, req, res, next) {
  let statusCode = error.statusCode || 500;
  let message = error.message || "Something went wrong.";
  let errors = error.errors;
  let details = error.details;

  if (error instanceof multer.MulterError) {
    statusCode = 400;

    if (error.code === "LIMIT_FILE_SIZE") {
      message = "Certificate file must be 5 MB or smaller.";
      errors = { certificate: message };
    } else if (error.code === "LIMIT_UNEXPECTED_FILE") {
      message = "Only a single certificate file can be uploaded.";
      errors = { certificate: message };
    } else {
      message = "The certificate upload failed. Please try again.";
      errors = { certificate: message };
    }
  } else if (error.type === "entity.too.large") {
    statusCode = 413;
    message = "Request payload is too large.";
  } else if (error.type === "entity.parse.failed") {
    statusCode = 400;
    message = "Invalid JSON payload.";
  } else if (error.name === "ValidationError" && error.errors) {
    statusCode = 400;
    message = "Please correct the highlighted fields.";
    errors = Object.entries(error.errors).reduce((result, [field, value]) => {
      result[field] = value.message;
      return result;
    }, {});
  } else if (error.name === "CastError") {
    statusCode = 400;
    message = "Invalid identifier supplied.";
  } else if (error.code === 11000) {
    const duplicate = duplicateKeyDetails(error);
    statusCode = duplicate.statusCode;
    message = duplicate.message;
    errors = duplicate.errors;
  } else if (
    error.name === "JsonWebTokenError" ||
    error.name === "TokenExpiredError"
  ) {
    statusCode = 401;
    message = "Your session is invalid or has expired.";
  }

  if (statusCode >= 500) {
    if (process.env.NODE_ENV !== "production") {
      console.error(error);
    }

    message = "An unexpected server error occurred.";
    errors = undefined;
    details = undefined;
  }

  const payload = { success: false, message };

  if (errors) {
    payload.errors = errors;
  }

  if (details) {
    Object.assign(payload, details);
  }

  res.status(statusCode).json(payload);
}

module.exports = { ApiError, notFound, errorHandler };
