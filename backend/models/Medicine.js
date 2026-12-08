const mongoose = require("mongoose");



const medicineSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    company: {
      type: String,
      default: "",
      trim: true,
    },
    category: {
      type: String,
      default: "General",
      trim: true,
    },
    description: {
      type: String,
      default: "",
    },
    image: {
      type: String,
      default: "",
      maxlength: 850000,
      validate: {
        validator: (value) =>
          !value ||
          /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(
            value
          ),
        message: "Choose a PNG, JPEG or WebP image under 600 KB",
      },
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    quantity: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isSafeInteger,
        message: "Stock quantity must be a whole number",
      },
    },
    batchNumber: {
      type: String,
      default: "",
    },
    manufactureDate: {
      type: Date,
    },
    expiryDate: {
      type: Date,
      required: true,
    },
    retailer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Medicine", medicineSchema);
