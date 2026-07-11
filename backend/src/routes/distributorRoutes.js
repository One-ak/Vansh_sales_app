import { Router } from "express";
import {
  createDistributor,
  distributorHistory,
  getDistributor,
  listDistributors,
  updateDistributor
} from "../controllers/distributorController.js";
import { protect } from "../middleware/auth.js";

export const distributorRoutes = Router();

distributorRoutes.use(protect);

distributorRoutes.get("/", listDistributors);
distributorRoutes.post("/", createDistributor);
distributorRoutes.get("/:id", getDistributor);
distributorRoutes.patch("/:id", updateDistributor);
distributorRoutes.get("/:id/history", distributorHistory);
