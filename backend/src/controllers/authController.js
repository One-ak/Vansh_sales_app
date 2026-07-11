import { User } from "../models/User.js";
import { AppError } from "../utils/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { signToken } from "../utils/jwt.js";

const publicUser = (user) => ({
  id: user._id,
  employeeId: user.employeeId,
  name: user.name,
  email: user.email,
  phone: user.phone,
  role: user.role,
  team: user.team,
  allowancePerKm: user.allowancePerKm,
  isActive: user.isActive
});

export const login = asyncHandler(async (req, res) => {
  const { employeeId, password } = req.body;

  if (!employeeId || !password) {
    throw new AppError("Employee ID and password are required", 400);
  }

  const user = await User.findOne({ employeeId: employeeId.trim().toUpperCase() })
    .select("+password")
    .populate("team", "name code");

  if (!user || !(await user.comparePassword(password))) {
    throw new AppError("Invalid employee ID or password", 401);
  }

  if (!user.isActive) {
    throw new AppError("Your account is inactive", 403);
  }

  user.lastLoginAt = new Date();
  await user.save();

  res.json({
    token: signToken(user),
    user: publicUser(user)
  });
});

export const me = asyncHandler(async (req, res) => {
  res.json({ user: publicUser(req.user) });
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword || newPassword.length < 8) {
    throw new AppError("Current password and a new password of at least 8 characters are required", 400);
  }

  const user = await User.findById(req.user._id).select("+password");
  if (!(await user.comparePassword(currentPassword))) {
    throw new AppError("Current password is incorrect", 400);
  }

  user.password = newPassword;
  await user.save();

  res.json({ message: "Password updated successfully" });
});
