import mongoose from "mongoose";

const locationSchema = new mongoose.Schema(
  {
    lat: Number,
    lng: Number,
    accuracy: Number,
    capturedAt: Date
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

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },
    quantity: {
      type: Number,
      min: 0,
      default: 0
    },
    rate: {
      type: Number,
      min: 0,
      default: 0
    },
    total: {
      type: Number,
      min: 0,
      default: 0
    }
  },
  { _id: true }
);

const visitSchema = new mongoose.Schema(
  {
    salesman: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },
    team: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Team",
      index: true
    },
    trip: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Trip",
      index: true
    },
    distributor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Distributor",
      index: true
    },
    vendorName: {
      type: String,
      required: true,
      trim: true
    },
    address: {
      type: String,
      required: true,
      trim: true
    },
    purpose: {
      type: String,
      enum: ["New", "Follow-up", "Payment", "Order"],
      required: true,
      index: true
    },
    notes: String,
    status: {
      type: String,
      enum: ["planned", "in_progress", "completed", "pending", "cancelled"],
      default: "in_progress",
      index: true
    },
    startedAt: Date,
    endedAt: Date,
    timeSpentMinutes: Number,
    startLocation: locationSchema,
    endLocation: locationSchema,
    meterStart: Number,
    meterEnd: Number,
    distanceKm: Number,
    meterStartImage: uploadSchema,
    meterEndImage: uploadSchema,
    selfie: uploadSchema,
    orderProof: uploadSchema,
    paymentProof: uploadSchema,
    products: [productSchema],
    orderAmount: {
      type: Number,
      default: 0
    },
    paymentAmount: {
      type: Number,
      default: 0
    },
    finalNotes: String,
    geofence: {
      withinRadius: Boolean,
      distanceMeters: Number,
      radiusMeters: Number
    }
  },
  { timestamps: true }
);

visitSchema.index({ salesman: 1, createdAt: -1 });
visitSchema.index({ team: 1, createdAt: -1 });

export const Visit = mongoose.model("Visit", visitSchema);
