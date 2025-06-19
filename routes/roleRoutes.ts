import { Router } from "express";
import {
  createRole,
  getRoles,
  updateRole,
  deleteRole,
  listRoles,
  getRoleId,
} from "../controller/roleController";
import { authenticate } from "../middlewares/authMiddleware";
import { createRoleSchema, updateRoleSchema } from "../validators/index";
import { validateRequest } from "../middlewares/validationMiddleware";

const router = Router();

// API 11.1
router.post(
  "/create-role",
  authenticate(),
  validateRequest(createRoleSchema),
  createRole
);

// API 11.2
router.get("/list", authenticate(), getRoles);

// API 11.3
router.put(
  "/update-role/:id",
  authenticate(),
  validateRequest(updateRoleSchema),
  updateRole
);

// API 11.4
router.delete("/:id", authenticate(), deleteRole);

// API 11.5
router.get("/", authenticate(), listRoles);

// API 11.6
router.get("/get-role/:id", authenticate(), getRoleId);

export default router;
