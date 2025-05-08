import { Router } from "express";
import {
  createPermission,
  getPermissions,
  updatePermission,
  deletePermission,
} from "../controller/permissionController";
import { authenticate } from "../middlewares/authMiddleware";
import {
  createPermissionSchema,
  updatePermissionSchema,
} from "../validators/index";
import { validateRequest } from "../middlewares/validationMiddleware";

const router = Router();

router.post(
  "/create-permission",
  authenticate(),
  validateRequest(createPermissionSchema),
  createPermission
);
router.get("/", authenticate(), getPermissions);
router.put(
  "/update-permission/:id",
  authenticate(),
  validateRequest(updatePermissionSchema),
  updatePermission
);
router.delete("/delete-permission/:id", authenticate(), deletePermission);

export default router;
