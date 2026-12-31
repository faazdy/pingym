// progress.routes

import { Router } from "express";
import { recordProgress, getClientProgress, updateProgress, deleteProgress } from "../controllers/progress.controller.js";
import { verifyToken, requireGymOrOwnClient } from "../middleware/auth.middleware.js";

const router = Router();

router.post("/", verifyToken, recordProgress);
router.get("/client/:client_id", verifyToken, requireGymOrOwnClient("client_id"), getClientProgress);
router.put("/:id", verifyToken, updateProgress);
router.delete("/:id", verifyToken, deleteProgress);

export default router;
