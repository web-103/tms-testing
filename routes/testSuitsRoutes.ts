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

// API 15.1
router.post(
  "/create-testsuite",
  authenticate(),
  validateRequest(createTestSuitsSchema),
  createTestSuite
);

// API 15.2
router.get("/", authenticate(), listTestSuite);

// API 15.3
router.get("/dropdown", authenticate(), listTestSuiteDropdown);

// API 15.4
router.put(
  "/update-testsuite/:id",
  authenticate(),
  validateRequest(updateTestSuitsSchema),
  updateTestSuite
);

// API 15.5
router.get("/:id", authenticate(), getTestSuiteById);

// API 15.6
router.delete("/delete-testsuite/:id", authenticate(), deleteTestSuite);

export default router;
