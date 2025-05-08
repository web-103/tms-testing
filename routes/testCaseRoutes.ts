import { Router } from "express";
import { authenticate } from "../middlewares/authMiddleware";
import { validateRequest } from "../middlewares/validationMiddleware";
import {
  createTestCase,
  listTestCases,
} from "../controller/testCaseController";
import { createTestCaseSchema } from "../validators/index";
const router = Router();

router.post(
  "/create-test-case",
  authenticate(),
  validateRequest(createTestCaseSchema),
  createTestCase
);

router.get("/list", authenticate(), listTestCases);

export default router;
