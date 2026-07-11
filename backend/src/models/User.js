import bcrypt from "bcryptjs";
import mongoose from "mongoose";

export const USER_ROLES = ["salesman", "team_leader", "agm", "admin"];

const userSchema = new mongoose.Schema(
  {
    employeeId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
      index: true
    },
    name: {
      type: String,
      required: true,
      trim: true
    },
    email: {
      type: String,
      trim: true,
      lowercase: true
    },
    phone: {
      type: String,
      trim: true
    },
    password: {
      type: String,
      required: true,
      minlength: 8,
      select: false
    },
    role: {
      type: String,
      enum: USER_ROLES,
      default: "salesman",
      index: true
    },
    team: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Team",
      index: true
    },
    assignedDistributors: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Distributor"
      }
    ],
    allowancePerKm: {
      type: Number,
      min: 0,
      default: 0
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true
    },
    lastLoginAt: Date
  },
  { timestamps: true }
);

userSchema.pre("save", async function hashPassword(next) {
  if (!this.isModified("password")) return next();
  this.password = await bcrypt.hash(this.password, 12);
  return next();
});

userSchema.methods.comparePassword = function comparePassword(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

userSchema.set("toJSON", {
  transform(_doc, ret) {
    delete ret.password;
    return ret;
  }
});

export const User = mongoose.model("User", userSchema);
