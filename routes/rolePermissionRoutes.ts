import { Router } from "express";
import {
  assignPermissionToRole,
  getRolePermissions,
  updateRolePermissionStatus,
  revokePermissionFromRole,
} from "../controllers111/rolePermissionController";
import { authenticate } from "../middlewares/authMiddleware";

const router = Router();

// Assign permission to a role
router.post("/", authenticate(), assignPermissionToRole);

// Get all permissions for a specific role
router.get("/:roleId", authenticate(), getRolePermissions);

// Update status of a role-permission mapping
router.put("/:id", authenticate(), updateRolePermissionStatus);

// Soft delete (revoke) a permission from a role
router.delete("/:id", authenticate(), revokePermissionFromRole);

export default router;
