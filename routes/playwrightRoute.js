import { Router } from "express";
import { authenticate } from "../middlewares/authMiddleware";
import { createPlaywrightReport } from "../controller/playwrightController";

const router = Router();

router.get("/create-report", createPlaywrightReport);

export default router;
