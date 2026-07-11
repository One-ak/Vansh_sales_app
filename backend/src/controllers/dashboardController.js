import { Order } from "../models/Order.js";
import { LocationPing } from "../models/LocationPing.js";
import { Payment } from "../models/Payment.js";
import { Trip } from "../models/Trip.js";
import { Visit } from "../models/Visit.js";
import { buildScopedQuery } from "../services/accessScope.js";
import { calculateRouteDistanceKm } from "../services/distance.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const todayRange = () => {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const end = new Date();
  end.setHours(23, 59, 59, 999);
  return { $gte: start, $lte: end };
};

export const dashboardSummary = asyncHandler(async (req, res) => {
  const visitScope = buildScopedQuery(req.user, { salesmanField: "salesman", teamField: "team" });
  const userScope = buildScopedQuery(req.user, { userField: "user", teamField: "team" });
  const today = todayRange();

  const [activeTrips, visitsToday, completedVisits, pendingVisits, orders, payments, tripsToday] = await Promise.all([
    Trip.countDocuments({ ...userScope, status: "active" }),
    Visit.countDocuments({ ...visitScope, createdAt: today }),
    Visit.countDocuments({ ...visitScope, status: "completed", createdAt: today }),
    Visit.countDocuments({ ...visitScope, status: "pending", createdAt: today }),
    Order.find({ ...visitScope, createdAt: today }).select("subtotal"),
    Payment.find({ ...visitScope, createdAt: today }).select("amount"),
    Trip.find({ ...userScope, createdAt: today }).select("distanceKm")
  ]);

  const routeTripIds = tripsToday.filter((trip) => !trip.distanceKm).map((trip) => trip._id);
  const routePings = routeTripIds.length
    ? await LocationPing.find({ trip: { $in: routeTripIds } }).sort({ trip: 1, timestamp: 1 }).select("trip lat lng")
    : [];
  const routePointsByTrip = new Map();
  routePings.forEach((ping) => {
    const tripId = String(ping.trip);
    const points = routePointsByTrip.get(tripId) || [];
    points.push({ lat: ping.lat, lng: ping.lng });
    routePointsByTrip.set(tripId, points);
  });

  const orderValue = orders.reduce((sum, order) => sum + (order.subtotal || 0), 0);
  const paymentValue = payments.reduce((sum, payment) => sum + (payment.amount || 0), 0);
  const distanceKm = tripsToday.reduce((sum, trip) => {
    if (trip.distanceKm) return sum + trip.distanceKm;
    return sum + calculateRouteDistanceKm(routePointsByTrip.get(String(trip._id)) || []);
  }, 0);

  res.json({
    activeSalesmen: activeTrips,
    visitsToday,
    completedVisits,
    pendingVisits,
    orderValue,
    paymentValue,
    distanceKm: Number(distanceKm.toFixed(2))
  });
});

export const salesAnalytics = asyncHandler(async (req, res) => {
  const visitScope = buildScopedQuery(req.user, { salesmanField: "salesman", teamField: "team" });

  const [byPurpose, byStatus, orderTrend] = await Promise.all([
    Visit.aggregate([
      { $match: visitScope },
      { $group: { _id: "$purpose", count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]),
    Visit.aggregate([
      { $match: visitScope },
      { $group: { _id: "$status", count: { $sum: 1 } } }
    ]),
    Order.aggregate([
      { $match: visitScope },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
          total: { $sum: "$subtotal" },
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } },
      { $limit: 30 }
    ])
  ]);

  res.json({ byPurpose, byStatus, orderTrend });
});
