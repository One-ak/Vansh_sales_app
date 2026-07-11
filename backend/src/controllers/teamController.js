import { Team } from "../models/Team.js";
import { AppError } from "../utils/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const createTeam = asyncHandler(async (req, res) => {
  const { name, code, leader, agm } = req.body;

  if (!name || !code) {
    throw new AppError("Team name and code are required", 400);
  }

  const team = await Team.create({ name, code, leader, agm });
  res.status(201).json({ team });
});

export const listTeams = asyncHandler(async (_req, res) => {
  const teams = await Team.find({ isActive: true })
    .populate("leader", "name employeeId")
    .populate("agm", "name employeeId")
    .sort({ name: 1 });

  res.json({ teams });
});

export const updateTeam = asyncHandler(async (req, res) => {
  const team = await Team.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true
  })
    .populate("leader", "name employeeId")
    .populate("agm", "name employeeId");

  if (!team) throw new AppError("Team not found", 404);

  res.json({ team });
});
