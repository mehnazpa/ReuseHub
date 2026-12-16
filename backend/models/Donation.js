
const mongoose = require("mongoose");

const bundleItemSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
    },
  },
  { _id: false }
);

const donationSchema = new mongoose.Schema(
  {
    donorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    itemName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },

    category: {
      type: String,
      required: true,
      enum: [
        "Books",
        "Clothing",
        "Furniture",
        "Electronics",
        "Household",
        "Other",
      ],
    },

    condition: {
      type: String,
      required: true,
      enum: ["New", "Like New", "Good", "Fair"],
    },

    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000,
    },

    quantity: {
      type: Number,
      required: true,
      min: 1,
    },

    availability: {
      type: String,
      enum: ["Available now", "Available from a later date"],
      default: "Available now",
    },

    photos: {
      type: [String],
      default: [],
    },

    contactName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },

    pickupDetails: {
      phone: { type: String, required: true, trim: true },
      address: { type: String, required: true, trim: true },
      landmark: { type: String, trim: true, default: "" },
      area: { type: String, trim: true, default: "" },
      city: { type: String, required: true, trim: true },
      state: { type: String, required: true, trim: true },
      pinCode: { type: String, required: true, trim: true },
    },

    isBundle: {
      type: Boolean,
      default: false,
    },

    bundleName: {
      type: String,
      trim: true,
      default: "",
      maxlength: 200,
    },

    bundleItems: {
      type: [bundleItemSchema],
      default: [],
    },

    status: {
      type: String,
      enum: ["available", "reserved", "donated", "inactive"],
      default: "available",
      index: true,
    },
  },
  { timestamps: true, versionKey: false }
);

module.exports = mongoose.model("Donation", donationSchema);
