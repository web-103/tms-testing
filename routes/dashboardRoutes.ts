import { Router } from "express";
import { authenticate } from "../middlewares/authMiddleware";
import { getDashboardCounts, getDashboardProjectCounts } from "../controller/DashboardController";

const router = Router();

router.get("/", authenticate(), getDashboardCounts);

// router.get("/:id", authenticate(), getDashboardProjectCounts);

export default router;
