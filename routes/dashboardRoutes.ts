import { Router } from "express";
import { authenticate } from "../middlewares/authMiddleware";
import { getDashboardCounts } from "../controller/DashboardController";

const router = Router();

router.get("/", authenticate(), getDashboardCounts);

export default router;
