import { LocationPing } from "../models/LocationPing.js";
import { Trip } from "../models/Trip.js";
import { User } from "../models/User.js";
import { buildScopedQuery, canAccessAll, ROLES } from "../services/accessScope.js";
import { calculateRouteDistanceKm } from "../services/distance.js";
import { AppError } from "../utils/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { dateRangeFilter, toNumber } from "../utils/request.js";

export const recordLocation = asyncHandler(async (req, res) => {
  const lat = toNumber(req.body.lat);
  const lng = toNumber(req.body.lng);

  if (lat === undefined || lng === undefined) {
    throw new AppError("Latitude and longitude are required", 400);
  }

  const trip = req.body.tripId
    ? await Trip.findOne({ _id: req.body.tripId, user: req.user._id })
    : await Trip.findOne({ user: req.user._id, status: "active" }).sort({ createdAt: -1 });

  const ping = await LocationPing.create({
    user: req.user._id,
    team: req.user.team?._id || req.user.team,
    trip: trip?._id,
    lat,
    lng,
    accuracy: toNumber(req.body.accuracy),
    speed: toNumber(req.body.speed),
    heading: toNumber(req.body.heading),
    battery: toNumber(req.body.battery),
    timestamp: req.body.timestamp ? new Date(req.body.timestamp) : new Date()
  });

  res.status(201).json({ ping });
});

export const syncLocations = asyncHandler(async (req, res) => {
  const points = Array.isArray(req.body.points) ? req.body.points : [];

  const docs = points
    .map((point) => ({
      user: req.user._id,
      team: req.user.team?._id || req.user.team,
      trip: point.tripId,
      lat: toNumber(point.lat),
      lng: toNumber(point.lng),
      accuracy: toNumber(point.accuracy),
      speed: toNumber(point.speed),
      heading: toNumber(point.heading),
      battery: toNumber(point.battery),
      timestamp: point.timestamp ? new Date(point.timestamp) : new Date()
    }))
    .filter((point) => point.lat !== undefined && point.lng !== undefined);

  const saved = docs.length ? await LocationPing.insertMany(docs) : [];
  res.status(201).json({ count: saved.length });
});

export const getRoute = asyncHandler(async (req, res) => {
  const { tripId, userId, from, to } = req.query;
  const filter = { ...buildScopedQuery(req.user, { userField: "user", teamField: "team" }) };

  if (tripId) filter.trip = tripId;
  if (userId) filter.user = userId;
  const timestamp = dateRangeFilter(from, to);
  if (timestamp) filter.timestamp = timestamp;

  const pings = await LocationPing.find(filter).sort({ timestamp: 1 }).limit(5000);
  const points = pings.map((ping) => ({
    lat: ping.lat,
    lng: ping.lng,
    timestamp: ping.timestamp,
    accuracy: ping.accuracy
  }));

  res.json({
    points,
    distanceKm: calculateRouteDistanceKm(points)
  });
});

export const liveLocations = asyncHandler(async (req, res) => {
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const filter = { timestamp: { $gte: since } };

  if (!canAccessAll(req.user)) {
    if (req.user.role === ROLES.TEAM_LEADER) filter.team = req.user.team?._id || req.user.team;
    else filter.user = req.user._id;
  }

  const pings = await LocationPing.find(filter)
    .populate("user", "name employeeId role")
    .populate("team", "name code")
    .sort({ timestamp: -1 })
    .limit(2000);

  const latestByUser = new Map();
  pings.forEach((ping) => {
    if (!latestByUser.has(String(ping.user?._id || ping.user))) {
      latestByUser.set(String(ping.user?._id || ping.user), ping);
    }
  });

  const activeTrips = await Trip.find({ status: "active" }).select("user distanceKm punchIn");
  const activeByUser = new Map(activeTrips.map((trip) => [String(trip.user), trip]));

  const locations = [...latestByUser.values()].map((ping) => ({
    user: ping.user,
    team: ping.team,
    trip: ping.trip,
    lat: ping.lat,
    lng: ping.lng,
    accuracy: ping.accuracy,
    timestamp: ping.timestamp,
    isActive: activeByUser.has(String(ping.user?._id || ping.user))
  }));

  res.json({ locations });
});

export const teamMembersForMap = asyncHandler(async (req, res) => {
  let filter = {};
  if (req.user.role === ROLES.TEAM_LEADER) filter = { team: req.user.team?._id || req.user.team };
  if (req.user.role === ROLES.SALESMAN) filter = { _id: req.user._id };
  const users = await User.find(filter).select("name employeeId role team isActive").populate("team", "name code");
  res.json({ users });
});
