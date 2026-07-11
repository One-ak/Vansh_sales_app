import { Expense } from "../models/Expense.js";
import { buildScopedQuery } from "../services/accessScope.js";
import { buildClaimTotals } from "../services/tada.js";
import { AppError } from "../utils/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { dateRangeFilter, parseJsonField, toNumber } from "../utils/request.js";

export const submitExpense = asyncHandler(async (req, res) => {
  const expenses = parseJsonField(req.body.expenses, []);
  const totals = buildClaimTotals({
    distanceKm: toNumber(req.body.distanceKm, 0),
    allowancePerKm: toNumber(req.body.allowancePerKm, req.user.allowancePerKm || 0),
    expenses
  });

  const expense = await Expense.create({
    user: req.user._id,
    team: req.user.team?._id || req.user.team,
    trip: req.body.trip,
    date: req.body.date ? new Date(req.body.date) : new Date(),
    ...totals,
    status: req.body.status || "pending_approval",
    source: "manual"
  });

  res.status(201).json({ expense });
});

export const listExpenses = asyncHandler(async (req, res) => {
  const { status, from, to, user } = req.query;
  const filter = { ...buildScopedQuery(req.user, { userField: "user", teamField: "team" }) };

  if (status) filter.status = status;
  if (user) filter.user = user;
  const date = dateRangeFilter(from, to);
  if (date) filter.date = date;

  const expenses = await Expense.find(filter)
    .populate("user", "name employeeId")
    .populate("team", "name code")
    .populate("approvedBy", "name employeeId")
    .sort({ date: -1, createdAt: -1 });

  res.json({ expenses });
});

export const approveExpense = asyncHandler(async (req, res) => {
  const { status, managerNotes } = req.body;

  if (!["approved", "rejected"].includes(status)) {
    throw new AppError("Status must be approved or rejected", 400);
  }

  const expense = await Expense.findOneAndUpdate(
    { _id: req.params.id, ...buildScopedQuery(req.user, { userField: "user", teamField: "team" }) },
    {
      status,
      managerNotes,
      approvedBy: req.user._id,
      approvedAt: new Date()
    },
    { new: true, runValidators: true }
  ).populate("user", "name employeeId");

  if (!expense) throw new AppError("Expense claim not found", 404);

  res.json({ expense });
});
