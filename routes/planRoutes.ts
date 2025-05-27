import { Router } from "express";
import { authenticate } from "../middlewares/authMiddleware";
import {
  createPlan,
  listAllPlans,
  getPlanById,
  updatePlan,
  deletePlan,
  updatePlanStatus,
} from "../controller/planController";
import { createPlanSchema, updatePlanSchema, updatePlanStatusSchema } from "../validators/index";
import { validateRequest } from "../middlewares/validationMiddleware";
import { validateSuperAdminRequest } from "../middlewares/superAdminMiddleware";

const router = Router();

// POST_/api/plans/create-plan
router.post(
  "/create-plan",
  authenticate(),
  validateSuperAdminRequest(),
  validateRequest(createPlanSchema),
  createPlan
);

// PUT_/api/plans/update-plan
router.put(
  "/update-plan/:id",
  authenticate(),
    validateSuperAdminRequest(),
  validateRequest(updatePlanSchema),
  updatePlan
);

router.put(
  "/updatePlanStatus/:id",
  authenticate(),
    validateSuperAdminRequest(),
  validateRequest(updatePlanStatusSchema),
  updatePlanStatus
);

// DELETE_/api/plans/delete-plan
router.delete("/delete-plan/:id", authenticate(),  validateSuperAdminRequest(), deletePlan);

// GET_/api/plans
router.get("/", authenticate(),  validateSuperAdminRequest(), listAllPlans);

router.get("/:id", authenticate(),  validateSuperAdminRequest(), getPlanById);

export default router;
