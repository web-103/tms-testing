import { Router } from "express";
import {
  assignPermissionToRole,
  getRolePermissions,
  updateRolePermissionStatus,
  revokePermissionFromRole,
} from "../controller/rolePermissionController";
import { authenticate } from "../middlewares/authMiddleware";
import { assignRolePermissionSchema } from "../validators/index";
import { validateRequest } from "../middlewares/validationMiddleware";

const router = Router();

// API 10.1
// Assign permission to a role
router.post(
  "/create-rolepermission",
  authenticate(),
  validateRequest(assignRolePermissionSchema),
  assignPermissionToRole
);

// API 10.2
// Get all permissions for a specific role
router.get("/", authenticate(), getRolePermissions);

// API 10.3
// Update status of a role-permission mapping
router.put(
  "/update-rolepermission/:roleId",
  authenticate(),
  validateRequest(assignRolePermissionSchema),
  updateRolePermissionStatus
);

// API 10.4
// Soft delete (revoke) a permission from a role
router.delete(
  "/revoke-permission/:id",
  authenticate(),
  revokePermissionFromRole
);

export default router;
