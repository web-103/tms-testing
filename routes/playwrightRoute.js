import { Router } from "express";
import { authenticate } from "../middlewares/authMiddleware";
import { addPlaywrightData, createPlaywrightReport } from "../controller/playwrightController";

const router = Router();

router.post("/cicd-webhook", createPlaywrightReport);
router.post("/addPlaywrightData", authenticate(), addPlaywrightData);

export default router;
