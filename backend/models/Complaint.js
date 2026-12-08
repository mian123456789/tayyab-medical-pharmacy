const mongoose = require("mongoose");

// ObjectId stores a reference to another database record.

// The 4 complaint types a customer can pick. "Order issue" is used when
// the customer picks one of their orders instead of a type.
const COMPLAINT_TYPES = [
  "General complaint",
  "Late delivery",
  "Wrong or damaged medicine",
  "Payment issue",
];

const complaintFields = {
  category: {
    type: String,
    enum: [...COMPLAINT_TYPES, "Order issue"],
    default: "General complaint",
  },
  customer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  // Optional: complaint about a specific order (then it goes to that order's retailer)
  order: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Order",
    default: null,
  },
  retailer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    default: null,
  },
  subject: {
    type: String,
    required: true,
    trim: true,
  },
  message: {
    type: String,
    required: true,
  },
  answer: {
    type: String,
    default: "",
  },
  answeredBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    default: null,
  },
  answeredAt: {
    type: Date,
    default: null,
  },
  status: {
    type: String,
    enum: ["Open", "Answered"],
    default: "Open",
  },
};

const complaintSchema = new mongoose.Schema(complaintFields);
complaintSchema.set("timestamps", true);

const Complaint = mongoose.model("Complaint", complaintSchema);
module.exports = Complaint;
module.exports.COMPLAINT_TYPES = COMPLAINT_TYPES;
