import { Router } from "express";
import { createUser, getUser, listUsers, resetPassword, updateUser } from "../controllers/userController.js";
import { authorize, protect } from "../middleware/auth.js";

export const userRoutes = Router();

userRoutes.use(protect);

userRoutes.get("/", listUsers);
userRoutes.get("/:id", getUser);
userRoutes.post("/", authorize("admin"), createUser);
userRoutes.patch("/:id", authorize("admin"), updateUser);
userRoutes.patch("/:id/password", authorize("admin"), resetPassword);
