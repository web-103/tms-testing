import { Router } from "express";
import { authenticate, authorize } from "../middlewares/authMiddleware";
import {
  createPlan,
  listAllPlans,
  getPlanById,
  updatePlan,
  deletePlan,
} from "../controllers111/planController";
import { createPlanSchema, updatePlanSchema } from "../validators/index";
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

// DELETE_/api/plans/delete-plan
router.delete("/delete-plan/:id", authenticate(), deletePlan);

// GET_/api/plans
router.get("/", authenticate(), listAllPlans);

router.get("/:id", authenticate(), getPlanById);

export default router;
