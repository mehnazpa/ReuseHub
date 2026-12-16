
const Donation = require("../models/Donation");
const { ApiError } = require("../middleware/errorMiddleware");
const {
  uploadDonationImages,
} = require("../services/donationImageService");

async function createDonation(req, res, next) {
  try {
    if (req.user.role !== "individual") {
      throw new ApiError(403, "Only individual users can add donations.");
    }

    const values = req.validated;
    const photos = await uploadDonationImages(req.files || []);

    const donation = await Donation.create({
      donorId: req.user._id,
      itemName: values.itemName,
      category: values.category,
      condition: values.condition,
      description: values.description,
      quantity: values.quantity,
      availability: values.availability,
      photos,
      contactName: values.contactName,
      pickupDetails: values.pickupDetails,
      isBundle: values.isBundle,
      bundleName: values.bundleName,
      bundleItems: values.bundleItems || [],
      status: "available",
    });

    return res.status(201).json({
      success: true,
      message: "Donation added successfully.",
      donation,
    });
  } catch (error) {
    return next(error);
  }
}

async function getMyDonations(req, res, next) {
  try {
    const donations = await Donation.find({
      donorId: req.user._id,
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: donations.length,
      donations,
    });
  } catch (error) {
    return next(error);
  }
}

async function getAvailableDonations(req, res, next) {
  try {
    const donations = await Donation.find({
      status: "available",
    })
      .select(
        "itemName category condition description quantity availability photos contactName isBundle bundleName bundleItems createdAt pickupDetails.city pickupDetails.state"
      )
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: donations.length,
      donations,
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  createDonation,
  getMyDonations,
  getAvailableDonations,
};
