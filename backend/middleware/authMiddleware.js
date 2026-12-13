const mongoose = require("mongoose");

const { verifyAuthToken, AUTH_COOKIE_NAME } = require("../config/auth");
const { ApiError } = require("./errorMiddleware");
const Organization = require("../models/Organization");
const User = require("../models/User");

function extractToken(req) {
  const cookieToken = req.cookies ? req.cookies[AUTH_COOKIE_NAME] : null;

  if (cookieToken) {
    return cookieToken;
  }

  const header = req.get("authorization") || "";

  if (header.toLowerCase().startsWith("bearer ")) {
    return header.slice(7).trim();
  }

  return "";
}

// Verifies the signed session cookie and then reloads the user from MongoDB so
// authorization always reflects the current account state rather than stale
// data embedded in the token.
async function authenticate(req, res, next) {
  try {
    const token = extractToken(req);

    if (!token) {
      throw new ApiError(401, "Authentication required.");
    }

    let payload;

    try {
      payload = verifyAuthToken(token);
    } catch {
      throw new ApiError(401, "Your session is invalid or has expired.");
    }

    if (!payload || !mongoose.isValidObjectId(payload.sub)) {
      throw new ApiError(401, "Your session is invalid or has expired.");
    }

    const user = await User.findById(payload.sub);

    if (!user) {
      throw new ApiError(401, "Your session is invalid or has expired.");
    }

    if (user.accountStatus !== "active") {
      throw new ApiError(403, "This account has been suspended.");
    }

    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
}

function requireOrganization(req, res, next) {
  if (!req.user || req.user.role !== "organization") {
    return next(
      new ApiError(403, "This action is only available to organization accounts.")
    );
  }

  return next();
}

// Reusable guard for every organization-only feature. It reads the latest
// verification state from MongoDB on each request and blocks pending and
// rejected organizations with a clear, user-facing message.
async function requireVerifiedOrganization(req, res, next) {
  try {
    if (!req.user || req.user.role !== "organization") {
      throw new ApiError(
        403,
        "This action is only available to organization accounts."
      );
    }

    const organization = await Organization.findOne({ userId: req.user._id });

    if (!organization) {
      throw new ApiError(403, "Your organization profile could not be found.");
    }

    if (organization.verificationStatus === "pending") {
      throw new ApiError(403, "Your organization is currently awaiting verification.", undefined, {
        verificationStatus: organization.verificationStatus,
        restricted: true,
      });
    }

    if (organization.verificationStatus === "rejected") {
      const reason = organization.rejectionReason
        ? ` Reason: ${organization.rejectionReason}`
        : "";

      throw new ApiError(
        403,
        `Your organization registration was rejected.${reason}`,
        undefined,
        {
          verificationStatus: organization.verificationStatus,
          restricted: true,
          rejectionReason: organization.rejectionReason || "",
        }
      );
    }

    if (organization.verificationStatus !== "verified") {
      throw new ApiError(403, "Organization verification is required.");
    }

    req.organization = organization;
    return next();
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  authenticate,
  requireOrganization,
  requireVerifiedOrganization,
};
