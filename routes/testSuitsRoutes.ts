import { Router } from "express";
import {
  createTestSuite,
  listTestSuite,
  getTestSuiteById,
  deleteTestSuite,
  updateTestSuite,
  listTestSuiteDropdown,
} from "../controller/testsuiteController";
import { authenticate } from "../middlewares/authMiddleware";
import {
  createTestSuitsSchema,
  updateTestSuitsSchema,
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

router.get("/dropdown", authenticate(), listTestSuiteDropdown);

router.put(
  "/update-testsuite/:id",
  authenticate(),
  validateRequest(updateTestSuitsSchema),
  updateTestSuite
);
router.get("/:id", authenticate(), getTestSuiteById);

router.delete("/delete-testsuite/:id", authenticate(), deleteTestSuite);

export default router;
