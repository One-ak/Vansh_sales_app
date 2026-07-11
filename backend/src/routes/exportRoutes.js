import { Router } from "express";
import { exportVisits } from "../controllers/exportController.js";
import { protect } from "../middleware/auth.js";

export const exportRoutes = Router();

exportRoutes.use(protect);

exportRoutes.get("/visits.xlsx", exportVisits);
