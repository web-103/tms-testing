import { Router } from "express";
import { authenticate } from "./../middlewares/authMiddleware";
import { validateRequest } from "./../middlewares/validationMiddleware";
import { createTestRunnerResultSchema, createTestRunnerSchema, createTestRunnerTestCasesSchema, createTestRunnerTestCasesHistorySchema } from "./../validators/testRunnerValidations";
import { assignTestRunnerTestCases, createTestRunner, createTestRunnerResult, createTestRunnerTestCaseHistory, deleteTestRunner, deleteTestRunnerResult, getTestRunnerDetails, getTestRunnerResult, getTestRunnerResultById, getTestRunners, getTestRunnerWithTestCases, updateTestCaseStatus, updateTestRunner } from "./../controller/apitestExecute";
const router = Router();

router.post(
    "/create-test-runner",
    authenticate(),
    validateRequest(createTestRunnerSchema),
    createTestRunner
);

router.get(
    "/get-test-runner",
    authenticate(),
    getTestRunners
);

router.get(
    "/get-test-runner/:id",
    authenticate(),
    getTestRunnerDetails
);


router.post(
    "/assign-test-cases",
    authenticate(),
    validateRequest(createTestRunnerTestCasesSchema),
    assignTestRunnerTestCases
);

router.post(
    "/test-runner-test-case-history",
    authenticate(),
    validateRequest(createTestRunnerTestCasesHistorySchema),
    createTestRunnerTestCaseHistory
);

router.get(
    "/assign-test-cases/:testRunnerId",
    authenticate(),
    getTestRunnerWithTestCases
);

router.put(
    "/test-runners/test-cases/status",
    authenticate(),
    updateTestCaseStatus
);

router.put(
    "/test-runners/:id",
    authenticate(),
    updateTestRunner
);

router.delete(
    "/test-runners/:id",
    authenticate(),
    deleteTestRunner
);

router.post(
    "/test-runner-result",
    authenticate(),
    validateRequest(createTestRunnerResultSchema),
    createTestRunnerResult
);

router.get(
    "/test-runner-result-by-id/:id",
    authenticate(),
    getTestRunnerResultById
);


router.get(
    "/test-runner-result/:projectId",
    authenticate(),
    getTestRunnerResult
);

router.delete(
  "/test-runner-result/:id",
  authenticate(),
  deleteTestRunnerResult
);

export default router;