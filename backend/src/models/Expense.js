import mongoose from "mongoose";

const expenseLineSchema = new mongoose.Schema(
  {
    category: {
      type: String,
      enum: ["fuel", "food", "travel", "lodging", "parking", "toll", "other"],
      default: "other"
    },
    amount: {
      type: Number,
      min: 0,
      default: 0
    },
    note: String,
    proofUrl: String
  },
  { _id: true }
);

const expenseSchema = new mongoose.Schema(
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
    date: {
      type: Date,
      default: Date.now,
      index: true
    },
    distanceKm: {
      type: Number,
      min: 0,
      default: 0
    },
    allowancePerKm: {
      type: Number,
      min: 0,
      default: 0
    },
    calculatedAllowance: {
      type: Number,
      min: 0,
      default: 0
    },
    allowance: {
      type: Number,
      min: 0,
      default: 0
    },
    expenses: [expenseLineSchema],
    extraExpenseTotal: {
      type: Number,
      min: 0,
      default: 0
    },
    totalClaim: {
      type: Number,
      default: 0
    },
    status: {
      type: String,
      enum: ["draft", "submitted", "pending_approval", "approved", "rejected"],
      default: "pending_approval",
      index: true
    },
    source: {
      type: String,
      enum: ["manual", "trip_auto"],
      default: "manual"
    },
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User"
    },
    approvedAt: Date,
    managerNotes: String
  },
  { timestamps: true }
);

export const Expense = mongoose.model("Expense", expenseSchema);
