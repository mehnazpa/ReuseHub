#!/usr/bin/env node

// Private reviewer CLI for organization verification.
//
// This script is the only way to approve or reject organizations. It talks to
// MongoDB directly, so there is no admin HTTP route or dashboard to secure.
// Run it with: npm run verify:org

require("dotenv").config();

const fs = require("fs/promises");
const os = require("os");
const path = require("path");
const mongoose = require("mongoose");
const readline = require("readline/promises");

const { connectDB, disconnectDB } = require("../config/db");
const { ApiError } = require("../middleware/errorMiddleware");
const Organization = require("../models/Organization");
const User = require("../models/User");
const {
  MAX_REJECTION_REASON_LENGTH,
  approveOrganization,
  countOrganizationsByStatus,
  getCertificate,
  getOrganizationById,
  listPendingOrganizations,
  listRejectedOrganizations,
  listVerifiedOrganizations,
  rejectOrganization,
} = require("../services/verificationService");

const MENU = [
  "1. View pending organizations",
  "2. View organization details",
  "3. Export or inspect a certificate",
  "4. Approve an organization",
  "5. Reject an organization",
  "6. View verified organizations",
  "7. View rejected organizations",
  "8. Exit",
];

let lastListing = [];

function safeText(value, fallback = "—") {
  const text = String(value == null ? "" : value).replace(/\p{Cc}+/gu, " ").trim();

  return text || fallback;
}

function formatDate(value) {
  if (!value) {
    return "—";
  }

  const date = new Date(value);

  return Number.isNaN(date.getTime()) ? "—" : date.toISOString();
}

function formatSize(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) {
    return "unknown size";
  }

  if (bytes < 1024) {
    return `${bytes} B`;
  }

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function printDivider() {
  console.log("─".repeat(72));
}

function printOrganizationRow(index, organization) {
  console.log(
    `  [${index + 1}] ${safeText(organization.organizationName)}\n` +
      `      Registration: ${safeText(organization.registrationNumber)}\n` +
      `      Status: ${safeText(organization.verificationStatus)} | Submitted: ${formatDate(
        organization.submittedAt
      )}\n` +
      `      ID: ${organization._id}`
  );
}

async function printListing(title, organizations, emptyMessage) {
  printDivider();
  console.log(title);

  if (organizations.length === 0) {
    console.log(`  ${emptyMessage}`);
    lastListing = [];
    return;
  }

  organizations.forEach((organization, index) => {
    printOrganizationRow(index, organization);
  });

  lastListing = organizations.map((organization) => organization._id.toString());
  console.log("\n  Tip: enter a list number here or an organization ID when prompted.");
}

function resolveOrganizationId(input) {
  const value = String(input || "").trim();

  if (!value) {
    throw new ApiError(400, "Enter a list number or organization ID.");
  }

  if (/^\d+$/.test(value)) {
    const index = Number(value) - 1;

    if (lastListing[index]) {
      return lastListing[index];
    }

    throw new ApiError(
      400,
      "That list number is not available. View a list first, then try again."
    );
  }

  if (!mongoose.isValidObjectId(value)) {
    throw new ApiError(400, "Enter a valid organization ID or list number.");
  }

  return value;
}

async function loadDetails(organizationId) {
  const organization = await getOrganizationById(organizationId);
  const user = await User.findById(organization.userId).select(
    "name email role accountStatus createdAt"
  );

  return { organization, user };
}

function printDetails(organization, user) {
  printDivider();
  console.log("Organization details");
  console.log(`  Name:              ${safeText(organization.organizationName)}`);
  console.log(`  Registration no.:  ${safeText(organization.registrationNumber)}`);
  console.log(`  Organization email:${safeText(organization.organizationEmail)}`);
  console.log(`  Phone:             ${safeText(organization.phone)}`);
  console.log(`  Address:           ${safeText(organization.address)}`);
  console.log(`  Contact person:    ${safeText(organization.contactPerson)}`);
  console.log(`  Status:            ${safeText(organization.verificationStatus)}`);
  console.log(`  Submitted at:      ${formatDate(organization.submittedAt)}`);
  console.log(`  Reviewed at:       ${formatDate(organization.reviewedAt)}`);
  console.log(`  Rejection reason:  ${safeText(organization.rejectionReason)}`);
  console.log(`  Organization ID:   ${organization._id}`);

  if (user) {
    console.log(`  Account name:      ${safeText(user.name)}`);
    console.log(`  Account email:     ${safeText(user.email)}`);
    console.log(`  Account role:      ${safeText(user.role)}`);
    console.log(`  Account status:    ${safeText(user.accountStatus)}`);
    console.log(`  Account user ID:   ${user._id}`);
  } else {
    console.log("  Account:           linked user account not found");
  }
}

async function viewDetails(rl) {
  const answer = await rl.question(
    "List number or organization ID (leave blank to cancel): "
  );

  if (!answer.trim()) {
    console.log("Cancelled.");
    return;
  }

  const organizationId = resolveOrganizationId(answer);
  const { organization, user } = await loadDetails(organizationId);

  printDetails(organization, user);
}

function safeCertificateFilename(organization, originalName) {
  const base = path.basename(String(originalName || "certificate"));
  const cleaned = base.replace(/[^A-Za-z0-9._-]/g, "_") || "certificate";
  const registration = safeText(organization.registrationNumber, "org").replace(
    /[^A-Za-z0-9._-]/g,
    "_"
  );
  const stamp = new Date().toISOString().replace(/[^0-9]/g, "").slice(0, 14);

  return `${registration}-${stamp}-${cleaned}`;
}

async function inspectCertificate(rl) {
  const answer = await rl.question(
    "List number or organization ID (leave blank to cancel): "
  );

  if (!answer.trim()) {
    console.log("Cancelled.");
    return;
  }

  const organizationId = resolveOrganizationId(answer);
  const { organization, certificate } = await getCertificate(organizationId);

  printDivider();
  console.log("Certificate metadata");
  console.log(`  Organization:  ${safeText(organization.organizationName)}`);
  console.log(`  File name:     ${safeText(certificate.filename)}`);
  console.log(`  Content type:  ${safeText(certificate.contentType)}`);
  console.log(`  Size:          ${formatSize(certificate.size)}`);
  console.log(`  Uploaded at:   ${formatDate(certificate.uploadedAt)}`);

  const exportAnswer = await rl.question(
    "Export the certificate to a temporary folder? (y/N): "
  );

  if (exportAnswer.trim().toLowerCase() !== "y") {
    console.log("Certificate not exported.");
    return;
  }

  const exportDirectory = await fs.mkdtemp(path.join(os.tmpdir(), "reusehub-cert-"));

  const targetPath = path.join(
    exportDirectory,
    safeCertificateFilename(organization, certificate.filename)
  );

  await fs.writeFile(targetPath, certificate.data, { flag: "wx", mode: 0o600 });

  console.log(`\nCertificate written to:\n  ${targetPath}`);
  console.log(
    "Treat this file as confidential. Delete it after inspection once you no longer need it."
  );
}

async function confirmAction(rl, prompt) {
  const answer = await rl.question(`${prompt} (y/N): `);

  return answer.trim().toLowerCase() === "y";
}

async function approve(rl) {
  const answer = await rl.question(
    "List number or organization ID to approve (leave blank to cancel): "
  );

  if (!answer.trim()) {
    console.log("Cancelled.");
    return;
  }

  const organizationId = resolveOrganizationId(answer);
  const { organization, user } = await loadDetails(organizationId);

  printDetails(organization, user);

  if (organization.verificationStatus !== "pending") {
    console.log(
      `\nThis organization is already ${organization.verificationStatus} and cannot be approved again.`
    );
    return;
  }

  const confirmed = await confirmAction(
    rl,
    `\nApprove ${safeText(organization.organizationName)}?`
  );

  if (!confirmed) {
    console.log("Cancelled.");
    return;
  }

  const updated = await approveOrganization(organizationId);
  console.log(
    `\nApproved ${safeText(updated.organizationName)} (${updated.registrationNumber}).`
  );
}

async function reject(rl) {
  const answer = await rl.question(
    "List number or organization ID to reject (leave blank to cancel): "
  );

  if (!answer.trim()) {
    console.log("Cancelled.");
    return;
  }

  const organizationId = resolveOrganizationId(answer);
  const { organization, user } = await loadDetails(organizationId);

  printDetails(organization, user);

  if (organization.verificationStatus !== "pending") {
    console.log(
      `\nThis organization is already ${organization.verificationStatus} and cannot be rejected again.`
    );
    return;
  }

  const reason = await rl.question(
    `\nRejection reason (required, ${MAX_REJECTION_REASON_LENGTH} characters max): `
  );

  if (!reason.trim()) {
    console.log("A rejection reason is required. Cancelled.");
    return;
  }

  const confirmed = await confirmAction(
    rl,
    `Reject ${safeText(organization.organizationName)} with this reason?`
  );

  if (!confirmed) {
    console.log("Cancelled.");
    return;
  }

  const updated = await rejectOrganization(organizationId, reason);
  console.log(
    `\nRejected ${safeText(updated.organizationName)} (${updated.registrationNumber}).`
  );
  console.log(`Reason recorded: ${safeText(updated.rejectionReason)}`);
}

async function printHeader() {
  let counts = { pending: 0, verified: 0, rejected: 0 };

  try {
    counts = await countOrganizationsByStatus();
  } catch (error) {
    console.log(`Could not load verification counts: ${error.message}`);
  }

  printDivider();
  console.log("ReUseHub organization verification");
  console.log(
    `Pending: ${counts.pending} | Verified: ${counts.verified} | Rejected: ${counts.rejected}`
  );
  printDivider();
}

async function runMenu(rl) {
  for (;;) {
    await printHeader();
    MENU.forEach((item) => console.log(`  ${item}`));
    console.log("");

    const choice = (await rl.question("Select an option (1-8): ")).trim();

    try {
      if (choice === "1") {
        const pending = await listPendingOrganizations();
        await printListing(
          `Pending organizations (${pending.length})`,
          pending,
          "There are no pending organizations."
        );
      } else if (choice === "2") {
        await viewDetails(rl);
      } else if (choice === "3") {
        await inspectCertificate(rl);
      } else if (choice === "4") {
        await approve(rl);
      } else if (choice === "5") {
        await reject(rl);
      } else if (choice === "6") {
        const verified = await listVerifiedOrganizations();
        await printListing(
          `Verified organizations (${verified.length})`,
          verified,
          "There are no verified organizations yet."
        );
      } else if (choice === "7") {
        const rejected = await listRejectedOrganizations();
        await printListing(
          `Rejected organizations (${rejected.length})`,
          rejected,
          "There are no rejected organizations."
        );
      } else if (choice === "8") {
        console.log("Goodbye.");
        return;
      } else {
        console.log("Enter a number between 1 and 8.");
      }
    } catch (error) {
      if (error instanceof ApiError) {
        console.log(`\n${error.message}`);
      } else if (error && error.name === "AbortError") {
        throw error;
      } else {
        console.log(`\nSomething went wrong: ${error.message}`);
      }
    }

    console.log("");
    await rl.question("Press Enter to return to the menu.");
  }
}

async function main() {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  let connected = false;

  try {
    console.log("Connecting to MongoDB...");
    await connectDB();
    connected = true;
    console.log("Connected.\n");

    await runMenu(rl);
  } catch (error) {
    if (error && error.name === "AbortError") {
      console.log("\nExiting.");
    } else {
      console.error(`Verification CLI failed: ${error.message}`);
      process.exitCode = 1;
    }
  } finally {
    rl.close();

    if (connected) {
      await disconnectDB();
    }
  }
}

main();
