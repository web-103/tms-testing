import { Router } from "express";
import {
  createTestSuite,
  listTestSuite,
  getTestSuiteById,
  deleteTestSuite,
  updateTestSuite
} from "../controller/testsuiteController";
import { authenticate } from "../middlewares/authMiddleware";
import {
  createTestSuitsSchema,
  updateTestSuitsSchema,
  getTestSuitsByIdSchema,
} from "../validators/index";
import { validateRequest } from "../middlewares/validationMiddleware";

const router = Router();

router.post(
  "/create-testsuite",
  authenticate(),
  validateRequest(createTestSuitsSchema),
  createTestSuite
);

router.get("/", authenticate(), listTestSuite);

router.put(
  "/update-testsuite/:id",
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

router.delete("/delete-testsuite/:id", authenticate(), deleteTestSuite);

export default router;
