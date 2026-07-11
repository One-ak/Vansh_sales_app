import { Router } from "express";
import { dashboardSummary, salesAnalytics } from "../controllers/dashboardController.js";
import { protect } from "../middleware/auth.js";

export const dashboardRoutes = Router();

dashboardRoutes.use(protect);

dashboardRoutes.get("/summary", dashboardSummary);
dashboardRoutes.get("/analytics", salesAnalytics);
