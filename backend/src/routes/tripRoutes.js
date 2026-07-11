import { Router } from "express";
import { activeTrip, listTrips, punchIn, punchOut } from "../controllers/tripController.js";
import { protect } from "../middleware/auth.js";
import { upload } from "../middleware/upload.js";

export const tripRoutes = Router();

tripRoutes.use(protect);

tripRoutes.get("/", listTrips);
tripRoutes.get("/active", activeTrip);
tripRoutes.post("/punch-in", upload.fields([{ name: "meterImage", maxCount: 1 }]), punchIn);
tripRoutes.patch("/:id/punch-out", upload.fields([{ name: "meterImage", maxCount: 1 }]), punchOut);
