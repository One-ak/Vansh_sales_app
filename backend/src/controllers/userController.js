import { Team } from "../models/Team.js";
import { User, USER_ROLES } from "../models/User.js";
import { canAccessAll, ROLES } from "../services/accessScope.js";
import { AppError } from "../utils/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { toNumber } from "../utils/request.js";

const getUserScope = (requestUser) => {
  if (canAccessAll(requestUser)) return {};
  if (requestUser.role === ROLES.TEAM_LEADER) return { team: requestUser.team?._id || requestUser.team };
  return { _id: requestUser._id };
};

export const createUser = asyncHandler(async (req, res) => {
  const { employeeId, name, email, phone, password, role = "salesman", team, assignedDistributors = [] } = req.body;

  if (!employeeId || !name || !password) {
    throw new AppError("Employee ID, name, and password are required", 400);
  }

  if (!USER_ROLES.includes(role)) {
    throw new AppError("Invalid role", 400);
  }

  const user = await User.create({
    employeeId,
    name,
    email,
    phone,
    password,
    role,
    team: team || undefined,
    assignedDistributors,
    allowancePerKm: toNumber(req.body.allowancePerKm, 0)
  });

  if (team && role === "team_leader") {
    await Team.findByIdAndUpdate(team, { leader: user._id });
  }

  if (team && role === "agm") {
    await Team.findByIdAndUpdate(team, { agm: user._id });
  }

  res.status(201).json({ user });
});

export const listUsers = asyncHandler(async (req, res) => {
  const { role, team, status, search } = req.query;
  const filter = { ...getUserScope(req.user) };

  if (role) filter.role = role;
  if (team && canAccessAll(req.user)) filter.team = team;
  if (status === "active") filter.isActive = true;
  if (status === "inactive") filter.isActive = false;
  if (search) {
    filter.$or = [
      { name: new RegExp(search, "i") },
      { employeeId: new RegExp(search, "i") },
      { phone: new RegExp(search, "i") }
    ];
  }

  const users = await User.find(filter)
    .populate("team", "name code")
    .populate("assignedDistributors", "name address")
    .sort({ createdAt: -1 });

  res.json({ users });
});

export const getUser = asyncHandler(async (req, res) => {
  const user = await User.findOne({ _id: req.params.id, ...getUserScope(req.user) })
    .populate("team", "name code")
    .populate("assignedDistributors", "name address");

  if (!user) throw new AppError("User not found", 404);

  res.json({ user });
});

export const updateUser = asyncHandler(async (req, res) => {
  const allowed = ["name", "email", "phone", "role", "team", "assignedDistributors", "isActive", "allowancePerKm"];
  const payload = {};

  allowed.forEach((key) => {
    if (req.body[key] !== undefined) payload[key] = req.body[key];
  });

  if (payload.allowancePerKm !== undefined) {
    payload.allowancePerKm = toNumber(payload.allowancePerKm, 0);
  }

  if (payload.role && !USER_ROLES.includes(payload.role)) {
    throw new AppError("Invalid role", 400);
  }

  const user = await User.findByIdAndUpdate(req.params.id, payload, {
    new: true,
    runValidators: true
  }).populate("team", "name code");

  if (!user) throw new AppError("User not found", 404);

  res.json({ user });
});

export const resetPassword = asyncHandler(async (req, res) => {
  const { password } = req.body;

  if (!password || password.length < 8) {
    throw new AppError("Password must be at least 8 characters", 400);
  }

  const user = await User.findById(req.params.id).select("+password");
  if (!user) throw new AppError("User not found", 404);

  user.password = password;
  await user.save();

  res.json({ message: "Password reset successfully" });
});
