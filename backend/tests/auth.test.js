// Integration tests for the authentication API.
//
// These tests only run when MONGODB_URI_TEST is configured with a throwaway
// database. They are skipped otherwise so `npm test` still works offline.
//
// Example (PowerShell):
//   $env:MONGODB_URI_TEST="mongodb+srv://.../reusehub_test"
//   npm test

process.env.NODE_ENV = "test";
process.env.FRONTEND_URL = process.env.FRONTEND_URL || "http://localhost:5173";
process.env.JWT_SECRET = require("node:crypto").randomBytes(64).toString("hex");

const test = require("node:test");
const assert = require("node:assert/strict");
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const request = require("supertest");

const app = require("../app");
const { AUTH_COOKIE_NAME } = require("../config/auth");
const { connectDB, disconnectDB } = require("../config/db");
const Organization = require("../models/Organization");
const User = require("../models/User");
const {
  approveOrganization,
  rejectOrganization,
} = require("../services/verificationService");
const { requireVerifiedOrganization } = require("../middleware/authMiddleware");

const TEST_URI = process.env.MONGODB_URI_TEST;
const skipReason = TEST_URI
  ? false
  : "Set MONGODB_URI_TEST to a throwaway MongoDB database to run these tests.";

const PASSWORD = "StrongPass1";
const EMAIL_DOMAIN = "reusehub-test.invalid";

const state = {
  suffix: "",
  passwordHash: "",
  users: {},
  organizations: {},
  createdUserEmails: [],
  createdUserIds: [],
  createdOrganizationIds: [],
  transactionsSupported: false,
};

function emailFor(label) {
  return `${label}.${state.suffix}@${EMAIL_DOMAIN}`;
}

function registrationNumberFor(label) {
  return `TEST/${label}/${state.suffix}`.toUpperCase();
}

function individualPayload(overrides = {}) {
  return {
    fullName: "Test Individual",
    email: emailFor("individual"),
    phone: "+91 98765 43210",
    street: "12 Lake View Road",
    city: "Bengaluru",
    state: "Karnataka",
    pinCode: "560001",
    password: PASSWORD,
    confirmPassword: PASSWORD,
    ...overrides,
  };
}

function organizationPayload(overrides = {}) {
  return {
    organizationName: "Test Green Circle Trust",
    email: emailFor("org-register"),
    phone: "+91 80 4123 4567",
    address: "44 MG Road, Bengaluru",
    registrationNumber: registrationNumberFor("REGISTER"),
    contactPerson: "Meera Nair",
    password: PASSWORD,
    confirmPassword: PASSWORD,
    ...overrides,
  };
}

const certificateBuffer = Buffer.from(
  "%PDF-1.7\n1 0 obj\n<< /Type /Catalog >>\nendobj\ntrailer\n<<>>\n%%EOF\n"
);

function extractAuthCookie(response) {
  const cookies = response.headers["set-cookie"] || [];
  const match = cookies.find((cookie) =>
    cookie.startsWith(`${AUTH_COOKIE_NAME}=`)
  );

  return match ? match.split(";")[0] : "";
}

async function createFixtureUser(label, role, overrides = {}) {
  const email = emailFor(label);
  const user = await User.create({
    name: `Fixture ${label}`,
    email,
    phone: "+91 90000 00000",
    passwordHash: state.passwordHash,
    role,
    address: {
      street: "1 Test Street",
      city: "Bengaluru",
      state: "Karnataka",
      pinCode: "560001",
    },
    accountStatus: "active",
    ...overrides,
  });

  state.createdUserEmails.push(email);
  state.createdUserIds.push(user._id);

  return user;
}

async function createFixtureOrganization(user, label, overrides = {}) {
  const organization = await Organization.create({
    userId: user._id,
    organizationName: `Fixture ${label} Organization`,
    registrationNumber: registrationNumberFor(label),
    organizationEmail: user.email,
    phone: "+91 90000 00000",
    address: "1 Test Street, Bengaluru",
    contactPerson: "Fixture Contact",
    registrationCertificate: {
      filename: "certificate.pdf",
      contentType: "application/pdf",
      size: certificateBuffer.length,
      data: certificateBuffer,
      uploadedAt: new Date(),
    },
    verificationStatus: "pending",
    submittedAt: new Date(),
    ...overrides,
  });

  state.createdOrganizationIds.push(organization._id);

  return organization;
}

async function cleanupTestData() {
  if (state.createdOrganizationIds.length > 0) {
    await Organization.deleteMany({
      _id: mongoose.trusted({ $in: state.createdOrganizationIds }),
    });
  }

  if (state.createdUserIds.length > 0) {
    const ids = mongoose.trusted({ $in: state.createdUserIds });
    await Organization.deleteMany({ userId: ids });
    await User.deleteMany({ _id: ids });
  }

  state.createdUserEmails = [];
  state.createdUserIds = [];
  state.createdOrganizationIds = [];
}

async function detectTransactionSupport() {
  const hello = await mongoose.connection.db.command({ hello: 1 });
  return Boolean(hello.setName || hello.msg === "isdbgrid");
}

test.describe("authentication API", { skip: skipReason }, () => {
  test.before(async () => {
    state.suffix = `${Date.now().toString(36)}${Math.random()
      .toString(36)
      .slice(2, 6)}`;
    state.passwordHash = await bcrypt.hash(PASSWORD, 4);

    if (
      process.env.MONGODB_URI &&
      TEST_URI === process.env.MONGODB_URI
    ) {
      throw new Error(
        "MONGODB_URI_TEST must not point at the same database as MONGODB_URI."
      );
    }

    await connectDB(TEST_URI);
    await cleanupTestData();

    state.users.individual = await createFixtureUser(
      "individual-fixture",
      "individual"
    );
    state.users.suspended = await createFixtureUser(
      "suspended-fixture",
      "individual",
      { accountStatus: "suspended" }
    );

    state.users.pending = await createFixtureUser("org-pending", "organization");
    state.organizations.pending = await createFixtureOrganization(
      state.users.pending,
      "PENDING"
    );

    state.users.rejected = await createFixtureUser(
      "org-rejected",
      "organization"
    );
    state.organizations.rejected = await createFixtureOrganization(
      state.users.rejected,
      "REJECTED",
      {
        verificationStatus: "rejected",
        reviewedAt: new Date(),
        rejectionReason: "The uploaded certificate was unreadable.",
      }
    );

    state.users.verified = await createFixtureUser(
      "org-verified",
      "organization"
    );
    state.organizations.verified = await createFixtureOrganization(
      state.users.verified,
      "VERIFIED",
      { verificationStatus: "verified", reviewedAt: new Date() }
    );

    state.transactionsSupported = await detectTransactionSupport();
  });

  test.after(async () => {
    await cleanupTestData();
    await disconnectDB();
  });

  test.it("reports a healthy connected API", async () => {
    const response = await request(app).get("/api/health");

    assert.equal(response.status, 200);
    assert.equal(response.body.status, "ok");
    assert.equal(response.body.database, "connected");
  });

  test.it("returns JSON 404 for unknown routes", async () => {
    const response = await request(app).get("/api/does-not-exist");

    assert.equal(response.status, 404);
    assert.equal(response.body.success, false);
  });

  test.it("registers an individual and never returns the password hash", async () => {
    const payload = individualPayload();

    const response = await request(app)
      .post("/api/auth/register/individual")
      .send(payload);

    assert.equal(response.status, 201);
    assert.equal(response.body.success, true);
    assert.equal(response.body.user.role, "individual");
    assert.equal(response.body.user.email, payload.email);
    assert.equal(response.body.user.passwordHash, undefined);
    assert.equal(JSON.stringify(response.body).includes("passwordHash"), false);

    state.createdUserEmails.push(payload.email);
    state.createdUserIds.push(response.body.user.id);

    const stored = await User.findOne({ email: payload.email }).select(
      "+passwordHash"
    );

    assert.ok(stored.passwordHash.startsWith("$2"));
  });

  test.it("normalizes email casing and rejects duplicate registrations", async () => {
    const email = emailFor("duplicate");
    const first = await request(app)
      .post("/api/auth/register/individual")
      .send(individualPayload({ email: email.toUpperCase() }));

    assert.equal(first.status, 201);

    state.createdUserEmails.push(email);
    state.createdUserIds.push(first.body.user.id);

    const duplicate = await request(app)
      .post("/api/auth/register/individual")
      .send(individualPayload({ email }));

    assert.equal(duplicate.status, 409);
    assert.ok(duplicate.body.errors.email);
  });

  test.it("rejects privileged fields sent by the client", async () => {
    const response = await request(app)
      .post("/api/auth/register/individual")
      .send(individualPayload({ role: "organization" }));

    assert.equal(response.status, 400);
    assert.ok(response.body.errors.role);
  });

  test.it("logs in with a valid password and sets a hardened cookie", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({ email: emailFor("individual-fixture"), password: PASSWORD });

    assert.equal(response.status, 200);
    assert.equal(response.body.success, true);

    const rawCookie = (response.headers["set-cookie"] || []).find((cookie) =>
      cookie.startsWith(`${AUTH_COOKIE_NAME}=`)
    );

    assert.ok(rawCookie, "expected an auth cookie");
    assert.match(rawCookie, /HttpOnly/i);
    assert.match(rawCookie, /SameSite=Lax/i);
    assert.match(rawCookie, /Path=\//i);
    assert.equal(extractAuthCookie(response).includes("undefined"), false);
  });

  test.it("returns the same generic error for unknown emails and bad passwords", async () => {
    const unknown = await request(app)
      .post("/api/auth/login")
      .send({ email: emailFor("nobody"), password: PASSWORD });

    const wrongPassword = await request(app)
      .post("/api/auth/login")
      .send({ email: emailFor("individual-fixture"), password: "WrongPass1" });

    assert.equal(unknown.status, 401);
    assert.equal(wrongPassword.status, 401);
    assert.equal(unknown.body.message, "Invalid email or password.");
    assert.equal(wrongPassword.body.message, "Invalid email or password.");
  });

  test.it("blocks login for suspended accounts", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({ email: emailFor("suspended-fixture"), password: PASSWORD });

    assert.equal(response.status, 403);
    assert.equal(response.body.message, "This account has been suspended.");
  });

  test.it("rejects login payloads that try NoSQL operator injection", async () => {
    const response = await request(app).post("/api/auth/login").send({
      email: { $ne: null },
      password: PASSWORD,
    });

    assert.equal(response.status, 400);
    assert.ok(response.body.errors.email);
  });

  test.it("restores the current user from the session cookie and signs out", async () => {
    const login = await request(app)
      .post("/api/auth/login")
      .send({ email: emailFor("individual-fixture"), password: PASSWORD });

    const cookie = extractAuthCookie(login);

    const anonymous = await request(app).get("/api/auth/me");
    assert.equal(anonymous.status, 401);

    const me = await request(app).get("/api/auth/me").set("Cookie", cookie);
    assert.equal(me.status, 200);
    assert.equal(me.body.user.role, "individual");
    assert.equal(JSON.stringify(me.body).includes("passwordHash"), false);

    const logout = await request(app)
      .post("/api/auth/logout")
      .set("Cookie", cookie);

    assert.equal(logout.status, 200);

    const cleared = (logout.headers["set-cookie"] || []).find((value) =>
      value.startsWith(`${AUTH_COOKIE_NAME}=`)
    );

    assert.ok(cleared, "expected the auth cookie to be cleared");
    assert.match(cleared, /Expires=Thu, 01 Jan 1970/i);
  });

  test.it("rejects organization registration with duplicate details", async () => {
    const duplicateRegistration = await request(app)
      .post("/api/auth/register/organization")
      .field("organizationName", "Duplicate Registration Trust")
      .field("email", emailFor("org-duplicate-registration"))
      .field("phone", "+91 80 4123 4567")
      .field("address", "44 MG Road, Bengaluru")
      .field(
        "registrationNumber",
        state.organizations.pending.registrationNumber
      )
      .field("password", PASSWORD)
      .field("confirmPassword", PASSWORD)
      .attach("certificate", certificateBuffer, {
        filename: "certificate.pdf",
        contentType: "application/pdf",
      });

    assert.equal(duplicateRegistration.status, 409);
    assert.ok(duplicateRegistration.body.errors.registrationNumber);

    const duplicateEmail = await request(app)
      .post("/api/auth/register/organization")
      .field("organizationName", "Duplicate Email Trust")
      .field("email", emailFor("org-pending"))
      .field("phone", "+91 80 4123 4567")
      .field("address", "44 MG Road, Bengaluru")
      .field("registrationNumber", registrationNumberFor("DUPLICATE-EMAIL"))
      .field("password", PASSWORD)
      .field("confirmPassword", PASSWORD)
      .attach("certificate", certificateBuffer, {
        filename: "certificate.pdf",
        contentType: "application/pdf",
      });

    assert.equal(duplicateEmail.status, 409);
    assert.ok(duplicateEmail.body.errors.email);
  });

  test.it("creates a pending organization account and profile in one transaction", async (t) => {
    if (!state.transactionsSupported) {
      t.skip(
        "The configured MongoDB deployment does not support transactions; use Atlas or a replica set."
      );
      return;
    }

    const payload = organizationPayload();

    const response = await request(app)
      .post("/api/auth/register/organization")
      .field("organizationName", payload.organizationName)
      .field("email", payload.email)
      .field("phone", payload.phone)
      .field("address", payload.address)
      .field("registrationNumber", payload.registrationNumber)
      .field("contactPerson", payload.contactPerson)
      .field("password", payload.password)
      .field("confirmPassword", payload.confirmPassword)
      .attach("certificate", certificateBuffer, {
        filename: "certificate.pdf",
        contentType: "application/pdf",
      });

    assert.equal(response.status, 201);
    assert.equal(response.body.success, true);
    assert.equal(response.body.organization.verificationStatus, "pending");
    assert.equal(
      response.body.message,
      "Your organization registration has been submitted successfully and is pending verification. You will be able to access organization-specific features once your registration is approved."
    );
    assert.equal(JSON.stringify(response.body).includes("registrationCertificate"), false);

    state.createdUserEmails.push(payload.email);
    state.createdUserIds.push(response.body.user.id);
    state.createdOrganizationIds.push(response.body.organization.id);

    const stored = await Organization.findById(
      response.body.organization.id
    ).select("+registrationCertificate");

    assert.ok(stored);
    assert.equal(stored.verificationStatus, "pending");
    assert.equal(stored.registrationCertificate.contentType, "application/pdf");
    assert.ok(stored.registrationCertificate.data.length > 0);
  });

  test.it("rejects an invalid certificate file signature", async () => {
    const response = await request(app)
      .post("/api/auth/register/organization")
      .field("organizationName", "Bad Certificate Trust")
      .field("email", emailFor("org-bad-certificate"))
      .field("phone", "+91 80 4123 4567")
      .field("address", "44 MG Road, Bengaluru")
      .field("registrationNumber", registrationNumberFor("BAD-CERT"))
      .field("password", PASSWORD)
      .field("confirmPassword", PASSWORD)
      .attach("certificate", Buffer.from("not really a pdf"), {
        filename: "certificate.pdf",
        contentType: "application/pdf",
      });

    assert.equal(response.status, 400);
    assert.ok(response.body.errors.certificate);
  });

  test.it("lets pending organizations authenticate but restricts them", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({ email: emailFor("org-pending"), password: PASSWORD });

    assert.equal(response.status, 200);
    assert.equal(response.body.verificationStatus, "pending");
    assert.equal(response.body.restricted, true);
    assert.equal(
      response.body.message,
      "Your organization is currently awaiting verification."
    );

    const cookie = extractAuthCookie(response);

    const status = await request(app)
      .get("/api/auth/organization/status")
      .set("Cookie", cookie);

    assert.equal(status.status, 200);
    assert.equal(status.body.verificationStatus, "pending");
    assert.equal(status.body.restricted, true);
  });

  test.it("only exposes the organization status route to organization accounts", async () => {
    const login = await request(app)
      .post("/api/auth/login")
      .send({ email: emailFor("individual-fixture"), password: PASSWORD });

    const response = await request(app)
      .get("/api/auth/organization/status")
      .set("Cookie", extractAuthCookie(login));

    assert.equal(response.status, 403);
  });

  test.it("returns the stored rejection reason on login", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({ email: emailFor("org-rejected"), password: PASSWORD });

    assert.equal(response.status, 200);
    assert.equal(response.body.verificationStatus, "rejected");
    assert.equal(response.body.restricted, true);
    assert.match(
      response.body.message,
      /^Your organization registration was rejected\./
    );
    assert.match(response.body.message, /certificate was unreadable/);
    assert.equal(
      response.body.organization.rejectionReason,
      "The uploaded certificate was unreadable."
    );
  });

  test.it("treats verified organizations as unrestricted", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({ email: emailFor("org-verified"), password: PASSWORD });

    assert.equal(response.status, 200);
    assert.equal(response.body.verificationStatus, "verified");
    assert.equal(response.body.restricted, false);
    assert.equal(response.body.message, "Signed in successfully.");

    const me = await request(app)
      .get("/api/auth/me")
      .set("Cookie", extractAuthCookie(response));

    assert.equal(me.status, 200);
    assert.equal(me.body.verificationStatus, "verified");
    assert.equal(me.body.restricted, false);
  });

  test.it("guards organization-only features with the reusable middleware", async () => {
    const pendingOrganization = await Organization.findOne({
      userId: state.users.pending._id,
    });

    const pendingError = await new Promise((resolve) => {
      requireVerifiedOrganization(
        { user: state.users.pending },
        {},
        (error) => resolve(error)
      );
    });

    assert.ok(pendingError);
    assert.equal(pendingError.statusCode, 403);
    assert.equal(
      pendingError.message,
      "Your organization is currently awaiting verification."
    );
    assert.equal(pendingError.details.restricted, true);
    assert.equal(
      pendingError.details.verificationStatus,
      pendingOrganization.verificationStatus
    );

    const verifiedRequest = { user: state.users.verified };
    const verifiedError = await new Promise((resolve) => {
      requireVerifiedOrganization(verifiedRequest, {}, (error) =>
        resolve(error)
      );
    });

    assert.equal(verifiedError, undefined);
    assert.ok(verifiedRequest.organization);
    assert.equal(verifiedRequest.organization.verificationStatus, "verified");
  });

  test.it("only allows pending organizations to be approved or rejected once", async () => {
    const freshUser = await createFixtureUser(
      "org-transition",
      "organization"
    );
    const freshOrganization = await createFixtureOrganization(
      freshUser,
      "TRANSITION"
    );

    const approved = await approveOrganization(freshOrganization._id);
    assert.equal(approved.verificationStatus, "verified");

    await assert.rejects(
      () => rejectOrganization(freshOrganization._id, "Too late."),
      (error) => error.statusCode === 409
    );

    await assert.rejects(
      () => rejectOrganization(freshOrganization._id, ""),
      (error) => error.statusCode === 400
    );
  });
});
