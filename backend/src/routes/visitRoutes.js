import { Router } from "express";
import {
  addVisitProgress,
  createPlannedVisit,
  endVisit,
  getVisit,
  listVisits,
  startVisit
} from "../controllers/visitController.js";
import { authorize, protect } from "../middleware/auth.js";
import { upload } from "../middleware/upload.js";

export const visitRoutes = Router();

visitRoutes.use(protect);

visitRoutes.get("/", listVisits);
visitRoutes.post("/planned", authorize("team_leader", "agm", "admin"), createPlannedVisit);
visitRoutes.post(
  "/start",
  upload.fields([
    { name: "meterImage", maxCount: 1 },
    { name: "selfie", maxCount: 1 }
  ]),
  startVisit
);
visitRoutes.get("/:id", getVisit);
visitRoutes.patch(
  "/:id/progress",
  upload.fields([
    { name: "orderProof", maxCount: 1 },
    { name: "paymentProof", maxCount: 1 }
  ]),
  addVisitProgress
);
visitRoutes.patch("/:id/end", upload.fields([{ name: "meterImage", maxCount: 1 }]), endVisit);
