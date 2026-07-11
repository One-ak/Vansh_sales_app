import mongoose from "mongoose";

const contactSchema = new mongoose.Schema(
  {
    name: String,
    phone: String,
    email: String
  },
  { _id: false }
);

const locationSchema = new mongoose.Schema(
  {
    lat: Number,
    lng: Number,
    address: String
  },
  { _id: false }
);

const distributorSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      index: true
    },
    address: {
      type: String,
      required: true,
      trim: true
    },
    contact: contactSchema,
    location: locationSchema,
    assignedTeam: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Team",
      index: true
    },
    assignedSalesmen: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User"
      }
    ],
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User"
    },
    notes: String,
    isActive: {
      type: Boolean,
      default: true,
      index: true
    }
  },
  { timestamps: true }
);

distributorSchema.index({ "location.lat": 1, "location.lng": 1 });

export const Distributor = mongoose.model("Distributor", distributorSchema);
