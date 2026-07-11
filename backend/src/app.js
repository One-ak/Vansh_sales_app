import compression from "compression";
import cors from "cors";
import express from "express";
import rateLimit from "express-rate-limit";
import helmet from "helmet";
import morgan from "morgan";
import { authRoutes } from "./routes/authRoutes.js";
import { dashboardRoutes } from "./routes/dashboardRoutes.js";
import { distributorRoutes } from "./routes/distributorRoutes.js";
import { exportRoutes } from "./routes/exportRoutes.js";
import { locationRoutes } from "./routes/locationRoutes.js";
import { notificationRoutes } from "./routes/notificationRoutes.js";
import { tadaRoutes } from "./routes/tadaRoutes.js";
import { teamRoutes } from "./routes/teamRoutes.js";
import { tripRoutes } from "./routes/tripRoutes.js";
import { userRoutes } from "./routes/userRoutes.js";
import { visitRoutes } from "./routes/visitRoutes.js";
import { errorHandler, notFound } from "./middleware/errorHandler.js";

export const app = express();

const defaultClientOrigins = [
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "http://10.0.2.2:5173",
  "http://localhost",
  "https://localhost",
  "capacitor://localhost"
];

const allowedOrigins = (process.env.CLIENT_URL || defaultClientOrigins.join(","))
  .split(",")
  .map((origin) => origin.trim());

app.use(helmet());
app.use(compression());
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
      return callback(new Error("Not allowed by CORS"));
    },
    credentials: true
  })
);
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));
app.use(morgan(process.env.NODE_ENV === "production" ? "combined" : "dev"));
app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 600,
    standardHeaders: true,
    legacyHeaders: false
  })
);

app.get("/health", (_req, res) => {
  res.json({ ok: true, service: "sales-tracking-api" });
});

app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/teams", teamRoutes);
app.use("/api/distributors", distributorRoutes);
app.use("/api/trips", tripRoutes);
app.use("/api/visits", visitRoutes);
app.use("/api/locations", locationRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/tada", tadaRoutes);
app.use("/api/export", exportRoutes);
app.use("/api/notifications", notificationRoutes);

app.use(notFound);
app.use(errorHandler);
