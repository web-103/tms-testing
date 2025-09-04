import { Router } from "express";
import {
  createDefect,
  listAllDefects,
  getDefectById,
  updateDefect,
  deleteDefect,
  listDefectPriority,
  listDefectStatus,
  listDefectSeverity,
  getDashboardDetails,
  generateDefectReport,
} from "../controller/defectManagementController";
import { authenticate } from "../middlewares/authMiddleware";
import { createDefectSchema, updateDefectSchema } from "../validators/index";
import { validateRequest } from "../middlewares/validationMiddleware";

const router = Router();

router.post(
  "/create-defect",
  authenticate(),
  validateRequest(createDefectSchema),
  createDefect
);

router.get("/", authenticate(), listAllDefects);

router.get("/priority", authenticate(), listDefectPriority);
router.get("/status", authenticate(), listDefectStatus);
router.get("/severity", authenticate(), listDefectSeverity);

router.get("/:id", authenticate(), getDefectById);

router.put(
  "/update-defect/:id",
  authenticate(),
  validateRequest(updateDefectSchema),
  updateDefect
);

router.delete("/delete-defect/:id", authenticate(), deleteDefect);

router.get("/dashboardDetails/:projectId", authenticate(), getDashboardDetails);

router.get(
  "/report/:projectId",
  authenticate(),
  generateDefectReport
);
export default router;
