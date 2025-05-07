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

const router = Router();

// POST_/api/plans/create-plan
router.post(
  "/create-plan",
  authenticate(),
  validateRequest(createPlanSchema),
  createPlan
);

// PUT_/api/plans/update-plan
router.put(
  "/update-plan/:id",
  authenticate(),
  validateRequest(updatePlanSchema),
  updatePlan
);

router.put(
  "/updatePlanStatus/:id",
  authenticate(),
  validateRequest(updatePlanStatusSchema),
  updatePlanStatus
);

// DELETE_/api/plans/delete-plan
router.delete("/delete-plan/:id", authenticate(), deletePlan);

// GET_/api/plans
router.get("/", authenticate(), listAllPlans);

router.get("/:id", authenticate(), getPlanById);

export default router;
