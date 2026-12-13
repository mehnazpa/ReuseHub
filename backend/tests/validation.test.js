const test = require("node:test");
const assert = require("node:assert/strict");

const { ApiError } = require("../middleware/errorMiddleware");
const {
  MIN_PASSWORD_LENGTH,
  validateIndividualValues,
  validateLoginValues,
  validateOrganizationValues,
} = require("../middleware/validationMiddleware");
const {
  CERTIFICATE_TYPES,
  MAX_CERTIFICATE_SIZE,
  hasValidSignature,
} = require("../middleware/uploadMiddleware");
const { resolveExpirySeconds } = require("../config/auth");

function individualPayload(overrides = {}) {
  return {
    fullName: "Asha Rao",
    email: "Asha.Rao@Example.com",
    phone: "+91 98765 43210",
    street: "12 Lake View Road",
    city: "Bengaluru",
    state: "Karnataka",
    pinCode: "560001",
    password: "StrongPass1",
    confirmPassword: "StrongPass1",
    ...overrides,
  };
}

function organizationPayload(overrides = {}) {
  return {
    organizationName: "Green Circle Trust",
    email: "contact@greencircle.org",
    phone: "+91 80 4123 4567",
    address: "44 MG Road, Bengaluru",
    registrationNumber: "ngo/ka/2024/118",
    contactPerson: "Meera Nair",
    password: "StrongPass1",
    confirmPassword: "StrongPass1",
    ...overrides,
  };
}

const validCertificate = {
  originalname: "certificate.pdf",
  mimetype: "application/pdf",
  size: 2048,
  buffer: Buffer.from("%PDF-1.7\ncertificate"),
};

function expectApiError(fn, statusCode, field) {
  assert.throws(fn, (error) => {
    assert.ok(error instanceof ApiError, "expected an ApiError");
    assert.equal(error.statusCode, statusCode);

    if (field) {
      assert.ok(error.errors && error.errors[field], `expected error for ${field}`);
    }

    return true;
  });
}

test("individual registration normalizes email and accepts valid input", () => {
  const values = validateIndividualValues(individualPayload());

  assert.equal(values.name, "Asha Rao");
  assert.equal(values.email, "asha.rao@example.com");
  assert.equal(values.city, "Bengaluru");
  assert.equal(values.pinCode, "560001");
});

test("individual registration accepts a name field as an alias", () => {
  const payload = individualPayload();
  delete payload.fullName;
  payload.name = "Asha Rao";

  const values = validateIndividualValues(payload);

  assert.equal(values.name, "Asha Rao");
});

test("individual registration rejects missing and invalid fields", () => {
  expectApiError(() => validateIndividualValues(individualPayload({ fullName: "" })), 400, "fullName");
  expectApiError(() => validateIndividualValues(individualPayload({ email: "not-an-email" })), 400, "email");
  expectApiError(() => validateIndividualValues(individualPayload({ phone: "12ab" })), 400, "phone");
  expectApiError(() => validateIndividualValues(individualPayload({ city: "" })), 400, "city");
  expectApiError(() => validateIndividualValues(individualPayload({ pinCode: "abc" })), 400, "pinCode");
});

test("passwords must meet the minimum length and match", () => {
  expectApiError(
    () =>
      validateIndividualValues(
        individualPayload({ password: "short", confirmPassword: "short" })
      ),
    400,
    "password"
  );

  expectApiError(
    () =>
      validateIndividualValues(
        individualPayload({ password: "StrongPass1", confirmPassword: "StrongPass2" })
      ),
    400,
    "confirmPassword"
  );

  assert.equal(MIN_PASSWORD_LENGTH, 8);
});

test("bcrypt passwords cannot be silently truncated, including multibyte text", () => {
  const password = "é".repeat(36);
  validateIndividualValues(individualPayload({ password, confirmPassword: password }));
  const tooLong = password + "a";
  expectApiError(() => validateIndividualValues(individualPayload({
    password: tooLong, confirmPassword: tooLong,
  })), 400, "password");
  expectApiError(() => validateLoginValues({ email: "user@example.com", password: tooLong }), 401);
});

test("privileged fields are rejected during individual registration", () => {
  expectApiError(
    () => validateIndividualValues(individualPayload({ role: "organization" })),
    400,
    "role"
  );

  expectApiError(
    () => validateIndividualValues(individualPayload({ accountStatus: "active" })),
    400,
    "accountStatus"
  );
});

test("organization registration validates required fields and file", () => {
  const values = validateOrganizationValues(organizationPayload(), validCertificate);

  assert.equal(values.registrationNumber, "NGO/KA/2024/118");
  assert.equal(values.contactPerson, "Meera Nair");

  expectApiError(
    () => validateOrganizationValues(organizationPayload({ organizationName: "" }), validCertificate),
    400,
    "organizationName"
  );

  expectApiError(
    () => validateOrganizationValues(organizationPayload(), undefined),
    400,
    "certificate"
  );
});

test("organization registration rejects privileged fields", () => {
  expectApiError(
    () =>
      validateOrganizationValues(
        organizationPayload({ verificationStatus: "verified" }),
        validCertificate
      ),
    400,
    "verificationStatus"
  );
});

test("login validation normalizes email and requires both fields", () => {
  const values = validateLoginValues({
    email: "  User@Example.com ",
    password: "Secret123",
  });

  assert.equal(values.email, "user@example.com");
  assert.equal(values.password, "Secret123");

  expectApiError(() => validateLoginValues({ email: "", password: "" }), 400, "email");
});

test("certificate signatures are validated against their MIME type", () => {
  assert.equal(hasValidSignature(Buffer.from("%PDF-1.7"), "application/pdf"), true);

  const pngSignature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  assert.equal(hasValidSignature(pngSignature, "image/png"), true);

  const jpegSignature = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x00, 0x00, 0x00]);
  assert.equal(hasValidSignature(jpegSignature, "image/jpeg"), true);

  assert.equal(hasValidSignature(Buffer.from("%PDF-1.7"), "image/png"), false);
  assert.equal(hasValidSignature(Buffer.from([0x01, 0x02]), "image/jpeg"), false);
  assert.equal(hasValidSignature(null, "application/pdf"), false);
});

test("certificate configuration matches the documented limits", () => {
  assert.equal(MAX_CERTIFICATE_SIZE, 5 * 1024 * 1024);
  assert.deepEqual(CERTIFICATE_TYPES, {
    ".pdf": "application/pdf",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
  });
});

test("JWT and cookie expiry values stay in sync", () => {
  assert.equal(resolveExpirySeconds("1d"), 86400);
  assert.equal(resolveExpirySeconds("12h"), 43200);
  assert.equal(resolveExpirySeconds("45m"), 2700);
  assert.equal(resolveExpirySeconds("3600"), 3600);
  assert.equal(resolveExpirySeconds("not-a-duration"), 86400);
});
