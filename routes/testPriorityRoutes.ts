import { Router } from "express";
import { authenticate } from "../middlewares/authMiddleware";
import { listTestPriority } from "../controller/testPriorityController";

const router = Router();

// API 14.1
router.get("/list", authenticate(), listTestPriority);

export default router;
