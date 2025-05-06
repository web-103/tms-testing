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
  "/",
  authenticate(),
  validateRequest(createPermissionSchema),
  createPermission
);
router.get("/", authenticate(), getPermissions);
router.put(
  "/:id",
  authenticate(),
  validateRequest(updatePermissionSchema),
  updatePermission
);
router.delete("/:id", authenticate(), deletePermission);

export default router;
