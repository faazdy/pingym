import { Router } from "express";
import { verifyToken, verifySuperAdmin } from "../middleware/auth.middleware.js";
import {
  createGymWithAdmin, deleteGym, getAllGyms, getStats, updateGym,
} from "../controllers/superadmin.controller.js";
import {
  createSuperadmin, deleteSuperadmin, deleteUser, getSuperadmins, getUsers, updateUser,
} from "../controllers/superadminUsers.controller.js";

const router = Router();

router.use(verifyToken, verifySuperAdmin);

router.get("/stats", getStats);

router.get("/gyms", getAllGyms);
router.post("/create-gym", createGymWithAdmin);
router.put("/gyms/:id", updateGym);
router.delete("/gyms/:id", deleteGym);

router.get("/users", getUsers);
router.put("/users/:id", updateUser);
router.delete("/users/:id", deleteUser);

router.get("/superadmins", getSuperadmins);
router.post("/superadmins", createSuperadmin);
router.delete("/superadmins/:id", deleteSuperadmin);

export default router;
