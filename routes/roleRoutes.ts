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

router.post(
  "/create-role",
  authenticate(),
  validateRequest(createRoleSchema),
  createRole
);

router.get("/list", authenticate(), getRoles);

router.put(
  "/update-role/:id",
  authenticate(),
  validateRequest(updateRoleSchema),
  updateRole
);

router.delete("/:id", authenticate(), deleteRole);

router.get("/", authenticate(), listRoles);

router.get("/get-role/:id", authenticate(), getRoleId);

export default router;
