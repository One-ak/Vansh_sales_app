import mongoose from "mongoose";

const uploadSchema = new mongoose.Schema(
  {
    url: String,
    publicId: String,
    originalName: String,
    mimeType: String,
    skipped: Boolean,
    reason: String
  },
  { _id: false }
);

const paymentSchema = new mongoose.Schema(
  {
    visit: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Visit",
      required: true,
      index: true
    },
    distributor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Distributor",
      index: true
    },
    salesman: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      index: true
    },
    team: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Team",
      index: true
    },
    amount: {
      type: Number,
      min: 0,
      default: 0
    },
    mode: {
      type: String,
      enum: ["cash", "upi", "cheque", "bank_transfer", "other"],
      default: "cash"
    },
    reference: String,
    proof: uploadSchema,
    status: {
      type: String,
      enum: ["pending", "confirmed", "rejected"],
      default: "pending",
      index: true
    },
    paidAt: Date,
    notes: String
  },
  { timestamps: true }
);

export const Payment = mongoose.model("Payment", paymentSchema);
