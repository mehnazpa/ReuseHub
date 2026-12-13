const path = require("path");
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");

const {
  clearAuthCookie,
  setAuthCookie,
  signAuthToken,
} = require("../config/auth");
const { ApiError } = require("../middleware/errorMiddleware");
const Organization = require("../models/Organization");
const User = require("../models/User");
const {
  getOrganizationContext,
  serializeOrganization,
} = require("../services/verificationService");

const BCRYPT_ROUNDS = 12;

// Used when an email is unknown so that failed logins take a similar amount of
// time whether or not the account exists.
const DUMMY_PASSWORD_HASH =
  "$2b$12$EWQUnEt5/KT6N8QRFViBhOk2rcFVhafAmTiRJZB7fvxL/tVkLd25K";

const ORGANIZATION_REGISTRATION_MESSAGE =
  "Your organization registration has been submitted successfully and is pending verification. You will be able to access organization-specific features once your registration is approved.";

function duplicateEmailError() {
  return new ApiError(409, "An account with this email already exists.", {
    email: "This email is already registered.",
  });
}

function duplicateRegistrationNumberError() {
  return new ApiError(
    409,
    "An organization with this registration number already exists.",
    { registrationNumber: "This registration number is already in use." }
  );
}

async function registerIndividual(req, res, next) {
  try {
    const values = req.validated;

    const existing = await User.findOne({ email: values.email }).select("_id");

    if (existing) {
      throw duplicateEmailError();
    }

    const passwordHash = await bcrypt.hash(values.password, BCRYPT_ROUNDS);

    const user = await User.create({
      name: values.name,
      email: values.email,
      phone: values.phone,
      passwordHash,
      role: "individual",
      address: {
        street: values.street,
        city: values.city,
        state: values.state,
        pinCode: values.pinCode,
      },
      accountStatus: "active",
    });

    return res.status(201).json({
      success: true,
      message:
        "Your account has been created successfully. You can now sign in.",
      user: user.toSafeJSON(),
    });
  } catch (error) {
    return next(error);
  }
}

async function registerOrganization(req, res, next) {
  let session = null;

  try {
    const values = req.validated;
    const file = req.file;

    const [existingUser, existingRegistration] = await Promise.all([
      User.findOne({ email: values.email }).select("_id"),
      Organization.findOne({
        registrationNumber: values.registrationNumber,
      }).select("_id"),
    ]);

    if (existingUser) {
      throw duplicateEmailError();
    }

    if (existingRegistration) {
      throw duplicateRegistrationNumberError();
    }

    const passwordHash = await bcrypt.hash(values.password, BCRYPT_ROUNDS);

    const certificate = {
      filename: path.basename(file.originalname || "certificate"),
      contentType: file.mimetype,
      size: file.size,
      data: file.buffer,
      uploadedAt: new Date(),
    };

    session = await mongoose.startSession();

    let createdUser = null;
    let createdOrganization = null;

    await session.withTransaction(async () => {
      const [user] = await User.create(
        [
          {
            name: values.organizationName,
            email: values.email,
            phone: values.phone,
            passwordHash,
            role: "organization",
            address: {
              street: values.address,
              city: "",
              state: "",
              pinCode: "",
            },
            accountStatus: "active",
          },
        ],
        { session }
      );

      createdUser = user;

      const [organization] = await Organization.create(
        [
          {
            userId: user._id,
            organizationName: values.organizationName,
            registrationNumber: values.registrationNumber,
            organizationEmail: values.email,
            phone: values.phone,
            address: values.address,
            contactPerson: values.contactPerson,
            registrationCertificate: certificate,
            verificationStatus: "pending",
            submittedAt: new Date(),
          },
        ],
        { session }
      );

      createdOrganization = organization;
    });

    return res.status(201).json({
      success: true,
      message: ORGANIZATION_REGISTRATION_MESSAGE,
      user: createdUser.toSafeJSON(),
      organization: serializeOrganization(createdOrganization),
    });
  } catch (error) {
    return next(error);
  } finally {
    if (session) {
      await session.endSession();
    }
  }
}

async function login(req, res, next) {
  try {
    const values = req.validated;

    const user = await User.findOne({ email: values.email }).select(
      "+passwordHash"
    );

    const hashToCompare = user ? user.passwordHash : DUMMY_PASSWORD_HASH;
    const passwordMatches = await bcrypt.compare(
      values.password,
      hashToCompare
    );

    if (!user || !passwordMatches) {
      throw new ApiError(401, "Invalid email or password.");
    }

    if (user.accountStatus !== "active") {
      throw new ApiError(403, "This account has been suspended.");
    }

    let organizationContext = null;

    if (user.role === "organization") {
      organizationContext = await getOrganizationContext(user._id);

      if (!organizationContext) {
        throw new ApiError(403, "Your organization profile could not be found.");
      }
    }

    const token = signAuthToken(user);
    setAuthCookie(res, token);

    const payload = {
      success: true,
      message: "Signed in successfully.",
      user: user.toSafeJSON(),
    };

    if (organizationContext) {
      payload.organization = organizationContext.organization;
      payload.verificationStatus = organizationContext.verificationStatus;
      payload.restricted = organizationContext.restricted;
      payload.message = organizationContext.restricted
        ? organizationContext.message
        : "Signed in successfully.";
    }

    return res.status(200).json(payload);
  } catch (error) {
    return next(error);
  }
}

async function getCurrentUser(req, res, next) {
  try {
    const payload = {
      success: true,
      user: req.user.toSafeJSON(),
    };

    if (req.user.role === "organization") {
      const organizationContext = await getOrganizationContext(req.user._id);

      payload.organization = organizationContext
        ? organizationContext.organization
        : null;
      payload.verificationStatus = organizationContext
        ? organizationContext.verificationStatus
        : null;
      payload.restricted = organizationContext
        ? organizationContext.restricted
        : true;

      if (organizationContext) {
        payload.message = organizationContext.message;
      }
    }

    return res.status(200).json(payload);
  } catch (error) {
    return next(error);
  }
}

function logout(req, res) {
  clearAuthCookie(res);

  return res.status(200).json({
    success: true,
    message: "You have been signed out.",
  });
}

async function getOrganizationVerificationStatus(req, res, next) {
  try {
    const organizationContext = await getOrganizationContext(req.user._id);

    if (!organizationContext) {
      throw new ApiError(404, "Your organization profile could not be found.");
    }

    return res.status(200).json({
      success: true,
      message: organizationContext.message,
      organization: organizationContext.organization,
      verificationStatus: organizationContext.verificationStatus,
      restricted: organizationContext.restricted,
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  BCRYPT_ROUNDS,
  ORGANIZATION_REGISTRATION_MESSAGE,
  registerIndividual,
  registerOrganization,
  login,
  getCurrentUser,
  logout,
  getOrganizationVerificationStatus,
};
