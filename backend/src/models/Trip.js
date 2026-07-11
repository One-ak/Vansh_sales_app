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

const tripSchema = new mongoose.Schema(
  {
    user: {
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
    status: {
      type: String,
      enum: ["active", "completed", "cancelled"],
      default: "active",
      index: true
    },
    punchIn: {
      time: Date,
      location: locationSchema,
      meterReading: Number,
      meterImage: uploadSchema
    },
    punchOut: {
      time: Date,
      location: locationSchema,
      meterReading: Number,
      meterImage: uploadSchema,
      notes: String
    },
    distanceKm: {
      type: Number,
      default: 0
    },
    durationMinutes: {
      type: Number,
      default: 0
    }
  },
  { timestamps: true }
);

tripSchema.index({ user: 1, status: 1, createdAt: -1 });

export const Trip = mongoose.model("Trip", tripSchema);
