import { Router } from "express";
import {
  createTestSuite,
  listTestSuite,
  updateTestSuite,
  getTestSuiteById,
  deleteTestSuite,
} from "../controllers111/testSuitsController";
import { authenticate } from "../middlewares/authMiddleware";
import {
  createTestSuitsSchema,
  updateTestSuitsSchema,
  getTestSuitsByIdSchema,
} from "../validators/index";
import { validateRequest } from "../middlewares/validationMiddleware";

const router = Router();

router.post(
  "/",
  authenticate(),
  validateRequest(createTestSuitsSchema),
  createTestSuite
);

router.get("/", authenticate(), listTestSuite);

router.put(
  "/:id",
  authenticate(),
  validateRequest(updateTestSuitsSchema),
  updateTestSuite
);
router.get(
  "/:id",
  authenticate(),
  validateRequest(getTestSuitsByIdSchema),
  getTestSuiteById
);

router.delete("/:id", authenticate(), deleteTestSuite);

export default router;
