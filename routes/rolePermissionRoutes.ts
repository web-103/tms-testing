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
  "/",
  authenticate(),
  validateRequest(assignRolePermissionSchema),
  assignPermissionToRole
);

// Get all permissions for a specific role
router.get("/", authenticate(), getRolePermissions);

// Update status of a role-permission mapping
router.put(
  "/:id",
  authenticate(),
  validateRequest(updateRolePermissionSchema),
  updateRolePermissionStatus
);

// Soft delete (revoke) a permission from a role
router.delete("/:id", authenticate(), revokePermissionFromRole);

export default router;
