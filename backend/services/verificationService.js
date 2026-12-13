const Organization = require("../models/Organization");
const { ApiError } = require("../middleware/errorMiddleware");

const VERIFICATION_STATUSES = ["pending", "verified", "rejected"];
const MAX_REJECTION_REASON_LENGTH = 500;

const PENDING_MESSAGE = "Your organization is currently awaiting verification.";
const REJECTED_MESSAGE = "Your organization registration was rejected.";
const VERIFIED_MESSAGE = "Your organization is verified.";

function buildStatusMessage(organization) {
  if (!organization) {
    return "Your organization profile could not be found.";
  }

  if (organization.verificationStatus === "pending") {
    return PENDING_MESSAGE;
  }

  if (organization.verificationStatus === "rejected") {
    const reason = organization.rejectionReason
      ? ` Reason: ${organization.rejectionReason}`
      : "";

    return `${REJECTED_MESSAGE}${reason}`;
  }

  return VERIFIED_MESSAGE;
}

// Public representation of an organization. The certificate buffer and the
// database internals are never included.
function serializeOrganization(organization) {
  if (!organization) {
    return null;
  }

  return {
    id: organization._id.toString(),
    organizationName: organization.organizationName,
    registrationNumber: organization.registrationNumber,
    organizationEmail: organization.organizationEmail,
    phone: organization.phone,
    address: organization.address,
    contactPerson: organization.contactPerson || "",
    verificationStatus: organization.verificationStatus,
    submittedAt: organization.submittedAt,
    reviewedAt: organization.reviewedAt,
    rejectionReason: organization.rejectionReason || "",
    createdAt: organization.createdAt,
    updatedAt: organization.updatedAt,
  };
}

function buildOrganizationContext(organization) {
  if (!organization) {
    return null;
  }

  return {
    organization: serializeOrganization(organization),
    verificationStatus: organization.verificationStatus,
    restricted: organization.verificationStatus !== "verified",
    message: buildStatusMessage(organization),
  };
}

async function getOrganizationByUserId(userId) {
  return Organization.findOne({ userId });
}

async function getOrganizationContext(userId) {
  const organization = await getOrganizationByUserId(userId);

  return buildOrganizationContext(organization);
}

async function getOrganizationById(organizationId, options = {}) {
  let query = Organization.findById(organizationId);

  if (options.includeCertificate) {
    query = query.select("+registrationCertificate");
  }

  const organization = await query;

  if (!organization) {
    throw new ApiError(404, "Organization not found.");
  }

  return organization;
}

async function getCertificate(organizationId) {
  const organization = await Organization.findById(organizationId).select(
    "+registrationCertificate"
  );

  if (!organization) {
    throw new ApiError(404, "Organization not found.");
  }

  if (!organization.registrationCertificate) {
    throw new ApiError(404, "No registration certificate is stored for this organization.");
  }

  return {
    organization,
    certificate: organization.registrationCertificate,
  };
}

async function listOrganizationsByStatus(status) {
  if (!VERIFICATION_STATUSES.includes(status)) {
    throw new ApiError(400, "Unknown verification status.");
  }

  return Organization.find({ verificationStatus: status }).sort({
    submittedAt: 1,
    _id: 1,
  });
}

async function listPendingOrganizations() {
  return listOrganizationsByStatus("pending");
}

async function listVerifiedOrganizations() {
  return listOrganizationsByStatus("verified");
}

async function listRejectedOrganizations() {
  return listOrganizationsByStatus("rejected");
}

async function countOrganizationsByStatus() {
  const rows = await Organization.aggregate([
    { $group: { _id: "$verificationStatus", count: { $sum: 1 } } },
  ]);

  const counts = { pending: 0, verified: 0, rejected: 0 };

  rows.forEach((row) => {
    if (VERIFICATION_STATUSES.includes(row._id)) {
      counts[row._id] = row.count;
    }
  });

  return counts;
}

function ensurePendingTransition(organization, requestedAction) {
  if (!organization) {
    throw new ApiError(404, "Organization not found.");
  }

  if (organization.verificationStatus !== "pending") {
    throw new ApiError(
      409,
      `This organization cannot be ${requestedAction} because it is already ${organization.verificationStatus}.`
    );
  }
}

// Both decisions use a conditional update on `verificationStatus: "pending"`
// so two reviewers can never approve/reject the same application twice.
async function approveOrganization(organizationId) {
  const organization = await Organization.findOneAndUpdate(
    { _id: organizationId, verificationStatus: "pending" },
    {
      $set: {
        verificationStatus: "verified",
        reviewedAt: new Date(),
        rejectionReason: "",
      },
    },
    { returnDocument: "after", runValidators: true }
  );

  if (!organization) {
    const existing = await Organization.findById(organizationId);
    ensurePendingTransition(existing, "approved");
  }

  return organization;
}

async function rejectOrganization(organizationId, reason) {
  const trimmedReason = String(reason || "").trim();

  if (!trimmedReason) {
    throw new ApiError(400, "A rejection reason is required.");
  }

  if (trimmedReason.length > MAX_REJECTION_REASON_LENGTH) {
    throw new ApiError(
      400,
      `The rejection reason must be ${MAX_REJECTION_REASON_LENGTH} characters or fewer.`
    );
  }

  const organization = await Organization.findOneAndUpdate(
    { _id: organizationId, verificationStatus: "pending" },
    {
      $set: {
        verificationStatus: "rejected",
        reviewedAt: new Date(),
        rejectionReason: trimmedReason,
      },
    },
    { returnDocument: "after", runValidators: true }
  );

  if (!organization) {
    const existing = await Organization.findById(organizationId);
    ensurePendingTransition(existing, "rejected");
  }

  return organization;
}

module.exports = {
  VERIFICATION_STATUSES,
  MAX_REJECTION_REASON_LENGTH,
  PENDING_MESSAGE,
  REJECTED_MESSAGE,
  VERIFIED_MESSAGE,
  buildStatusMessage,
  serializeOrganization,
  buildOrganizationContext,
  getOrganizationByUserId,
  getOrganizationContext,
  getOrganizationById,
  getCertificate,
  listOrganizationsByStatus,
  listPendingOrganizations,
  listVerifiedOrganizations,
  listRejectedOrganizations,
  countOrganizationsByStatus,
  approveOrganization,
  rejectOrganization,
};
