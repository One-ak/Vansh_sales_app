import mongoose from "mongoose";

const productSchema = new mongoose.Schema(
  {
    name: String,
    quantity: Number,
    rate: Number,
    total: Number
  },
  { _id: false }
);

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

const orderSchema = new mongoose.Schema(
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
    products: [productSchema],
    subtotal: {
      type: Number,
      default: 0
    },
    proof: uploadSchema,
    status: {
      type: String,
      enum: ["draft", "submitted", "approved", "rejected"],
      default: "submitted",
      index: true
    },
    notes: String
  },
  { timestamps: true }
);

export const Order = mongoose.model("Order", orderSchema);
