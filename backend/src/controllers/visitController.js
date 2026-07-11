import { uploadBufferToCloudinary } from "../config/cloudinary.js";
import { Distributor } from "../models/Distributor.js";
import { Order } from "../models/Order.js";
import { Payment } from "../models/Payment.js";
import { Trip } from "../models/Trip.js";
import { Visit } from "../models/Visit.js";
import { buildScopedQuery } from "../services/accessScope.js";
import { odometerDistanceKm } from "../services/distance.js";
import { buildGeofenceStatus } from "../services/geofence.js";
import { AppError } from "../utils/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { dateRangeFilter, getUploadedFile, normalizeLocation, parseJsonField, toNumber } from "../utils/request.js";

const normalizeProducts = (value) => {
  const products = parseJsonField(value, []);
  if (!Array.isArray(products)) return [];

  return products
    .filter((product) => product?.name)
    .map((product) => {
      const quantity = toNumber(product.quantity, 0);
      const rate = toNumber(product.rate, 0);
      return {
        name: product.name,
        quantity,
        rate,
        total: Number((quantity * rate).toFixed(2))
      };
    });
};

const hasUpload = (upload) => Boolean(upload);

const ensureVisitAccess = async (visitId, user) => {
  const visit = await Visit.findOne({ _id: visitId, ...buildScopedQuery(user, { salesmanField: "salesman", teamField: "team" }) });
  if (!visit) throw new AppError("Visit not found", 404);
  return visit;
};

export const startVisit = asyncHandler(async (req, res) => {
  const { vendorName, address, purpose, notes, distributor } = req.body;

  if (!vendorName || !address || !purpose) {
    throw new AppError("Vendor name, address, and purpose are required", 400);
  }

  const trip = req.body.trip
    ? await Trip.findOne({ _id: req.body.trip, user: req.user._id, status: "active" })
    : await Trip.findOne({ user: req.user._id, status: "active" }).sort({ createdAt: -1 });

  if (!trip) {
    throw new AppError("Punch in before starting a visit", 400);
  }

  const [meterStartImage, selfie] = await Promise.all([
    uploadBufferToCloudinary(getUploadedFile(req, "meterImage"), "meter"),
    uploadBufferToCloudinary(getUploadedFile(req, "selfie"), "selfies")
  ]);

  const startLocation = normalizeLocation(req.body.location);
  const distributorDoc = distributor ? await Distributor.findById(distributor) : null;

  const visit = await Visit.create({
    salesman: req.user._id,
    team: req.user.team?._id || req.user.team,
    trip: trip._id,
    distributor: distributorDoc?._id,
    vendorName,
    address,
    purpose,
    notes,
    startedAt: new Date(),
    startLocation,
    meterStart: toNumber(req.body.meterReading, 0),
    meterStartImage,
    selfie,
    geofence: buildGeofenceStatus(startLocation, distributorDoc?.location)
  });

  res.status(201).json({ visit });
});

export const addVisitProgress = asyncHandler(async (req, res) => {
  const visit = await ensureVisitAccess(req.params.id, req.user);
  const products = normalizeProducts(req.body.products);
  const paymentAmount = toNumber(req.body.paymentAmount, 0);

  const [orderProof, paymentProof] = await Promise.all([
    uploadBufferToCloudinary(getUploadedFile(req, "orderProof"), "order-proof"),
    uploadBufferToCloudinary(getUploadedFile(req, "paymentProof"), "payment-proof")
  ]);

  if (!products.length && paymentAmount <= 0 && !hasUpload(orderProof) && !hasUpload(paymentProof)) {
    throw new AppError("Add at least one product, payment amount, or proof before saving visit progress", 400);
  }

  if (products.length) {
    visit.products = products;
    visit.orderAmount = products.reduce((sum, product) => sum + product.total, 0);
    visit.orderProof = orderProof || visit.orderProof;

    await Order.findOneAndUpdate(
      { visit: visit._id },
      {
        visit: visit._id,
        distributor: visit.distributor,
        salesman: visit.salesman,
        team: visit.team,
        products,
        subtotal: visit.orderAmount,
        proof: orderProof,
        notes: req.body.orderNotes,
        status: "submitted"
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
  }

  if (paymentAmount > 0 || paymentProof) {
    visit.paymentAmount = paymentAmount;
    visit.paymentProof = paymentProof || visit.paymentProof;

    await Payment.findOneAndUpdate(
      { visit: visit._id },
      {
        visit: visit._id,
        distributor: visit.distributor,
        salesman: visit.salesman,
        team: visit.team,
        amount: paymentAmount,
        mode: req.body.paymentMode || "cash",
        reference: req.body.paymentReference,
        proof: paymentProof,
        paidAt: req.body.paidAt ? new Date(req.body.paidAt) : new Date(),
        notes: req.body.paymentNotes
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
  }

  await visit.save();

  res.json({ visit });
});

export const endVisit = asyncHandler(async (req, res) => {
  const visit = await ensureVisitAccess(req.params.id, req.user);
  const meterEndImage = await uploadBufferToCloudinary(getUploadedFile(req, "meterImage"), "meter");
  const endLocation = normalizeLocation(req.body.location);

  visit.status = req.body.status || "completed";
  visit.endedAt = new Date();
  visit.endLocation = endLocation;
  visit.meterEnd = toNumber(req.body.meterReading, visit.meterStart);
  visit.meterEndImage = meterEndImage || visit.meterEndImage;
  visit.distanceKm = odometerDistanceKm(visit.meterStart, visit.meterEnd);
  visit.finalNotes = req.body.finalNotes;
  visit.timeSpentMinutes = visit.startedAt ? Math.max(0, Math.round((visit.endedAt - visit.startedAt) / 60000)) : undefined;

  await visit.save();

  res.json({ visit });
});

export const listVisits = asyncHandler(async (req, res) => {
  const { salesman, team, status, purpose, trip, from, to } = req.query;
  const filter = { ...buildScopedQuery(req.user, { salesmanField: "salesman", teamField: "team" }) };

  if (salesman) filter.salesman = salesman;
  if (team) filter.team = team;
  if (status) filter.status = status;
  if (purpose) filter.purpose = purpose;
  if (trip) filter.trip = trip;
  const createdAt = dateRangeFilter(from, to);
  if (createdAt) filter.createdAt = createdAt;

  const visits = await Visit.find(filter)
    .populate("salesman", "name employeeId role")
    .populate("team", "name code")
    .populate("distributor", "name address location contact")
    .sort({ createdAt: -1 })
    .limit(500);

  res.json({ visits });
});

export const getVisit = asyncHandler(async (req, res) => {
  const visit = await ensureVisitAccess(req.params.id, req.user);
  await visit.populate([
    { path: "salesman", select: "name employeeId role" },
    { path: "team", select: "name code" },
    { path: "distributor", select: "name address location contact" }
  ]);

  const [order, payment] = await Promise.all([
    Order.findOne({ visit: visit._id }),
    Payment.findOne({ visit: visit._id })
  ]);

  res.json({ visit, order, payment });
});

export const createPlannedVisit = asyncHandler(async (req, res) => {
  const { salesman, vendorName, address, purpose, distributor, notes, plannedFor } = req.body;

  if (!salesman || !vendorName || !address || !purpose) {
    throw new AppError("Salesman, vendor name, address, and purpose are required", 400);
  }

  const distributorDoc = distributor ? await Distributor.findById(distributor) : null;

  const visit = await Visit.create({
    salesman,
    team: req.body.team || req.user.team?._id || req.user.team,
    distributor: distributorDoc?._id,
    vendorName,
    address,
    purpose,
    notes,
    status: "planned",
    startedAt: plannedFor ? new Date(plannedFor) : undefined
  });

  res.status(201).json({ visit });
});
