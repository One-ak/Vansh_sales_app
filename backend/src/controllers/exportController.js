import ExcelJS from "exceljs";
import { Order } from "../models/Order.js";
import { Payment } from "../models/Payment.js";
import { Visit } from "../models/Visit.js";
import { buildScopedQuery } from "../services/accessScope.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { dateRangeFilter } from "../utils/request.js";

const imageLink = (upload) => upload?.url || upload?.originalName || "";

export const exportVisits = asyncHandler(async (req, res) => {
  const { salesman, team, from, to, purpose, status } = req.query;
  const filter = { ...buildScopedQuery(req.user, { salesmanField: "salesman", teamField: "team" }) };

  if (salesman) filter.salesman = salesman;
  if (team) filter.team = team;
  if (purpose) filter.purpose = purpose;
  if (status) filter.status = status;
  const createdAt = dateRangeFilter(from, to);
  if (createdAt) filter.createdAt = createdAt;

  const visits = await Visit.find(filter)
    .populate("salesman", "name employeeId")
    .populate("team", "name code")
    .populate("distributor", "name address contact location")
    .sort({ createdAt: -1 })
    .limit(5000);

  const visitIds = visits.map((visit) => visit._id);
  const [orders, payments] = await Promise.all([
    Order.find({ visit: { $in: visitIds } }),
    Payment.find({ visit: { $in: visitIds } })
  ]);
  const orderByVisit = new Map(orders.map((order) => [String(order.visit), order]));
  const paymentByVisit = new Map(payments.map((payment) => [String(payment.visit), payment]));

  const rows = visits.map((visit) => {
    const order = orderByVisit.get(String(visit._id));
    const payment = paymentByVisit.get(String(visit._id));

    return {
      Date: visit.createdAt?.toISOString().slice(0, 10),
      Salesman: visit.salesman?.name,
      "Employee ID": visit.salesman?.employeeId,
      Team: visit.team?.name,
      Vendor: visit.vendorName,
      Distributor: visit.distributor?.name,
      Address: visit.address,
      Purpose: visit.purpose,
      Status: visit.status,
      Latitude: visit.startLocation?.lat,
      Longitude: visit.startLocation?.lng,
      "Distance KM": visit.distanceKm,
      "Time Spent Minutes": visit.timeSpentMinutes,
      "Order Value": order?.subtotal || visit.orderAmount || 0,
      "Payment Value": payment?.amount || visit.paymentAmount || 0,
      "Meter Start": visit.meterStart,
      "Meter End": visit.meterEnd,
      "Meter Start Image": imageLink(visit.meterStartImage),
      "Meter End Image": imageLink(visit.meterEndImage),
      Selfie: imageLink(visit.selfie),
      "Order Proof": imageLink(visit.orderProof || order?.proof),
      "Payment Proof": imageLink(visit.paymentProof || payment?.proof),
      Notes: visit.notes,
      "Final Notes": visit.finalNotes
    };
  });

  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Sales Tracking System";
  workbook.created = new Date();
  const worksheet = workbook.addWorksheet("Visits");
  const columns = Object.keys(rows[0] || { Date: "", Salesman: "", Vendor: "", Status: "" });
  worksheet.columns = columns.map((key) => ({
    header: key,
    key,
    width: Math.min(Math.max(key.length + 6, 14), 34)
  }));
  worksheet.addRows(rows);
  worksheet.getRow(1).font = { bold: true };
  worksheet.views = [{ state: "frozen", ySplit: 1 }];

  const buffer = Buffer.from(await workbook.xlsx.writeBuffer());
  const dateStamp = new Date().toISOString().slice(0, 10);
  res.setHeader("Content-Disposition", `attachment; filename="sales-visits-${dateStamp}.xlsx"`);
  res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
  res.setHeader("Content-Length", buffer.length);
  res.setHeader("Cache-Control", "no-store");
  res.send(buffer);
});
