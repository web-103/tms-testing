import { Router } from "express";
import { authenticate } from "../middlewares/authMiddleware";
import { validateRequest } from "../middlewares/validationMiddleware";
import {
  createTestCase,
  listTestCases,
  updateTestCase,
  deleteTestCase,
  viewTestCase,
  deleteTestCaseAttachment,
  listTestCasesWithProjectId,
  multipleTestCaseDelete,
} from "../controller/testCaseController";
import {
  acceptanceTestCase,
  generateUIAutomationCode,
  generateTestCase,
  saveGeneratedTestCase,
} from "../controller/aiIntegrationController";
import { importTestCasesFromCSV } from "../controller/importTestCaseController";
import {
  createTestCaseSchema,
  updateTestCaseSchema,
  generateTestCaseSchema,
  saveGeneratedTestCaseSchema,
  acceptanceTestCaseSchema,
  generateUITestCaseSchema,
} from "../validators/index";
const router = Router();

// API 13.1
router.post(
  "/create-test-case",
  authenticate(),
  validateRequest(createTestCaseSchema),
  createTestCase
);

// API 13.2
router.get("/list", authenticate(), listTestCases);

// API 13.3
router.get("/list/:projectId", authenticate(), listTestCasesWithProjectId);

// API 13.5
router.put(
  "/update-test-case/:id",
  authenticate(),
  validateRequest(updateTestCaseSchema),
  updateTestCase
);

// API 13.6
router.delete("/delete-test-case/:id", authenticate(), deleteTestCase);

router.delete("/multiple-delete-test-case",authenticate(), multipleTestCaseDelete);

// API 13.7
router.get("/:id", authenticate(), viewTestCase);

// API 13.8
router.post("/import", authenticate(), importTestCasesFromCSV);

// API 13.9
router.post(
  "/generate-test-case",
  authenticate(),
  validateRequest(generateTestCaseSchema),
  generateTestCase
);

router.post(
  "/generate-ui-automation-code",
  authenticate(),
  validateRequest(generateUITestCaseSchema),
  generateUIAutomationCode
);

// API 13.10
router.post(
  "/refine-acceptance-criteria",
  authenticate(),
  validateRequest(acceptanceTestCaseSchema),
  acceptanceTestCase
);

// API 13.11
router.post(
  "/save-ai-generated-test-case",
  authenticate(),
  validateRequest(saveGeneratedTestCaseSchema),
  saveGeneratedTestCase
);

// API 13.12
router.delete(
  "/:testCaseId/delete-attachment/:imageId",
  authenticate(),
  deleteTestCaseAttachment
);

export default router;
