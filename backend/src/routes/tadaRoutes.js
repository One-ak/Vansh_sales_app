import { Router } from "express";
import { approveExpense, listExpenses, submitExpense } from "../controllers/tadaController.js";
import { authorize, protect } from "../middleware/auth.js";

export const tadaRoutes = Router();

tadaRoutes.use(protect);

tadaRoutes.get("/", listExpenses);
tadaRoutes.post("/", submitExpense);
tadaRoutes.patch("/:id/approval", authorize("team_leader", "agm", "admin"), approveExpense);
