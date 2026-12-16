
const { ApiError } = require("./errorMiddleware");

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_ALLOWED_PATTERN = /^\+?[0-9\s().-]+$/;
const PIN_CODE_PATTERN = /^\d{4,10}$/;
const REGISTRATION_NUMBER_PATTERN = /^[A-Za-z0-9][A-Za-z0-9\s./-]{1,59}$/;

const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_BYTES = 72;

const DONATION_CATEGORIES = [
  "Books",
  "Clothing",
  "Furniture",
  "Electronics",
  "Household",
  "Other",
];

const DONATION_CONDITIONS = [
  "New",
  "Like New",
  "Good",
  "Fair",
];

const PRIVILEGED_FIELDS = [
  "role",
  "accountStatus",
  "verificationStatus",
  "passwordHash",
  "reviewedAt",
  "rejectionReason",
  "userId",
  "isAdmin",
  "permissions",
];

function asText(value) {
  return typeof value === "string" ? value.trim() : "";
}

function asPassword(value) {
  return typeof value === "string" ? value : "";
}

function asEmail(value) {
  return asText(value).toLowerCase();
}

function digitCount(value) {
  return (value.match(/\d/g) || []).length;
}

function assertNoPrivilegedFields(body) {
  if (!body || typeof body !== "object") {
    return;
  }

  const present = PRIVILEGED_FIELDS.filter((field) =>
    Object.prototype.hasOwnProperty.call(body, field)
  );

  if (present.length > 0) {
    const errors = present.reduce((result, field) => {
      result[field] = "This field cannot be set by the client.";
      return result;
    }, {});

    throw new ApiError(
      400,
      "The request contains fields that cannot be set during registration.",
      errors
    );
  }
}

function throwIfErrors(errors) {
  if (Object.keys(errors).length > 0) {
    throw new ApiError(400, "Please correct the highlighted fields.", errors);
  }
}

function validatePasswordPair(values, errors) {
  if (!values.password) {
    errors.password = "Create a password.";
  } else if (values.password.length < MIN_PASSWORD_LENGTH) {
    errors.password = `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
  } else if (Buffer.byteLength(values.password) > MAX_PASSWORD_BYTES) {
    errors.password = "Password must fit within 72 UTF-8 bytes.";
  }

  if (!values.confirmPassword) {
    errors.confirmPassword = "Re-enter your password.";
  } else if (values.confirmPassword !== values.password) {
    errors.confirmPassword = "Passwords do not match.";
  }
}

function validateContactDetails(values, errors) {
  if (!values.email) {
    errors.email = "Enter your email address.";
  } else if (!EMAIL_PATTERN.test(values.email)) {
    errors.email = "Enter a valid email address.";
  } else if (values.email.length > 254) {
    errors.email = "Email address must be 254 characters or fewer.";
  }

  if (!values.phone) {
    errors.phone = "Enter your phone number.";
  } else if (
    values.phone.length > 30 ||
    !PHONE_ALLOWED_PATTERN.test(values.phone)
  ) {
    errors.phone = "Enter a valid phone number.";
  } else {
    const digits = digitCount(values.phone);

    if (digits < 7 || digits > 15) {
      errors.phone = "Enter a valid phone number.";
    }
  }
}

function buildIndividualValues(body) {
  return {
    name: asText(body.fullName != null ? body.fullName : body.name),
    email: asEmail(body.email),
    phone: asText(body.phone),
    street: asText(body.street),
    city: asText(body.city),
    state: asText(body.state),
    pinCode: asText(body.pinCode),
    password: asPassword(body.password),
    confirmPassword: asPassword(body.confirmPassword),
  };
}

function validateIndividualValues(body) {
  assertNoPrivilegedFields(body);

  const values = buildIndividualValues(body);
  const errors = {};

  if (!values.name) {
    errors.fullName = "Enter your full name.";
  } else if (values.name.length > 120) {
    errors.fullName = "Full name must be 120 characters or fewer.";
  }

  validateContactDetails(values, errors);

  if (!values.street) {
    errors.street = "Enter your street address.";
  } else if (values.street.length > 300) {
    errors.street = "Street address must be 300 characters or fewer.";
  }

  if (!values.city) {
    errors.city = "Enter your city.";
  } else if (values.city.length > 100) {
    errors.city = "City must be 100 characters or fewer.";
  }

  if (!values.state) {
    errors.state = "Enter your state.";
  } else if (values.state.length > 100) {
    errors.state = "State must be 100 characters or fewer.";
  }

  if (!PIN_CODE_PATTERN.test(values.pinCode)) {
    errors.pinCode = "Enter a valid PIN code.";
  }

  validatePasswordPair(values, errors);
  throwIfErrors(errors);

  return values;
}

function buildOrganizationValues(body) {
  return {
    organizationName: asText(body.organizationName),
    email: asEmail(body.email),
    phone: asText(body.phone),
    address: asText(body.address),
    registrationNumber: asText(body.registrationNumber).toUpperCase(),
    contactPerson: asText(body.contactPerson),
    password: asPassword(body.password),
    confirmPassword: asPassword(body.confirmPassword),
  };
}

function validateOrganizationValues(body, file) {
  assertNoPrivilegedFields(body);

  const values = buildOrganizationValues(body);
  const errors = {};

  if (!values.organizationName) {
    errors.organizationName = "Enter your organization name.";
  } else if (values.organizationName.length > 200) {
    errors.organizationName =
      "Organization name must be 200 characters or fewer.";
  }

  validateContactDetails(values, errors);

  if (!values.address) {
    errors.address = "Enter your organization address.";
  } else if (values.address.length > 300) {
    errors.address = "Address must be 300 characters or fewer.";
  }

  if (!values.registrationNumber) {
    errors.registrationNumber = "Enter your registration number.";
  } else if (!REGISTRATION_NUMBER_PATTERN.test(values.registrationNumber)) {
    errors.registrationNumber =
      "Registration numbers may contain letters, numbers, spaces, dots, slashes, and hyphens.";
  }

  if (values.contactPerson.length > 120) {
    errors.contactPerson =
      "Contact person must be 120 characters or fewer.";
  }

  if (!file) {
    errors.certificate = "Registration certificate is required.";
  }

  validatePasswordPair(values, errors);
  throwIfErrors(errors);

  return values;
}

function validateLoginValues(body) {
  const values = {
    email: asEmail(body.email),
    password: asPassword(body.password),
  };

  const errors = {};

  if (!values.email) {
    errors.email = "Enter your email address.";
  } else if (!EMAIL_PATTERN.test(values.email)) {
    errors.email = "Enter a valid email address.";
  }

  if (!values.password) {
    errors.password = "Enter your password.";
  } else if (Buffer.byteLength(values.password) > MAX_PASSWORD_BYTES) {
    throw new ApiError(401, "Invalid email or password.");
  }

  throwIfErrors(errors);

  return values;
}

// DONATION VALIDATION

function validateDonationValues(body) {
  const errors = {};

  // Parse bundle items sent through FormData.
  let bundleItems = body.bundleItems || [];

  if (typeof bundleItems === "string") {
    try {
      bundleItems = JSON.parse(bundleItems);
    } catch {
      bundleItems = null;
    }
  }

  const values = {
    itemName: asText(body.itemName),
    category: asText(body.category),
    condition: asText(body.condition),
    description: asText(body.description),
    quantity: Number(body.quantity),
    availability: asText(body.availability),
    contactName: asText(body.contactName),
    phone: asText(body.phone),
    address: asText(body.address),
    landmark: asText(body.landmark),
    area: asText(body.area),
    city: asText(body.city),
    state: asText(body.state),
    pinCode: asText(body.pinCode),
    isBundle: body.isBundle === true || body.isBundle === "true",
    bundleName: asText(body.bundleName),
    bundleItems,
    photos: [],
  };

  if (!values.itemName || values.itemName.length > 200) {
    errors.itemName = "Enter an item name (maximum 200 characters).";
  }

  if (!DONATION_CATEGORIES.includes(values.category)) {
    errors.category = "Select a valid category.";
  }

  if (!DONATION_CONDITIONS.includes(values.condition)) {
    errors.condition = "Select a valid condition.";
  }

  if (!values.description || values.description.length > 1000) {
    errors.description =
      "Enter a description (maximum 1000 characters).";
  }

  if (!Number.isInteger(values.quantity) || values.quantity < 1) {
    errors.quantity = "Quantity must be a whole number of at least 1.";
  }

  if (
    !["Available now", "Available from a later date"].includes(
      values.availability
    )
  ) {
    errors.availability = "Select a valid availability.";
  }

  if (!values.contactName || values.contactName.length > 120) {
    errors.contactName = "Enter a valid contact name.";
  }

  if (
    !values.phone ||
    values.phone.length > 30 ||
    !PHONE_ALLOWED_PATTERN.test(values.phone) ||
    digitCount(values.phone) < 7 ||
    digitCount(values.phone) > 15
  ) {
    errors.phone = "Enter a valid phone number.";
  }

  if (!values.address || values.address.length > 300) {
    errors.address = "Enter a valid pickup address.";
  }

  if (values.landmark.length > 200) {
    errors.landmark = "Landmark must be 200 characters or fewer.";
  }

  if (values.area.length > 100) {
    errors.area = "Area must be 100 characters or fewer.";
  }

  if (!values.city || values.city.length > 100) {
    errors.city = "Enter a valid city.";
  }

  if (!values.state || values.state.length > 100) {
    errors.state = "Enter a valid state.";
  }

  if (!PIN_CODE_PATTERN.test(values.pinCode)) {
    errors.pinCode = "Enter a valid PIN code.";
  }

  if (values.isBundle) {
    if (!values.bundleName || values.bundleName.length > 200) {
      errors.bundleName = "Enter a valid bundle name.";
    }

    if (
      !Array.isArray(values.bundleItems) ||
      values.bundleItems.length === 0
    ) {
      errors.bundleItems = "Add at least one bundle item.";
    } else {
      values.bundleItems = values.bundleItems.map((item, index) => {
        const name = asText(item?.name);
        const quantity = Number(item?.quantity);

        if (!name || name.length > 200) {
          errors[`bundleItems.${index}.name`] =
            "Enter a valid bundle item name.";
        }

        if (!Number.isInteger(quantity) || quantity < 1) {
          errors[`bundleItems.${index}.quantity`] =
            "Bundle quantity must be at least 1.";
        }

        return { name, quantity };
      });
    }
  } else {
    values.bundleName = "";
    values.bundleItems = [];
  }

  throwIfErrors(errors);

  return {
    ...values,
    pickupDetails: {
      phone: values.phone,
      address: values.address,
      landmark: values.landmark,
      area: values.area,
      city: values.city,
      state: values.state,
      pinCode: values.pinCode,
    },
  };
}

function validateDonation(req, res, next) {
  try {
    req.validated = validateDonationValues(req.body || {});
    next();
  } catch (error) {
    next(error);
  }
}

// MIDDLEWARE FUNCTIONS

function validateIndividualRegistration(req, res, next) {
  try {
    req.validated = validateIndividualValues(req.body || {});
    next();
  } catch (error) {
    next(error);
  }
}

function validateOrganizationRegistration(req, res, next) {
  try {
    req.validated = validateOrganizationValues(req.body || {}, req.file);
    next();
  } catch (error) {
    next(error);
  }
}

function validateLogin(req, res, next) {
  try {
    req.validated = validateLoginValues(req.body || {});
    next();
  } catch (error) {
    next(error);
  }
}

module.exports = {
  MIN_PASSWORD_LENGTH,
  MAX_PASSWORD_BYTES,
  validateIndividualValues,
  validateOrganizationValues,
  validateLoginValues,
  validateIndividualRegistration,
  validateOrganizationRegistration,
  validateLogin,
  validateDonationValues,
  validateDonation,
  DONATION_CATEGORIES,
};
