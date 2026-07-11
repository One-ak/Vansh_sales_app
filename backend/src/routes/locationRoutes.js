import { Router } from "express";
import { getRoute, liveLocations, recordLocation, syncLocations, teamMembersForMap } from "../controllers/locationController.js";
import { protect } from "../middleware/auth.js";

export const locationRoutes = Router();

locationRoutes.use(protect);

locationRoutes.post("/", recordLocation);
locationRoutes.post("/sync", syncLocations);
locationRoutes.get("/route", getRoute);
locationRoutes.get("/live", liveLocations);
locationRoutes.get("/members", teamMembersForMap);
