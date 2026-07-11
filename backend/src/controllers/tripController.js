import { LocationPing } from "../models/LocationPing.js";
import { Trip } from "../models/Trip.js";
import { User } from "../models/User.js";
import { buildScopedQuery } from "../services/accessScope.js";
import { calculateRouteDistanceKm, odometerDistanceKm } from "../services/distance.js";
import { upsertTripAllowanceClaim } from "../services/tada.js";
import { uploadBufferToCloudinary } from "../config/cloudinary.js";
import { AppError } from "../utils/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { getUploadedFile, normalizeLocation, parseJsonField, toNumber } from "../utils/request.js";
import { Visit } from "../models/Visit.js";

export const punchIn = asyncHandler(async (req, res) => {
  const activeTrip = await Trip.findOne({ user: req.user._id, status: "active" });
  if (activeTrip) {
    throw new AppError("You already have an active trip", 409);
  }

  const meterImage = await uploadBufferToCloudinary(getUploadedFile(req, "meterImage"), "meter");

  const trip = await Trip.create({
    user: req.user._id,
    team: req.user.team?._id || req.user.team,
    punchIn: {
      time: new Date(),
      location: normalizeLocation(req.body.location),
      meterReading: toNumber(req.body.meterReading, 0),
      meterImage
    }
  });

  res.status(201).json({ trip });
});

export const punchOut = asyncHandler(async (req, res) => {
  const trip = await Trip.findOne({ _id: req.params.id, user: req.user._id, status: "active" });
  if (!trip) throw new AppError("Active trip not found", 404);

  const meterImage = await uploadBufferToCloudinary(getUploadedFile(req, "meterImage"), "meter");
  const endMeter = toNumber(req.body.meterReading, trip.punchIn.meterReading);
  const locationPoints = await LocationPing.find({ trip: trip._id }).sort({ timestamp: 1 }).select("lat lng");

  trip.status = req.body.status || "completed";
  trip.punchOut = {
    time: new Date(),
    location: normalizeLocation(req.body.location),
    meterReading: endMeter,
    meterImage,
    notes: req.body.notes
  };
  trip.distanceKm = odometerDistanceKm(trip.punchIn.meterReading, endMeter) || calculateRouteDistanceKm(locationPoints);
  trip.durationMinutes = Math.max(0, Math.round((trip.punchOut.time - trip.punchIn.time) / 60000));
  await trip.save();

  const tripUser = await User.findById(trip.user).select("name employeeId team allowancePerKm");
  if (!tripUser) throw new AppError("Trip user not found for TA/DA calculation", 404);
  const expense = await upsertTripAllowanceClaim({
    user: tripUser,
    trip,
    expenses: parseJsonField(req.body.expenses, [])
  });

  res.json({ trip, tada: expense });
});

export const activeTrip = asyncHandler(async (req, res) => {
  const trip = await Trip.findOne({ user: req.user._id, status: "active" }).sort({ createdAt: -1 });
  const visits = trip
    ? await Visit.find({ trip: trip._id })
        .populate("distributor", "name address location contact")
        .sort({ createdAt: -1 })
    : [];
  res.json({ trip, visits });
});

export const listTrips = asyncHandler(async (req, res) => {
  const filter = { ...buildScopedQuery(req.user, { userField: "user", teamField: "team" }) };
  const trips = await Trip.find(filter)
    .populate("user", "name employeeId role")
    .populate("team", "name code")
    .sort({ createdAt: -1 })
    .limit(300);

  res.json({ trips });
});
