import { Distributor } from "../models/Distributor.js";
import { Order } from "../models/Order.js";
import { Payment } from "../models/Payment.js";
import { Visit } from "../models/Visit.js";
import { canAccessAll, ROLES } from "../services/accessScope.js";
import { AppError } from "../utils/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { normalizeLocation, parseJsonField } from "../utils/request.js";

const distributorScope = (user) => {
  if (canAccessAll(user)) return {};
  if (user.role === ROLES.TEAM_LEADER) return { assignedTeam: user.team?._id || user.team };
  return { assignedSalesmen: user._id };
};

export const createDistributor = asyncHandler(async (req, res) => {
  const { name, address, notes } = req.body;

  if (!name || !address) {
    throw new AppError("Distributor name and address are required", 400);
  }

  const contact = parseJsonField(req.body.contact, req.body.contact || {});
  const assignedSalesmen = parseJsonField(req.body.assignedSalesmen, req.body.assignedSalesmen || []);
  const normalizedSalesmen = Array.isArray(assignedSalesmen) ? assignedSalesmen : [assignedSalesmen].filter(Boolean);

  if (req.user.role === ROLES.SALESMAN && !normalizedSalesmen.some((id) => String(id) === String(req.user._id))) {
    normalizedSalesmen.push(req.user._id);
  }

  const distributor = await Distributor.create({
    name,
    address,
    contact,
    location: normalizeLocation(req.body.location),
    assignedTeam: req.body.assignedTeam || req.user.team?._id || req.user.team,
    assignedSalesmen: normalizedSalesmen,
    notes,
    createdBy: req.user._id
  });

  res.status(201).json({ distributor });
});

export const listDistributors = asyncHandler(async (req, res) => {
  const { search, team, active = "true" } = req.query;
  const filter = { ...distributorScope(req.user) };

  if (search) {
    filter.$or = [
      { name: new RegExp(search, "i") },
      { address: new RegExp(search, "i") },
      { "contact.phone": new RegExp(search, "i") }
    ];
  }
  if (team && canAccessAll(req.user)) filter.assignedTeam = team;
  if (active !== "all") filter.isActive = active === "true";

  const distributors = await Distributor.find(filter)
    .populate("assignedTeam", "name code")
    .populate("assignedSalesmen", "name employeeId")
    .sort({ name: 1 });

  res.json({ distributors });
});

export const getDistributor = asyncHandler(async (req, res) => {
  const distributor = await Distributor.findOne({ _id: req.params.id, ...distributorScope(req.user) })
    .populate("assignedTeam", "name code")
    .populate("assignedSalesmen", "name employeeId");

  if (!distributor) throw new AppError("Distributor not found", 404);

  res.json({ distributor });
});

export const updateDistributor = asyncHandler(async (req, res) => {
  const distributor = await Distributor.findOneAndUpdate(
    { _id: req.params.id, ...distributorScope(req.user) },
    {
      ...req.body,
      contact: parseJsonField(req.body.contact, req.body.contact),
      location: normalizeLocation(req.body.location)
    },
    { new: true, runValidators: true }
  );

  if (!distributor) throw new AppError("Distributor not found", 404);

  res.json({ distributor });
});

export const distributorHistory = asyncHandler(async (req, res) => {
  const distributor = await Distributor.findOne({ _id: req.params.id, ...distributorScope(req.user) });
  if (!distributor) throw new AppError("Distributor not found", 404);

  const [visits, orders, payments] = await Promise.all([
    Visit.find({ distributor: distributor._id }).populate("salesman", "name employeeId").sort({ createdAt: -1 }).limit(100),
    Order.find({ distributor: distributor._id }).populate("salesman", "name employeeId").sort({ createdAt: -1 }).limit(100),
    Payment.find({ distributor: distributor._id }).populate("salesman", "name employeeId").sort({ createdAt: -1 }).limit(100)
  ]);

  res.json({ visits, orders, payments });
});
