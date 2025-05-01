import { Router } from "express";
import {
  createPermission,
  getPermissions,
  updatePermission,
  deletePermission,
} from "../controllers/permissionController";
import { authenticate } from "../middlewares/authMiddleware";

const router = Router();

router.post("/", authenticate(), createPermission);
router.get("/", authenticate(), getPermissions);
router.put("/:id", authenticate(), updatePermission);
router.delete("/:id", authenticate(), deletePermission);

export default router;
