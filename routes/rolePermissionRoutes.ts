import { Router } from "express";
import {
  assignPermissionToRole,
  getRolePermissions,
  updateRolePermissionStatus,
  revokePermissionFromRole,
} from "../controller/rolePermissionController";
import { authenticate } from "../middlewares/authMiddleware";
import {
  assignRolePermissionSchema,
  updateRolePermissionSchema,
} from "../validators/index";
import { validateRequest } from "../middlewares/validationMiddleware";

const router = Router();

// Assign permission to a role
router.post(
  "/create-rolepermission",
  authenticate(),
  validateRequest(assignRolePermissionSchema),
  assignPermissionToRole
);

// Get all permissions for a specific role
router.get("/", authenticate(), getRolePermissions);

// Update status of a role-permission mapping
router.put(
  "/update-rolepermission/:roleId",
  authenticate(),
  validateRequest(assignRolePermissionSchema),
  updateRolePermissionStatus
);

// Soft delete (revoke) a permission from a role
router.delete(
  "/revoke-permission/:id",
  authenticate(),
  revokePermissionFromRole
);

export default router;
