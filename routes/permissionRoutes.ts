import { Router } from "express";
import {
  createPermission,
  getPermissions,
  updatePermission,
  deletePermission,
  getAllPermissions,
} from "../controller/permissionController";
import { authenticate } from "../middlewares/authMiddleware";
import {
  createPermissionSchema,
  updatePermissionSchema,
} from "../validators/index";
import { validateRequest } from "../middlewares/validationMiddleware";
import { getRolePermission, getRolePermissionByRoleId } from "../controller/rolePermissionController";

const router = Router();

// API 7.1
router.post(
  "/create-permission",
  authenticate(),
  validateRequest(createPermissionSchema),
  createPermission
);

// API 7.2
router.get("/", authenticate(), getPermissions);

// API 7.3
router.put(
  "/update-permission/:id",
  authenticate(),
  validateRequest(updatePermissionSchema),
  updatePermission
);

// API 7.4
router.delete("/delete-permission/:id", authenticate(), deletePermission);

// API 7.5
router.get("/getAllPermissions", authenticate(), getAllPermissions);

// API 7.6
router.get(
  "/getRolePermissionByRoleId/:roleId",
  authenticate(),
  getRolePermissionByRoleId
);

router.get("/getRolePermission/me", authenticate(), getRolePermission);

export default router;
