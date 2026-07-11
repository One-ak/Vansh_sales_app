import { Router } from "express";
import {
  createNotification,
  listNotifications,
  markNotificationRead
} from "../controllers/notificationController.js";
import { authorize, protect } from "../middleware/auth.js";

export const notificationRoutes = Router();

notificationRoutes.use(protect);

notificationRoutes.get("/", listNotifications);
notificationRoutes.post("/", authorize("team_leader", "agm", "admin"), createNotification);
notificationRoutes.patch("/:id/read", markNotificationRead);
