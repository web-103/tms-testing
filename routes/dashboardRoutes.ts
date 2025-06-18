import { Router } from "express";
import { authenticate } from "../middlewares/authMiddleware";
import {
  getDashboardCounts,
  getDashboardProjectCounts,
} from "../controller/DashboardController";

const router = Router();

// API 4.1
router.get("/", authenticate(), getDashboardCounts);

// API 4.2
router.get("/:id", authenticate(), getDashboardProjectCounts);

export default router;
