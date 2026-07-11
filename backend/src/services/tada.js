import { Expense } from "../models/Expense.js";

export const normalizeExpenseLines = (lines = []) =>
  (Array.isArray(lines) ? lines : [])
    .filter((line) => line?.category || Number(line?.amount) > 0 || line?.note)
    .map((line) => ({
      category: line.category || "other",
      amount: Number(line.amount) || 0,
      note: line.note,
      proofUrl: line.proofUrl
    }));

export const totalExpenseLines = (lines = []) =>
  normalizeExpenseLines(lines).reduce((sum, line) => sum + (Number(line.amount) || 0), 0);

export const buildClaimTotals = ({ distanceKm = 0, allowancePerKm = 0, expenses = [] }) => {
  const normalizedDistance = Number(distanceKm) || 0;
  const normalizedAllowancePerKm = Number(allowancePerKm) || 0;
  const normalizedExpenses = normalizeExpenseLines(expenses);
  const calculatedAllowance = Number((normalizedDistance * normalizedAllowancePerKm).toFixed(2));
  const extraExpenseTotal = Number(totalExpenseLines(normalizedExpenses).toFixed(2));

  return {
    distanceKm: Number(normalizedDistance.toFixed(2)),
    allowancePerKm: normalizedAllowancePerKm,
    calculatedAllowance,
    allowance: calculatedAllowance,
    expenses: normalizedExpenses,
    extraExpenseTotal,
    totalClaim: Number((calculatedAllowance + extraExpenseTotal).toFixed(2))
  };
};

export const upsertTripAllowanceClaim = async ({ user, trip, expenses = [] }) => {
  const totals = buildClaimTotals({
    distanceKm: trip.distanceKm,
    allowancePerKm: user.allowancePerKm,
    expenses
  });

  return Expense.findOneAndUpdate(
    { user: user._id, trip: trip._id, source: "trip_auto" },
    {
      user: user._id,
      team: user.team?._id || user.team,
      trip: trip._id,
      date: new Date(),
      ...totals,
      status: "pending_approval",
      source: "trip_auto"
    },
    { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true }
  );
};
