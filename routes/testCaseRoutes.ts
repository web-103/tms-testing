import { Router } from "express";
import { authenticate } from "../middlewares/authMiddleware";
import { validateRequest } from "../middlewares/validationMiddleware";
import {
  createTestCase,
  listTestCases,
  updateTestCase,
  deleteTestCase,
  viewTestCase,
  importTestCasesFromCSV,
  generateTestCase,
  saveGeneratedTestCase,
  deleteTestCaseAttachment,
  listTestCasesManage,
  listTestCasesWithProjectId,
  acceptanceTestCase
} from "../controller/testCaseController";
import {
  createTestCaseSchema,
  updateTestCaseSchema,
  generateTestCaseSchema,
  saveGeneratedTestCaseSchema,
  acceptanceTestCaseSchema
} from "../validators/index";
const router = Router();

router.post(
  "/create-test-case",
  authenticate(),
  validateRequest(createTestCaseSchema),
  createTestCase
);

router.get("/list", authenticate(), listTestCases);

router.get("/list/:projectId", authenticate(), listTestCasesWithProjectId);

router.get("/list/manage", authenticate(), listTestCasesManage);

router.put(
  "/update-test-case/:id",
  authenticate(),
  validateRequest(updateTestCaseSchema),
  updateTestCase
);

router.delete("/delete-test-case/:id", authenticate(), deleteTestCase);

router.get("/:id", authenticate(), viewTestCase);

router.post("/import", authenticate(), importTestCasesFromCSV);

router.post(
  "/generate-test-case",
  authenticate(),
  validateRequest(generateTestCaseSchema),
  generateTestCase
);

router.post(
  "/refine-acceptance-criteria",
  authenticate(),
  validateRequest(acceptanceTestCaseSchema),
  acceptanceTestCase
);

router.post(
  "/save-ai-generated-test-case",
  authenticate(),
  validateRequest(saveGeneratedTestCaseSchema),
  saveGeneratedTestCase
);

router.delete(
  "/:testCaseId/delete-attachment/:imageId",
  authenticate(),
  deleteTestCaseAttachment
);

export default router;
