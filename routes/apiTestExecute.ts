import { Router } from "express";
import { authenticate } from "./../middlewares/authMiddleware";
import { validateRequest } from "./../middlewares/validationMiddleware";
import {
  createTestRunnerResultSchema,
  createTestRunnerSchema,
  createTestRunnerTestCasesSchema,
  createTestRunnerTestCasesHistorySchema,
} from "./../validators/testRunnerValidations";
import {
  assignTestRunnerTestCases,
  createTestRunner,
  createTestRunnerResult,
  createTestRunnerTestCaseHistory,
  deleteTestRunner,
  deleteTestRunnerResult,
  getTestRunnerDetails,
  getTestRunnerResult,
  getTestRunnerResultById,
  getTestRunners,
  getTestRunnerWithTestCases,
  updateTestCaseStatus,
  updateTestRunner,
} from "./../controller/apitestExecute";
const router = Router();

// API 1.1
router.post(
  "/create-test-runner",
  authenticate(),
  validateRequest(createTestRunnerSchema),
  createTestRunner
);

// API 1.2
router.get("/get-test-runner", authenticate(), getTestRunners);

// API 1.3
router.get("/get-test-runner/:id", authenticate(), getTestRunnerDetails);

// API 1.4
router.post(
  "/assign-test-cases",
  authenticate(),
  validateRequest(createTestRunnerTestCasesSchema),
  assignTestRunnerTestCases
);

// API 1.5
router.post(
  "/test-runner-test-case-history",
  authenticate(),
  validateRequest(createTestRunnerTestCasesHistorySchema),
  createTestRunnerTestCaseHistory
);

// API 1.6
router.get(
  "/assign-test-cases/:testRunnerId",
  authenticate(),
  getTestRunnerWithTestCases
);

// API 1.7
router.put(
  "/test-runners/test-cases/status",
  authenticate(),
  updateTestCaseStatus
);

// API 1.8
router.put("/test-runners/:id", authenticate(), updateTestRunner);

// API 1.9
router.delete("/test-runners/:id", authenticate(), deleteTestRunner);

// API 1.10
router.post(
  "/test-runner-result",
  authenticate(),
  validateRequest(createTestRunnerResultSchema),
  createTestRunnerResult
);

// API 1.11
router.get(
  "/test-runner-result-by-id/:id",
  authenticate(),
  getTestRunnerResultById
);

// API 1.12
router.get(
  "/test-runner-result/:projectId",
  authenticate(),
  getTestRunnerResult
);

// API 1.13
router.delete(
  "/test-runner-result/:id",
  authenticate(),
  deleteTestRunnerResult
);

export default router;
