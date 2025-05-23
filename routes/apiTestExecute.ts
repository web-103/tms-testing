import { Router } from "express";
import { authenticate } from "./../middlewares/authMiddleware";
import { validateRequest } from "./../middlewares/validationMiddleware";
import { createTestRunnerResultSchema, createTestRunnerSchema, createTestRunnerTestCasesSchema } from "./../validators/testRunnerValidations";
import { assignTestRunnerTestCases, createTestRunner, createTestRunnerResult, getTestRunnerResult, getTestRunners, getTestRunnerWithTestCases, updateTestCaseStatus } from "./../controller/apitestExecute";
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

router.post(
    "/assign-test-cases",
    authenticate(),
    validateRequest(createTestRunnerTestCasesSchema),
    assignTestRunnerTestCases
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

router.post(
    "/test-runner-result",
    authenticate(),
    validateRequest(createTestRunnerResultSchema),
    createTestRunnerResult
);

router.get(
    "/test-runner-result/:projectId",
    authenticate(),
    getTestRunnerResult
);
export default router;