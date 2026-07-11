import mongoose from "mongoose";

const locationPingSchema = new mongoose.Schema(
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
    trip: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Trip",
      index: true
    },
    lat: {
      type: Number,
      required: true
    },
    lng: {
      type: Number,
      required: true
    },
    accuracy: Number,
    speed: Number,
    heading: Number,
    battery: Number,
    timestamp: {
      type: Date,
      default: Date.now,
      index: true
    }
  },
  { timestamps: true }
);

locationPingSchema.index({ user: 1, timestamp: -1 });
locationPingSchema.index({ trip: 1, timestamp: 1 });

export const LocationPing = mongoose.model("LocationPing", locationPingSchema);
