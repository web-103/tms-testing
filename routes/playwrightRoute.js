import { Router } from "express";
import { authenticate } from "../middlewares/authMiddleware";
import {
  addPlaywrightData,
  createPlaywrightReport,
} from "../controller/playwrightController";

const router = Router();

router.get("/create-report", createPlaywrightReport);
router.post("/addPlaywrightData", authenticate(), addPlaywrightData);

export default router;
