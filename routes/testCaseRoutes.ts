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
  generate_test_case,
} from "../controller/testCaseController";
import {
  createTestCaseSchema,
  updateTestCaseSchema,
  generateTestCaseSchema,
} from "../validators/index";
const router = Router();

router.post(
  "/create-test-case",
  authenticate(),
  validateRequest(createTestCaseSchema),
  createTestCase
);

router.get("/list", authenticate(), listTestCases);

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
  generate_test_case
);

export default router;
