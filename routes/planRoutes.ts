import { Router } from "express";
import { authenticate } from "../middlewares/authMiddleware";
import {
  createPlan,
  listAllPlans,
  getPlanById,
  updatePlan,
  deletePlan,
  updatePlanStatus,
  planList,
} from "../controller/planController";
import {
  createPlanSchema,
  updatePlanSchema,
  updatePlanStatusSchema,
} from "../validators/index";
import { validateRequest } from "../middlewares/validationMiddleware";
import { validateSuperAdminRequest } from "../middlewares/superAdminMiddleware";

const router = Router();

// API 8.1
// POST_/api/plans/create-plan
router.post(
  "/create-plan",
  authenticate(),
  validateSuperAdminRequest(),
  validateRequest(createPlanSchema),
  createPlan
);

// API 8.2
// PUT_/api/plans/update-plan
router.put(
  "/update-plan/:id",
  authenticate(),
  validateSuperAdminRequest(),
  validateRequest(updatePlanSchema),
  updatePlan
);

// API 8.3
router.put(
  "/updatePlanStatus/:id",
  authenticate(),
  validateSuperAdminRequest(),
  validateRequest(updatePlanStatusSchema),
  updatePlanStatus
);

// API 8.4
// DELETE_/api/plans/delete-plan
router.delete(
  "/delete-plan/:id",
  authenticate(),
  validateSuperAdminRequest(),
  deletePlan
);

// API 8.5
// GET_/api/plans
router.get("/", authenticate(), validateSuperAdminRequest(), listAllPlans);

router.get("/list", authenticate(), validateSuperAdminRequest(), planList);

// API 8.6
router.get("/:id", authenticate(), validateSuperAdminRequest(), getPlanById);

export default router;
