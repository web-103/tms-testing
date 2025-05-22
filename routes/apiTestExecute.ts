import { Router } from "express";
import { authenticate } from "./../middlewares/authMiddleware";
import { validateRequest } from "./../middlewares/validationMiddleware";
import { createTestRunnerSchema, createTestRunnerTestCasesSchema } from "./../validators/testRunnerValidations";
import { assignTestRunnerTestCases, createTestRunner, getTestRunners, getTestRunnerWithTestCases, updateTestCaseStatus } from "./../controller/apitestExecute";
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

export default router;