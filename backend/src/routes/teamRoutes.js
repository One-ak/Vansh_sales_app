import { Router } from "express";
import { createTeam, listTeams, updateTeam } from "../controllers/teamController.js";
import { authorize, protect } from "../middleware/auth.js";

export const teamRoutes = Router();

teamRoutes.use(protect);

teamRoutes.get("/", listTeams);
teamRoutes.post("/", authorize("admin", "agm"), createTeam);
teamRoutes.patch("/:id", authorize("admin", "agm"), updateTeam);
