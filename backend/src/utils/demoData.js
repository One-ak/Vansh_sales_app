import { Distributor } from "../models/Distributor.js";
import { Expense } from "../models/Expense.js";
import { LocationPing } from "../models/LocationPing.js";
import { Order } from "../models/Order.js";
import { Payment } from "../models/Payment.js";
import { Team } from "../models/Team.js";
import { Trip } from "../models/Trip.js";
import { User } from "../models/User.js";
import { Visit } from "../models/Visit.js";

export const ensureDemoData = async () => {
  const adminEmployeeId = process.env.SEED_ADMIN_EMPLOYEE_ID || "ADMIN001";
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || "Admin@12345";

  const hqTeam = await Team.findOneAndUpdate(
    { code: "HQ" },
    { name: "Head Office", code: "HQ" },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  const northTeam = await Team.findOneAndUpdate(
    { code: "NORTH" },
    { name: "North Territory", code: "NORTH" },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  let admin = await User.findOne({ employeeId: adminEmployeeId });
  if (!admin) {
    admin = await User.create({
      employeeId: adminEmployeeId,
      name: "System Admin",
      email: "admin@example.com",
      password: adminPassword,
      role: "admin",
      team: hqTeam._id
    });
  }

  let leader = await User.findOne({ employeeId: "TL001" });
  if (!leader) {
    leader = await User.create({
      employeeId: "TL001",
      name: "Nisha Team Lead",
      email: "nisha@example.com",
      password: "Leader@12345",
      role: "team_leader",
      team: northTeam._id
    });
  }

  let salesman = await User.findOne({ employeeId: "SM001" });
  if (!salesman) {
    salesman = await User.create({
      employeeId: "SM001",
      name: "Arjun Salesman",
      email: "arjun@example.com",
      password: "Sales@12345",
      role: "salesman",
      team: northTeam._id,
      allowancePerKm: 25
    });
  }
  if (salesman.allowancePerKm !== 25) {
    salesman.allowancePerKm = 25;
    await salesman.save();
  }

  northTeam.leader = leader._id;
  await northTeam.save();

  const distributor = await Distributor.findOneAndUpdate(
    { name: "Metro Wholesale" },
    {
      name: "Metro Wholesale",
      address: "Connaught Place, New Delhi",
      contact: { name: "Ravi Mehta", phone: "9876543210", email: "ravi@example.com" },
      location: { lat: 28.6315, lng: 77.2167, address: "Connaught Place, New Delhi" },
      assignedTeam: northTeam._id,
      assignedSalesmen: [salesman._id],
      createdBy: admin._id,
      notes: "High-volume distributor"
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  const activeTrip = await Trip.findOneAndUpdate(
    { user: salesman._id, status: "active" },
    {
      user: salesman._id,
      team: northTeam._id,
      status: "active",
      punchIn: {
        time: new Date(Date.now() - 90 * 60 * 1000),
        location: { lat: 28.628, lng: 77.212, accuracy: 18, capturedAt: new Date(Date.now() - 90 * 60 * 1000) },
        meterReading: 12540,
        meterImage: { originalName: "demo-meter-start.jpg", skipped: true, reason: "Demo data" }
      }
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  const visit = await Visit.findOneAndUpdate(
    { salesman: salesman._id, distributor: distributor._id, vendorName: "Metro Wholesale" },
    {
      salesman: salesman._id,
      team: northTeam._id,
      trip: activeTrip._id,
      distributor: distributor._id,
      vendorName: "Metro Wholesale",
      address: "Connaught Place, New Delhi",
      purpose: "Order",
      notes: "Demo order visit",
      status: "completed",
      startedAt: new Date(Date.now() - 70 * 60 * 1000),
      endedAt: new Date(Date.now() - 45 * 60 * 1000),
      timeSpentMinutes: 25,
      startLocation: { lat: 28.6316, lng: 77.2168, accuracy: 15, capturedAt: new Date(Date.now() - 70 * 60 * 1000) },
      endLocation: { lat: 28.632, lng: 77.217, accuracy: 15, capturedAt: new Date(Date.now() - 45 * 60 * 1000) },
      meterStart: 12548,
      meterEnd: 12551,
      distanceKm: 3,
      products: [
        { name: "Premium Tea 1kg", quantity: 12, rate: 240, total: 2880 },
        { name: "Coffee Jar 500g", quantity: 8, rate: 310, total: 2480 }
      ],
      orderAmount: 5360,
      paymentAmount: 2500,
      finalNotes: "Partial payment collected",
      geofence: { withinRadius: true, distanceMeters: 18, radiusMeters: 100 }
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  await Order.findOneAndUpdate(
    { visit: visit._id },
    {
      visit: visit._id,
      distributor: distributor._id,
      salesman: salesman._id,
      team: northTeam._id,
      products: visit.products,
      subtotal: 5360,
      status: "submitted"
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  await Payment.findOneAndUpdate(
    { visit: visit._id },
    {
      visit: visit._id,
      distributor: distributor._id,
      salesman: salesman._id,
      team: northTeam._id,
      amount: 2500,
      mode: "upi",
      reference: "DEMO-UPI-001",
      status: "pending",
      paidAt: new Date(Date.now() - 45 * 60 * 1000)
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  await Expense.findOneAndUpdate(
    { user: salesman._id, trip: activeTrip._id },
    {
      user: salesman._id,
      team: northTeam._id,
      trip: activeTrip._id,
      distanceKm: 18.4,
      allowancePerKm: 25,
      calculatedAllowance: 460,
      allowance: 460,
      expenses: [{ category: "fuel", amount: 300, note: "Demo fuel claim" }],
      extraExpenseTotal: 300,
      totalClaim: 760,
      status: "pending_approval",
      source: "trip_auto"
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  const existingPings = await LocationPing.countDocuments({ trip: activeTrip._id });
  if (existingPings === 0) {
    await LocationPing.insertMany([
      { user: salesman._id, team: northTeam._id, trip: activeTrip._id, lat: 28.628, lng: 77.212, accuracy: 18, timestamp: new Date(Date.now() - 80 * 60 * 1000) },
      { user: salesman._id, team: northTeam._id, trip: activeTrip._id, lat: 28.6295, lng: 77.214, accuracy: 16, timestamp: new Date(Date.now() - 65 * 60 * 1000) },
      { user: salesman._id, team: northTeam._id, trip: activeTrip._id, lat: 28.6316, lng: 77.2168, accuracy: 15, timestamp: new Date(Date.now() - 50 * 60 * 1000) },
      { user: salesman._id, team: northTeam._id, trip: activeTrip._id, lat: 28.633, lng: 77.219, accuracy: 18, timestamp: new Date() }
    ]);
  }

  return {
    adminEmployeeId,
    adminPassword,
    demoSalesmanEmployeeId: "SM001",
    demoSalesmanPassword: "Sales@12345"
  };
};
